// The web pages of carla-ui in Windows: WebView2, that is the Chromium of Edge and comes with Windows. The same functions of web.cpp.
// A page has a second world for the scripts of the app, that it doesn't see. WebView2 only gives it through the protocol of its tools.
#include "web.hpp"
#include <windows.h>
#include <shlwapi.h>
#include <EventToken.h>
#include <WebView2.h>
#include <atomic>
#include <functional>

#ifdef TRACE
#define LOG(...) (fprintf(stderr, "%6lld ", (long long)GetTickCount64() % 1000000), fprintf(stderr, "web: " __VA_ARGS__), fputc('\n', stderr), fflush(stderr))
#else
#define LOG(...) void()
#endif

namespace {
template <class T> struct Com {     // a pointer of COM that is released by itself
    T* p = nullptr;
    Com() = default;
    Com(T* from) : p(from) { if (p) p->AddRef(); }
    Com(const Com& o) : Com(o.p) {}
    Com& operator=(const Com& o) { if (o.p) o.p->AddRef(); clear(); p = o.p; return *this; }
    ~Com() { clear(); }
    void clear() { if (auto* old = p) { p = nullptr; old->Release(); } }
    T** out() { clear(); return &p; }
    T* operator->() const { return p; }
    explicit operator bool() const { return p; }
};
template <class To, class From> Com<To> as(From* one, REFIID iid) { Com<To> to; if (one) one->QueryInterface(iid, reinterpret_cast<void**>(to.out())); return to; }
#define AS(T, one) as<T>(one, IID_##T)

template <class I, class... A> struct Handler final : I {
    std::atomic<ULONG> count{1};
    const IID& iid;
    std::function<void(A...)> call;
    Handler(const IID& iid, std::function<void(A...)> call) : iid(iid), call(std::move(call)) {}
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID wanted, void** to) override {
        if (wanted == IID_IUnknown || wanted == iid) { *to = this; AddRef(); return S_OK; }
        *to = nullptr; return E_NOINTERFACE;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return ++count; }
    ULONG STDMETHODCALLTYPE Release() override { const ULONG left = --count; if (!left) delete this; return left; }
    HRESULT STDMETHODCALLTYPE Invoke(A... a) override { call(a...); return S_OK; }
};
template <class I, class... A> Com<I> made(const IID& iid, HRESULT (STDMETHODCALLTYPE I::*)(A...), std::type_identity_t<std::function<void(A...)>> call) {
    Com<I> one; one.p = new Handler<I, A...>(iid, std::move(call)); return one;
}
#define ON(I, ...) made<I>(IID_##I, &I::Invoke, __VA_ARGS__).p

QString taken(LPWSTR text) { const QString out = text ? QString::fromWCharArray(text) : QString(); CoTaskMemFree(text); return out; }
LPCWSTR wide(const QString& text) { return reinterpret_cast<LPCWSTR>(text.utf16()); }

// The arguments of the browser. The version is the oldest one that may run it
struct Options final : ICoreWebView2EnvironmentOptions {
    std::atomic<ULONG> count{1};
    static HRESULT give(LPCWSTR text, LPWSTR* to) { return SHStrDupW(text, to); }
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID wanted, void** to) override {
        if (wanted == IID_IUnknown || wanted == IID_ICoreWebView2EnvironmentOptions) { *to = this; AddRef(); return S_OK; }
        *to = nullptr; return E_NOINTERFACE;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return ++count; }
    ULONG STDMETHODCALLTYPE Release() override { const ULONG left = --count; if (!left) delete this; return left; }
    // each page keeps less room for what its scripts throw away: some 30% less memory with many of them
    HRESULT STDMETHODCALLTYPE get_AdditionalBrowserArguments(LPWSTR* to) override { return give(L"--js-flags=--max-semi-space-size=4", to); }
    HRESULT STDMETHODCALLTYPE put_AdditionalBrowserArguments(LPCWSTR) override { return E_NOTIMPL; }
    HRESULT STDMETHODCALLTYPE get_Language(LPWSTR* to) override { *to = nullptr; return S_OK; }
    HRESULT STDMETHODCALLTYPE put_Language(LPCWSTR) override { return E_NOTIMPL; }
    HRESULT STDMETHODCALLTYPE get_TargetCompatibleBrowserVersion(LPWSTR* to) override { return give(L"100.0.1185.36", to); }
    HRESULT STDMETHODCALLTYPE put_TargetCompatibleBrowserVersion(LPCWSTR) override { return E_NOTIMPL; }
    HRESULT STDMETHODCALLTYPE get_AllowSingleSignOnUsingOSPrimaryAccount(BOOL* to) override { *to = FALSE; return S_OK; }
    HRESULT STDMETHODCALLTYPE put_AllowSingleSignOnUsingOSPrimaryAccount(BOOL) override { return E_NOTIMPL; }
};

struct View;
QString folder, at_start;
bool hidden = false;                // nothing is kept
Com<ICoreWebView2Environment> environment;
bool asked = false;
HRESULT failed = S_OK;
QList<QPointer<QWidget>> views;
void ready();
void start_over();

struct View : QWidget {
    void* host;
    Say say;
    Com<ICoreWebView2Controller> controller;
    Com<ICoreWebView2> web;
    Com<ICoreWebView2Find> finder;
    QString wanted;
    QList<std::function<void()>> later;     // what was asked before the page was there
    QLabel* problem = nullptr;
    bool making = false, inside = false, full = false;
    bool started = false;                   // it has the scripts of the app, so it can open an address
    bool loading = false, muted = false, calls = false, keeps = false, told = false, filters = false, asking = false, stopping = false;
    int state = 0, downloads = 0, blocked = 0;          // `state`: 0 on, 1 stopped, 2 without a process
    double zoom = 1, scrolled = 0;
    QString last_url, back_to, script;      // the address to come back to, and the name of the script of the start
    QUrl going;                             // the address of the page that is coming
    // WebView2 forgets where a page was when it ends: these are the addresses before and after it. What the page has is over them
    QStringList past, next;
    bool forgets = false;                   // its own history has to be empty after this address
    QTimer *idle, *last, *mouse;
    bool pressed = false;
    EventRegistrationToken t{};

    View(QWidget* parent, void* host, Say say) : QWidget(parent), host(host), say(say) {
        setAttribute(Qt::WA_DontCreateNativeAncestors);
        setAttribute(Qt::WA_NativeWindow);
        setFocusPolicy(Qt::StrongFocus);
        qApp->installEventFilter(this);
        idle = new QTimer(this); idle->setSingleShot(true); connect(idle, &QTimer::timeout, this, [this] { rest(false); });
        last = new QTimer(this); last->setSingleShot(true); connect(last, &QTimer::timeout, this, [this] { rest(true); });
        // The mouse of the page is of another process: for the marker, the button is looked at from here
        mouse = new QTimer(this); mouse->setInterval(25); connect(mouse, &QTimer::timeout, this, [this] { look_at_mouse(); });
        listen();
    }
    ~View() override { qApp->removeEventFilter(this); close(); }
    void close() { started = false; filters = false; script.clear(); finder.clear(); web.clear(); if (controller) { auto last = controller; controller.clear(); last->Close(); } }

    // An app can change its tree, or show a dialog, in the answer: never inside of a call of WebView2
    void soon(std::function<void()> call) { QMetaObject::invokeMethod(this, std::move(call), Qt::QueuedConnection); }
    void tell(Tell what, qint64 number = 0, const QString& text = {}) { LOG("tell %d %lld %s", what, number, qPrintable(text)); soon([=, this] { say(host, what, number, text.toUtf8().constData()); }); }
    void with(std::function<void()> call) { if (web && started) call(); else { later.append(std::move(call)); make(); } }

    void fail(const QString& text) {
        if (!problem) { problem = new QLabel(this); problem->setAlignment(Qt::AlignCenter); problem->setWordWrap(true); problem->setMargin(40); problem->setOpenExternalLinks(true); problem->setAutoFillBackground(true); }
        problem->setText(text); problem->setGeometry(rect()); problem->show(); problem->raise();
        loading = false; tell(LOADING, 0);
    }
    void no_runtime(HRESULT why) {
        fail(QString("The pages need the WebView2 of Microsoft, that comes with Windows 11 and with Edge.<br><br>"
             "<a href=\"https://go.microsoft.com/fwlink/p/?LinkId=2124703\">Get it from Microsoft</a>, install it, and open this app again.<br><br>(error 0x%1)").arg(quint32(why), 8, 16, QChar('0')));
    }

    void make() {
        if (making || controller || !environment) return;
        making = true;
        QPointer<View> me = this;
        const HRESULT r = environment->CreateCoreWebView2Controller(HWND(winId()), ON(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler,
            [me](HRESULT r, ICoreWebView2Controller* one) {
                LOG("controller %08lx", r);
                if (!me) { if (one) one->Close(); return; }
                me->making = false;
                if (FAILED(r) || !one) { me->no_runtime(r); return; }
                me->controller = one;
                if (me->problem) me->problem->hide();
                one->get_CoreWebView2(me->web.out());
                if (!me->web) { me->no_runtime(E_FAIL); return; }
                me->connect_all();
                me->place();
                me->controller->put_ZoomFactor(me->zoom);
                me->sound_off();
                me->filter();
                me->protocol("Page.enable", {}, [me](const QJsonObject&) { if (me) me->put_start([me] { if (me) me->begin_pages(); }); });
            }));
        if (FAILED(r)) { making = false; no_runtime(r); return; }
        QTimer::singleShot(25000, this, [this] { if (making) fail("WebView2 is taking too long to answer. If nothing comes, close this app and open it again."); });
    }

    void begin_pages() {
        if (started) return;
        started = true;
        LOG("the page can start");
        if (!back_to.isEmpty()) { forgets = true; web->Navigate(wide(back_to)); }
        const auto calls = std::exchange(later, {});
        for (const auto& call : calls) call();
    }

    // ---------------------------------------------------------------- the world of the app
    void protocol(const char* name, const QJsonObject& with, std::function<void(const QJsonObject&)> done) {
        if (!web) { done({}); return; }
        const QString method = name, text = QString::fromUtf8(QJsonDocument(with).toJson(QJsonDocument::Compact));
        QPointer<View> me = this;
        const auto end = std::make_shared<std::function<void(const QJsonObject&)>>(std::move(done));
        const HRESULT r = web->CallDevToolsProtocolMethod(wide(method), wide(text), ON(ICoreWebView2CallDevToolsProtocolMethodCompletedHandler, [me, end, method](HRESULT r, LPCWSTR said) {
            if (FAILED(r)) LOG("%s: %08lx", qPrintable(method), r);
            const QJsonObject all = SUCCEEDED(r) && said ? QJsonDocument::fromJson(QString::fromWCharArray(said).toUtf8()).object() : QJsonObject();
            if (me) me->soon([end, all] { (*end)(all); });
        }));
        if (FAILED(r)) soon([end] { (*end)({}); });
    }
    // The same world of the script of the start: it has the same name
    void ask(const QString& code, std::function<void(const QString&)> done) {
        QPointer<View> me = this;
        protocol("Page.getFrameTree", {}, [me, code, done](const QJsonObject& all) {
            const QString frame = all["frameTree"].toObject()["frame"].toObject()["id"].toString();
            if (!me || frame.isEmpty()) { done({}); return; }
            me->protocol("Page.createIsolatedWorld", { { "frameId", frame }, { "worldName", "carla" } }, [me, code, done](const QJsonObject& world) {
                if (!me || !world.contains("executionContextId")) { done({}); return; }
                me->protocol("Runtime.evaluate", { { "expression", code }, { "contextId", world["executionContextId"] }, { "returnByValue", true } },
                    [done](const QJsonObject& said) { done(said["result"].toObject()["value"].toVariant().toString()); });
            });
        });
    }
    void ask_page(const QString& code) { QPointer<View> me = this; ask(code, [me](const QString& said) { if (me && !said.isEmpty()) me->tell(SAID, 0, said); }); }
    // It comes before the page has anything, so it waits for it. It is only for the page, and not for what is inside of it
    void put_start(std::function<void()> done) {
        QPointer<View> me = this;
        const auto add = [me, done] {
            if (!me || at_start.isEmpty()) { done(); return; }
            const QString code = "if (window === top) { const go = () => {" + at_start + "\n}; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go, { once: true }); else go(); }";
            me->protocol("Page.addScriptToEvaluateOnNewDocument", { { "source", code }, { "worldName", "carla" } }, [me, done](const QJsonObject& said) { if (me) me->script = said["identifier"].toString(); done(); });
        };
        if (script.isEmpty()) { add(); return; }
        protocol("Page.removeScriptToEvaluateOnNewDocument", { { "identifier", script } }, [add](const QJsonObject&) { add(); });
        script.clear();
    }
    void hide_ads() { if (const QString code = hiding(site_of(QUrl(last_url))); !code.isEmpty()) ask(code, [](const QString&) {}); }
    void listen() { if (!set.picked.isEmpty() && isVisible()) mouse->start(); else { mouse->stop(); pressed = false; } }
    void look_at_mouse() {
        const bool down = GetAsyncKeyState(GetSystemMetrics(SM_SWAPBUTTON) ? VK_RBUTTON : VK_LBUTTON) < 0;
        if (down == pressed) return;
        POINT at; RECT area; GetCursorPos(&at); GetWindowRect(HWND(winId()), &area);
        const bool here = PtInRect(&area, at) && GetForegroundWindow() == HWND(window()->winId());
        if (down) { pressed = here; return; }       // it has to start in the page, and may end out of it
        pressed = false;
        QTimer::singleShot(80, this, [this] { if (!set.picked.isEmpty() && web && started) ask_page(set.picked); });
    }

    // ---------------------------------------------------------------- ads
    void filter() {
        if (!web || filters == set.ads) return;
        filters = set.ads;
        if (auto more = AS(ICoreWebView2_22, web.p)) {
            if (filters) more->AddWebResourceRequestedFilterWithRequestSourceKinds(L"*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL, COREWEBVIEW2_WEB_RESOURCE_REQUEST_SOURCE_KINDS_ALL);
            else more->RemoveWebResourceRequestedFilterWithRequestSourceKinds(L"*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL, COREWEBVIEW2_WEB_RESOURCE_REQUEST_SOURCE_KINDS_ALL);
        } else if (filters) web->AddWebResourceRequestedFilter(L"*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
        else web->RemoveWebResourceRequestedFilter(L"*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
    }
    void look_at(ICoreWebView2WebResourceRequestedEventArgs* args) {
        Com<ICoreWebView2WebResourceRequest> request; args->get_Request(request.out());
        if (!request) return;
        LPWSTR text = nullptr; request->get_Uri(&text); const QUrl url(taken(text));
        COREWEBVIEW2_WEB_RESOURCE_CONTEXT context; args->get_ResourceContext(&context);
        quint32 type = ads::OTHER;
        switch (context) {
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_DOCUMENT: if (url.matches(going, QUrl::RemoveFragment) || url.matches(QUrl(last_url), QUrl::RemoveFragment)) return; type = ads::FRAME; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_STYLESHEET: type = ads::STYLE; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_IMAGE: type = ads::IMAGE; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_MEDIA: type = ads::MEDIA; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_FONT: type = ads::FONT; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_SCRIPT: type = ads::SCRIPT; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_XML_HTTP_REQUEST: case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_FETCH: case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_EVENT_SOURCE: type = ads::XHR; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_WEBSOCKET: type = ads::SOCKET; break;
            case COREWEBVIEW2_WEB_RESOURCE_CONTEXT_PING: type = ads::PING; break;
            default: break;
        }
        if (!is_stopped(url, site_of(going.isEmpty() ? QUrl(last_url) : going), type)) return;
        Com<ICoreWebView2WebResourceResponse> no; environment->CreateWebResourceResponse(nullptr, 403, L"Blocked", L"", no.out());
        if (!no) return;
        args->put_Response(no.p);
        blocked++;
        if (!told) { told = true; QTimer::singleShot(150, this, [this] { told = false; tell(BLOCKED, blocked); }); }
    }

    // ---------------------------------------------------------------- a page that nobody sees: the same of web.cpp
    void say_state(int now) { if (state != now) { state = now; tell(RESTS, now); } }
    void wait_to_rest() {
        idle->stop(); last->stop();
        if (isVisible()) return;
        if (set.sleeps > 0) idle->start(set.sleeps * 1000);
        if (set.ends > 0) last->start(set.ends * 1000);
    }
    bool is_playing() { BOOL on = FALSE; if (auto more = AS(ICoreWebView2_8, web.p)) more->get_IsDocumentPlayingAudio(&on); return on; }
    void rest(bool ends) {
        if (isVisible() || !web || !started || last_url.isEmpty() || (state == 1 && !ends)) return;
        if (state == 1) { if (!keeps) end_page(); return; }
        if (asking || stopping) { (ends ? last : idle)->start(300); return; }          // it is about to stop
        if (is_playing() || calls || downloads || loading) { (ends ? last : idle)->start(5000); return; }
        asking = true;
        QPointer<View> me = this;
        const auto answered = std::make_shared<bool>(false);
        const auto end = [me, answered, ends](const QString& said) {
            if (!me || *answered) return;
            *answered = true; me->asking = false;
            if (me->isVisible() || !me->web) return;
            me->keeps = said.startsWith("true"); me->scrolled = said.section(' ', 1, 1).toDouble();
            if (ends && !me->keeps) me->end_page(); else me->stop_page();
        };
        ask("(" + WRITTEN + ") + ' ' + scrollY", end);
        QTimer::singleShot(5000, this, [end] { end({}); });             // one that is stuck doesn't answer
    }
    void stop_page() {
        controller->put_IsVisible(FALSE);
        QPointer<View> me = this;
        auto more = AS(ICoreWebView2_3, web.p);
        if (!more) return;
        stopping = true;
        // somebody may come back before it ends
        more->TrySuspend(ON(ICoreWebView2TrySuspendCompletedHandler, [me]([[maybe_unused]] HRESULT r, BOOL done) {
            LOG("suspend %08lx %d", r, done);
            if (me) me->soon([me, done] { me->stopping = false; if (me->isVisible()) me->go_on(); else if (done) me->say_state(1); });
        }));
    }
    void end_page() {
        QPointer<View> me = this;
        const auto ended = std::make_shared<bool>(false);
        const auto end = [me, ended](const QJsonObject& all) {
            if (!me || *ended) return;
            *ended = true;
            if (me->isVisible() || !me->web) return;
            const QJsonArray pages = all["entries"].toArray(); const int now = all["currentIndex"].toInt(); QStringList later;
            for (int i = 0; i < pages.size(); i++) if (const QString url = pages[i].toObject()["url"].toString(); i != now && url != "about:blank") (i < now ? me->past : later) << url;
            if (!later.isEmpty()) me->next = later;
            me->back_to = me->last_url; me->close(); me->say_state(2);
        };
        protocol("Page.getNavigationHistory", {}, end);
        QTimer::singleShot(1500, this, [end] { end({}); });
    }
    void go_back() { BOOL own = FALSE; web->get_CanGoBack(&own); if (own) web->GoBack(); else if (!past.isEmpty()) { next.prepend(last_url); forgets = true; web->Navigate(wide(past.takeLast())); } }
    void go_forward() { BOOL own = FALSE; web->get_CanGoForward(&own); if (own) web->GoForward(); else if (!next.isEmpty()) { past.append(last_url); forgets = true; web->Navigate(wide(next.takeFirst())); } }
    void wake() {
        idle->stop(); last->stop();
        if (state == 2) { say_state(0); loading = true; tell(LOADING, 1); make(); return; }
        if (state == 1 || stopping) go_on();
    }
    void go_on() { if (auto more = AS(ICoreWebView2_3, web.p)) more->Resume(); say_state(0); place(); }
    void sound_off() { if (auto more = AS(ICoreWebView2_8, web.p)) more->put_IsMuted(muted); }
    void tell_sound() { BOOL quiet = FALSE; if (auto more = AS(ICoreWebView2_8, web.p)) more->get_IsMuted(&quiet); tell(SOUND, (is_playing() ? 1 : 0) | (quiet ? 2 : 0)); }

    void place() {
        if (problem) problem->setGeometry(rect());
        if (!controller) return;
        RECT area; GetClientRect(HWND(winId()), &area);       // in the dots of the screen, and not the ones of Qt
        controller->put_Bounds(area);
        controller->put_IsVisible(isVisible());
    }
    void can() {
        BOOL back = FALSE, forward = FALSE; web->get_CanGoBack(&back); web->get_CanGoForward(&forward);
        tell(CAN, (back || !past.isEmpty() ? 1 : 0) | (forward || !next.isEmpty() ? 2 : 0));
    }
    void tell_title() { LPWSTR text = nullptr; web->get_DocumentTitle(&text); const QString title = taken(text); tell(TITLE, 0, title == "about:blank" ? QString() : title); }

    void connect_all() {
        Com<ICoreWebView2Settings> settings; web->get_Settings(settings.out());
        if (settings) settings->put_IsStatusBarEnabled(FALSE);      // the app shows the address of a link

        web->add_SourceChanged(ON(ICoreWebView2SourceChangedEventHandler, [this](ICoreWebView2*, ICoreWebView2SourceChangedEventArgs* args) {
            LPWSTR text = nullptr; web->get_Source(&text); const QString url = taken(text); BOOL other = FALSE; args->get_IsNewDocument(&other);
            last_url = url == "about:blank" ? QString() : url;
            tell(URL, 0, url == "about:blank" ? QString() : QUrl(url).toDisplayString());
            if (other) tell(TITLE);                 // the one of before isn't of this address
            finder.clear();
            can();
        }), &t);
        web->add_DocumentTitleChanged(ON(ICoreWebView2DocumentTitleChangedEventHandler, [this](ICoreWebView2*, IUnknown*) { tell_title(); }), &t);
        web->add_NavigationStarting(ON(ICoreWebView2NavigationStartingEventHandler, [this](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) {
            LPWSTR text = nullptr; args->get_Uri(&text); going = QUrl(taken(text));
            if (BOOL user = FALSE; SUCCEEDED(args->get_IsUserInitiated(&user)) && user && !forgets) next.clear();      // a link
            loading = true; calls = false; blocked = 0; tell(BLOCKED, 0); tell(PROGRESS, 10); tell(LOADING, 1); can(); }), &t);
        web->add_ContentLoading(ON(ICoreWebView2ContentLoadingEventHandler, [this](ICoreWebView2*, ICoreWebView2ContentLoadingEventArgs*) { going.clear(); hide_ads(); tell(PROGRESS, 50); }), &t);
        web->add_NavigationCompleted(ON(ICoreWebView2NavigationCompletedEventHandler, [this](ICoreWebView2*, ICoreWebView2NavigationCompletedEventArgs*) {
            going.clear(); loading = false; hide_ads();
            if (forgets) { forgets = false; QPointer<View> me = this; protocol("Page.resetNavigationHistory", {}, [me](const QJsonObject&) { if (me && me->web) me->can(); }); }
            if (!back_to.isEmpty()) { if (scrolled > 0 && back_to == last_url) ask(QString("scrollTo(0, %1); ''").arg(scrolled), [](const QString&) {}); back_to.clear(); }
            tell_title(); tell(PROGRESS, 100); tell(LOADING, 0); can(); }), &t);
        web->add_HistoryChanged(ON(ICoreWebView2HistoryChangedEventHandler, [this](ICoreWebView2*, IUnknown*) { can(); }), &t);
        // Another window is of the app: it may be a tab. A page can't open one without a click.
        web->add_NewWindowRequested(ON(ICoreWebView2NewWindowRequestedEventHandler, [this](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* args) {
            args->put_Handled(TRUE);
            BOOL user = FALSE; args->get_IsUserInitiated(&user); LPWSTR text = nullptr; args->get_Uri(&text); const QString url = taken(text);
            if (user) tell(OPEN, 0, url);
        }), &t);
        web->add_ContainsFullScreenElementChanged(ON(ICoreWebView2ContainsFullScreenElementChangedEventHandler, [this](ICoreWebView2*, IUnknown*) {
            BOOL on = FALSE; web->get_ContainsFullScreenElement(&on); full = on;
            soon([this, on] { on ? window()->showFullScreen() : window()->showNormal(); });
            tell(FULL, on ? 1 : 0);
        }), &t);
        web->add_ProcessFailed(ON(ICoreWebView2ProcessFailedEventHandler, [this](ICoreWebView2*, ICoreWebView2ProcessFailedEventArgs* args) {
            COREWEBVIEW2_PROCESS_FAILED_KIND kind; args->get_ProcessFailedKind(&kind);
            LOG("process failed %d", kind);
            if (kind == COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED) QMetaObject::invokeMethod(qApp, [] { start_over(); }, Qt::QueuedConnection);
            if (kind == COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) soon([this] { if (web) web->Reload(); });
        }), &t);
        if (auto more = AS(ICoreWebView2_12, web.p)) more->add_StatusBarTextChanged(ON(ICoreWebView2StatusBarTextChangedEventHandler, [this](ICoreWebView2*, IUnknown*) {
            auto more = AS(ICoreWebView2_12, web.p); LPWSTR text = nullptr; more->get_StatusBarText(&text); tell(LINK, 0, taken(text));
        }), &t);
        if (auto more = AS(ICoreWebView2_4, web.p)) more->add_DownloadStarting(ON(ICoreWebView2DownloadStartingEventHandler, [this](ICoreWebView2*, ICoreWebView2DownloadStartingEventArgs* args) { download(args); }), &t);

        web->add_WebResourceRequested(ON(ICoreWebView2WebResourceRequestedEventHandler, [this](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* args) { look_at(args); }), &t);
        // The question is of WebView2. One with the camera or the microphone may be a call, so the page isn't stopped
        web->add_PermissionRequested(ON(ICoreWebView2PermissionRequestedEventHandler, [this](ICoreWebView2*, ICoreWebView2PermissionRequestedEventArgs* args) {
            COREWEBVIEW2_PERMISSION_KIND kind; args->get_PermissionKind(&kind);
            LOG("permission %d", kind);
            if (kind == COREWEBVIEW2_PERMISSION_KIND_MICROPHONE || kind == COREWEBVIEW2_PERMISSION_KIND_CAMERA) calls = true;
        }), &t);
        if (auto more = AS(ICoreWebView2_8, web.p)) {
            more->add_IsMutedChanged(ON(ICoreWebView2IsMutedChangedEventHandler, [this](ICoreWebView2*, IUnknown*) { tell_sound(); }), &t);
            more->add_IsDocumentPlayingAudioChanged(ON(ICoreWebView2IsDocumentPlayingAudioChangedEventHandler, [this](ICoreWebView2*, IUnknown*) { tell_sound(); }), &t);
        }
        if (auto more = AS(ICoreWebView2_15, web.p)) more->add_FaviconChanged(ON(ICoreWebView2FaviconChangedEventHandler, [this](ICoreWebView2*, IUnknown*) {
            QPointer<View> me = this;
            if (auto more = AS(ICoreWebView2_15, web.p)) more->GetFavicon(COREWEBVIEW2_FAVICON_IMAGE_FORMAT_PNG, ON(ICoreWebView2GetFaviconCompletedHandler, [me](HRESULT r, IStream* from) {
                if (!me) return;
                QByteArray data; char part[4096]; ULONG got = 0;
                while (SUCCEEDED(r) && from && data.size() < (4 << 20) && SUCCEEDED(from->Read(part, sizeof part, &got)) && got) data.append(part, got);
                QPixmap picture; picture.loadFromData(data);
                me->tell(ICON, 0, file_of(picture.isNull() ? picture : picture.scaled(32, 32, Qt::KeepAspectRatio, Qt::SmoothTransformation)));
            }));
        }), &t);

        controller->add_GotFocus(ON(ICoreWebView2FocusChangedEventHandler, [this](ICoreWebView2Controller*, IUnknown*) {
            inside = true;
            soon([this] { if (auto* menu = QApplication::activePopupWidget()) menu->close(); if (inside && window()->focusWidget() != this) setFocus(); });
        }), &t);
        controller->add_LostFocus(ON(ICoreWebView2FocusChangedEventHandler, [this](ICoreWebView2Controller*, IUnknown*) { inside = false; }), &t);
        // The keys go to the page, so the ones of the app are looked for here
        controller->add_AcceleratorKeyPressed(ON(ICoreWebView2AcceleratorKeyPressedEventHandler, [this](ICoreWebView2Controller*, ICoreWebView2AcceleratorKeyPressedEventArgs* args) {
            COREWEBVIEW2_KEY_EVENT_KIND kind; args->get_KeyEventKind(&kind);
            if (kind != COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN && kind != COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN) return;
            UINT key = 0; args->get_VirtualKey(&key);
            const QKeySequence keys = sequence(key);
            if (keys.isEmpty() || (full && key == VK_ESCAPE)) return;
            for (auto* one : window()->findChildren<QShortcut*>()) if (one->key() == keys) {
                if (key != VK_ESCAPE) args->put_Handled(TRUE);
                QPointer<QShortcut> still = one;
                soon([this, still] {
                    if (still) emit still->activated();
                    QTimer::singleShot(50, this, [this] { if (qobject_cast<QLineEdit*>(window()->focusWidget())) SetFocus(HWND(window()->winId())); });
                });
                return;
            }
        }), &t);
    }
    static QKeySequence sequence(UINT key) {
        int code = 0;
        if ((key >= 'A' && key <= 'Z') || (key >= '0' && key <= '9')) code = int(key);
        else if (key >= VK_F1 && key <= VK_F24) code = Qt::Key_F1 + int(key - VK_F1);
        else switch (key) {
            case VK_TAB: code = Qt::Key_Tab; break;         case VK_ESCAPE: code = Qt::Key_Escape; break;
            case VK_LEFT: code = Qt::Key_Left; break;       case VK_RIGHT: code = Qt::Key_Right; break;
            case VK_UP: code = Qt::Key_Up; break;           case VK_DOWN: code = Qt::Key_Down; break;
            case VK_ADD: code = Qt::Key_Plus; break;        case VK_SUBTRACT: code = Qt::Key_Minus; break;
            case VK_OEM_PLUS: code = Qt::Key_Equal; break;  case VK_OEM_MINUS: code = Qt::Key_Minus; break;
            case VK_NUMPAD0: code = Qt::Key_0; break;
            default: return {};
        }
        const auto down = [](int one) { return GetKeyState(one) < 0; };
        Qt::KeyboardModifiers held;
        if (down(VK_CONTROL)) held |= Qt::ControlModifier;
        if (down(VK_MENU)) held |= Qt::AltModifier;
        if (down(VK_SHIFT)) held |= Qt::ShiftModifier;
        return QKeySequence(QKeyCombination(held, Qt::Key(code)));
    }

    void download(ICoreWebView2DownloadStartingEventArgs* raw) {
        Com<ICoreWebView2DownloadStartingEventArgs> args = raw;
        Com<ICoreWebView2Deferral> wait; args->GetDeferral(wait.out());
        args->put_Handled(TRUE);            // without the list of Edge
        LPWSTR text = nullptr; args->get_ResultFilePath(&text); const QString first = taken(text);
        QPointer<View> me = this;
        soon([me, args, wait, first] {
            const QString path = place_for(me->window(), first);
            if (path.isEmpty() || !me) { args->put_Cancel(TRUE); if (wait) wait->Complete(); return; }
            args->put_ResultFilePath(wide(QDir::toNativeSeparators(path)));
            Com<ICoreWebView2DownloadOperation> one; args->get_DownloadOperation(one.out());
            const QString name = QFileInfo(path).fileName();
            EventRegistrationToken t;
            if (one) me->downloads++;
            if (one) one->add_StateChanged(ON(ICoreWebView2StateChangedEventHandler, [me, name](ICoreWebView2DownloadOperation* one, IUnknown*) {
                COREWEBVIEW2_DOWNLOAD_STATE state; one->get_State(&state);
                if (me && state != COREWEBVIEW2_DOWNLOAD_STATE_IN_PROGRESS) me->downloads = qMax(0, me->downloads - 1), me->tell(SAVED, state == COREWEBVIEW2_DOWNLOAD_STATE_COMPLETED, name);
            }), &t);
            if (wait) wait->Complete();
        });
    }

    void find(const QString& text, bool before) {
        auto page = AS(ICoreWebView2_28, web.p); auto maker = AS(ICoreWebView2Environment15, environment.p);
        if (!page || !maker) {      // an old WebView2: it finds, but doesn't count
            const QString word = QString::fromUtf8(QJsonDocument(QJsonArray{ text }).toJson(QJsonDocument::Compact));
            web->ExecuteScript(wide(text.isEmpty() ? QString("getSelection().removeAllRanges()") : QString("window.find(%1[0],false,%2,true)").arg(word, before ? "true" : "false")), nullptr);
            return;
        }
        if (text.isEmpty()) { if (finder) finder->Stop(); finder.clear(); wanted.clear(); tell(FOUND, 0); return; }
        if (finder && text == wanted) { before ? finder->FindPrevious() : finder->FindNext(); return; }
        if (!finder) {
            page->get_Find(finder.out());
            if (!finder) return;
            finder->add_MatchCountChanged(ON(ICoreWebView2FindMatchCountChangedEventHandler, [this](ICoreWebView2Find* one, IUnknown*) { INT32 n = 0; one->get_MatchCount(&n); tell(FOUND, qMax(n, 0)); }), &t);
        } else finder->Stop();
        wanted = text;
        Com<ICoreWebView2FindOptions> options; maker->CreateFindOptions(options.out());
        if (!options) return;
        options->put_FindTerm(wide(text)); options->put_SuppressDefaultFindDialog(TRUE); options->put_ShouldHighlightAllMatches(TRUE);
        finder->Start(options.p, ON(ICoreWebView2FindStartCompletedHandler, [this](HRESULT) { if (finder) { INT32 n = 0; finder->get_MatchCount(&n); tell(FOUND, qMax(n, 0)); } }));
    }

    bool event(QEvent* e) override {
        if (e->type() == QEvent::WinIdChange && controller && internalWinId()) { controller->put_ParentWindow(HWND(internalWinId())); }
        return QWidget::event(e);
    }
    void resizeEvent(QResizeEvent*) override { place(); QTimer::singleShot(0, this, [this] { place(); }); }
    void showEvent(QShowEvent*) override { wake(); listen(); QTimer::singleShot(0, this, [this] { place(); }); }
    void hideEvent(QHideEvent* event) override {
        if (controller) controller->put_IsVisible(FALSE);
        mouse->stop();
        if (!event->spontaneous()) wait_to_rest();
    }
    void focusInEvent(QFocusEvent*) override { if (controller && !inside) controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); }

    bool eventFilter(QObject* one, QEvent* e) override {
        switch (e->type()) {
            case QEvent::Move: if (one == window() && controller) controller->NotifyParentWindowPositionChanged(); break;
            case QEvent::MouseButtonPress:      // the keys come back from the page to the app
                if (auto* to = qobject_cast<QWidget*>(one); inside && to && to != this && to->window() == window()) { inside = false; SetFocus(HWND(window()->winId())); }
                break;
            case QEvent::Show:                  // the page is a window of the system: what is over it has to be one too
                if (auto* to = qobject_cast<QLabel*>(one); to && to->objectName() == "notice" && to->window() == window() && isVisible() && !to->internalWinId()) {
                    to->setAttribute(Qt::WA_DontCreateNativeAncestors); to->setAttribute(Qt::WA_NativeWindow); to->winId(); to->raise();
                }
                break;
            default: break;
        }
        return false;
    }
};

void ready() {
    for (const auto& one : std::as_const(views)) if (one) { auto* view = static_cast<View*>(one.data()); if (environment) { if (!view->later.isEmpty() || (view->isVisible() && !view->back_to.isEmpty())) { if (view->state == 2) view->say_state(0); view->make(); } } else view->no_runtime(failed); }
}
void begin() {
    if (asked) return;
    asked = true;
    QLibrary loader("WebView2Loader");
    using Create = HRESULT (STDAPICALLTYPE*)(PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions*, ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler*);
    auto create = reinterpret_cast<Create>(loader.resolve("CreateCoreWebView2EnvironmentWithOptions"));
    if (!create) { failed = HRESULT_FROM_WIN32(ERROR_MOD_NOT_FOUND); return; }
    QDir().mkpath(folder);
    Com<ICoreWebView2EnvironmentOptions> options; options.p = new Options;
    failed = create(nullptr, wide(QDir::toNativeSeparators(folder)), options.p, ON(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler, [](HRESULT r, ICoreWebView2Environment* one) {
        LOG("environment %08lx", r);
        failed = r; if (SUCCEEDED(r)) environment = one;
        ready();
    }));
}
// The process of all the pages ended: each one comes back where it was, as the ones that gave their memory back
void start_over() {
    if (!environment) return;           // another page already said it
    static QList<qint64> times;
    const qint64 now = QDateTime::currentSecsSinceEpoch();
    while (!times.isEmpty() && now - times.first() > 60) times.removeFirst();
    times << now;
    LOG("the browser ended, %d", int(times.size()));
    environment.clear(); asked = false;
    for (const auto& one : std::as_const(views)) if (one) {
        auto* view = static_cast<View*>(one.data());
        if (view->back_to.isEmpty()) view->back_to = view->last_url;
        view->making = view->asking = view->stopping = false;
        view->close();
        if (!view->back_to.isEmpty()) view->say_state(2);
        if (times.size() > 4) view->fail("The process of the pages keeps stopping. Open this app again.");
    }
    if (times.size() <= 4) QTimer::singleShot(500, qApp, [] { begin(); });
}
} // namespace

#define API extern "C" __declspec(dllexport)
// Without a name nothing is kept: the folder goes when the app ends
API void carla_web_start(const char* name) {
    if (!folder.isEmpty()) return;
    hidden = !*name;
    folder = hidden ? QDir::tempPath() + "/carla-web-" + QUuid::createUuid().toString(QUuid::Id128)
                    : QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/" + QString::fromUtf8(name) + "/webview2";
    kept = folder + "/carla";
    start_rules();
}
API void carla_web_set(qint64 what, const char* raw) {
    const QString text = QString::fromUtf8(raw);
    // the lists are in the folder, that `start` gives
    static QString lists; static bool waits = false;
    if (what == LISTS && folder.isEmpty()) { lists = text; waits = true; QTimer::singleShot(0, qApp, [] { if (waits && !folder.isEmpty()) { waits = false; set_lists(lists); } }); return; }
    if (what == AT_START) at_start = text; else set_common(what, text);
    for (const auto& one : std::as_const(views)) if (one) {
        auto* view = static_cast<View*>(one.data());
        if (what == AT_START && view->started) view->put_start([] {});
        if (what == SLEEPS) view->wait_to_rest();
        if (what == PICKED) view->listen();
        if (what == ADS) view->filter();
    }
}
API QWidget* carla_web_make(QWidget* parent, void* host, Say say) {
    auto* view = new View(parent, host, say);
    views.removeAll(nullptr);
    views.append(view);
    begin();
    if (!environment && FAILED(failed)) view->no_runtime(failed);       // its process comes with its first address
    return view;
}
API void carla_web_do(QWidget* one, qint64 what, qint64 number, const char* raw) {
    auto* view = static_cast<View*>(one);
    const QString text = QString::fromUtf8(raw);
    // what stays when the page ends, and comes back with it
    if (what == MUTE) { view->muted = number; if (view->web) view->sound_off(); return; }
    if (what == ZOOM) { view->zoom = qBound(qint64(25), number, qint64(500)) / 100.0; if (view->controller) view->controller->put_ZoomFactor(view->zoom); return; }
    if (what == GO || what == HTML) { view->back_to.clear(); view->next.clear(); }
    if (!view->controller && !view->making && view->later.isEmpty() && what != GO && what != HTML) return;      // it has no page
    if (view->state == 2) { view->say_state(0); view->make(); }
    view->with([=] {
        auto* web = view->web.p;
        switch (what) {
            case GO: web->Navigate(wide(QUrl::fromUserInput(text).toString(QUrl::FullyEncoded))); view->setFocus(); break;
            case BACK: view->go_back(); break;
            case FORWARD: view->go_forward(); break;
            case RELOAD: web->Reload(); break;
            case STOP: web->Stop(); break;
            case FIND: view->find(text, number); break;
            case HTML: web->NavigateToString(wide(text)); break;
            case ASK: view->ask_page(text); break;
            case RUN: web->ExecuteScript(wide(text), nullptr); break;
            case LEAVE_FULL: web->ExecuteScript(L"document.exitFullscreen()", nullptr); break;
            default: break;
        }
    });
}
API void carla_web_end() {
    for (const auto& one : std::as_const(views)) delete one.data();
    views.clear();
    environment.clear();
    if (hidden) QDir(folder).removeRecursively();
}
