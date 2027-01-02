// The web pages of carla-ui: Qt WebEngine, that is Chromium. It is a library apart, that ui.cpp opens only when an app
// makes the first WebView, as it brings some 200 MB.

#include <QtWebEngineWidgets>
#include <QtWidgets>
#include "web.hpp"

namespace {
QWebEngineProfile* profile = nullptr;
QList<QPointer<QWebEngineView>> views;

QTemporaryDir* temporary = nullptr;

struct Guard : QWebEngineUrlRequestInterceptor {
    std::function<void()> blocked;
    using QWebEngineUrlRequestInterceptor::QWebEngineUrlRequestInterceptor;
    void interceptRequest(QWebEngineUrlRequestInfo& info) override {
        using Info = QWebEngineUrlRequestInfo;
        if (!set.ads) return;
        quint32 type = ads::OTHER;
        switch (info.resourceType()) {
            case Info::ResourceTypeMainFrame: case Info::ResourceTypeNavigationPreloadMainFrame: return;        // who asked for it was the person
            case Info::ResourceTypeSubFrame: case Info::ResourceTypeNavigationPreloadSubFrame: type = ads::FRAME; break;
            case Info::ResourceTypeStylesheet: type = ads::STYLE; break;
            case Info::ResourceTypeScript: case Info::ResourceTypeWorker: case Info::ResourceTypeSharedWorker: case Info::ResourceTypeServiceWorker: type = ads::SCRIPT; break;
            case Info::ResourceTypeImage: case Info::ResourceTypeFavicon: type = ads::IMAGE; break;
            case Info::ResourceTypeFontResource: type = ads::FONT; break;
            case Info::ResourceTypeObject: case Info::ResourceTypePluginResource: type = ads::OBJECT; break;
            case Info::ResourceTypeMedia: type = ads::MEDIA; break;
            case Info::ResourceTypeXhr: type = ads::XHR; break;
            case Info::ResourceTypePing: type = ads::PING; break;
            case Info::ResourceTypeWebSocket: type = ads::SOCKET; break;
            default: break;
        }
        if (!is_stopped(info.requestUrl(), site_of(info.firstPartyUrl()), type)) return;
        info.block(true);
        blocked();
    }
};

// It is put in each page before its own scripts, in a world that the page doesn't see
void set_start(const QString& code) {
    auto* all = profile->scripts();
    for (const auto& one : all->find("carla")) all->remove(one);
    if (code.isEmpty()) return;
    QWebEngineScript script;
    script.setName("carla"); script.setSourceCode(code);
    script.setInjectionPoint(QWebEngineScript::DocumentReady); script.setWorldId(QWebEngineScript::ApplicationWorld);
    all->insert(script);
}
double scale() { const double own = qApp->property("carla_scale").toDouble(); return own > 0 ? own : 1; }

QString origin(const QUrl& url) { return url.scheme() + "://" + url.host() + (url.port() > 0 ? ":" + QString::number(url.port()) : QString()); }
bool ask(QWidget* over, const QString& text) {
    QMessageBox box(QMessageBox::Question, "Permission", text, QMessageBox::Yes | QMessageBox::No, over->window());
    box.setTextFormat(Qt::PlainText);
    box.setDefaultButton(QMessageBox::No);
    return box.exec() == QMessageBox::Yes;
}

struct View : QWebEngineView {
    void* host;
    Say say;
    Guard guard;
    int blocked = 0;
    bool told = false;
    bool muted = false, calls = false;      // `calls`: it has the camera or the microphone
    int downloads = 0;
    QTimer *idle = nullptr, *last = nullptr;
    bool keeps = false;                     // something was written in it
    void tell(Tell what, qint64 number = 0, const QString& text = {}) { say(host, what, number, text.toUtf8().constData()); }
    View(QWidget* parent, void* host, Say say) : QWebEngineView(parent), host(host), say(say) {
        auto* page = new QWebEnginePage(profile, this);
        setPage(page);
        setZoomFactor(1 / scale());
        guard.blocked = [this] {        // many come together
            blocked++;
            if (!told) { told = true; QTimer::singleShot(150, this, [this] { told = false; tell(BLOCKED, blocked); }); }
        };
        page->setUrlRequestInterceptor(&guard);
        connect(page, &QWebEnginePage::iconChanged, this, [this](const QIcon& icon) { tell(ICON, 0, file_of(icon.pixmap(QSize(32, 32), 1))); });
        const auto sound = [this] { tell(SOUND, (this->page()->recentlyAudible() ? 1 : 0) | (this->page()->isAudioMuted() ? 2 : 0)); };
        connect(page, &QWebEnginePage::recentlyAudibleChanged, this, sound);
        connect(page, &QWebEnginePage::audioMutedChanged, this, sound);
        qApp->installEventFilter(this);
        idle = new QTimer(this); idle->setSingleShot(true);
        connect(idle, &QTimer::timeout, this, [this] { rest(false); });
        last = new QTimer(this); last->setSingleShot(true);
        connect(last, &QTimer::timeout, this, [this] { rest(true); });
        connect(page, &QWebEnginePage::lifecycleStateChanged, this, [this](QWebEnginePage::LifecycleState state) {
            tell(RESTS, int(state));
            if (state == QWebEnginePage::LifecycleState::Active) this->page()->setAudioMuted(muted);
            give_back();
        });
        page->settings()->setAttribute(QWebEngineSettings::FullScreenSupportEnabled, true);
        page->settings()->setAttribute(QWebEngineSettings::PlaybackRequiresUserGesture, true);
        page->settings()->setAttribute(QWebEngineSettings::JavascriptCanOpenWindows, false);      // only after a click
        connect(page, &QWebEnginePage::urlChanged, this, [this](const QUrl& url) {
            const bool blank = url == QUrl("about:blank");
            tell(URL, 0, blank ? QString() : url.toDisplayString());
            tell(TITLE, 0, blank ? QString() : this->page()->title());      // the one of before isn't of this address
            can(); hide_ads();
        });
        connect(page, &QWebEnginePage::titleChanged, this, [this](const QString& title) { tell(TITLE, 0, title); });
        connect(page, &QWebEnginePage::loadProgress, this, [this](int part) { tell(PROGRESS, part); hide_ads(); });
        connect(page, &QWebEnginePage::loadStarted, this, [this] { blocked = 0; calls = false; tell(BLOCKED, 0); tell(LOADING, 1); can(); });
        connect(page, &QWebEnginePage::loadFinished, this, [this] { tell(LOADING, 0); can(); });
        connect(page, &QWebEnginePage::linkHovered, this, [this](const QString& url) { tell(LINK, 0, url); });
        connect(page, &QWebEnginePage::findTextFinished, this, [this](const QWebEngineFindTextResult& found) { tell(FOUND, found.numberOfMatches()); });
        // another window is of the app: it may be a tab. A page can't open one without a click.
        connect(page, &QWebEnginePage::newWindowRequested, this, [this](QWebEngineNewWindowRequest& request) {
            if (request.isUserInitiated()) tell(OPEN, request.destination() == QWebEngineNewWindowRequest::InNewBackgroundTab, request.requestedUrl().toString(QUrl::FullyEncoded));
        });
        connect(page, &QWebEnginePage::fullScreenRequested, this, [this](QWebEngineFullScreenRequest request) {
            request.accept();
            request.toggleOn() ? window()->showFullScreen() : window()->showNormal();
            tell(FULL, request.toggleOn());
        });
        // Nothing is given without a question. A wrong certificate is refused, which is what Qt does by itself.
        connect(page, &QWebEnginePage::permissionRequested, this, [this](QWebEnginePermission permission) {
            const char* what = nullptr;
            switch (permission.permissionType()) {
                case QWebEnginePermission::PermissionType::MediaAudioCapture: what = "use your microphone"; break;
                case QWebEnginePermission::PermissionType::MediaVideoCapture: what = "use your camera"; break;
                case QWebEnginePermission::PermissionType::MediaAudioVideoCapture: what = "use your camera and your microphone"; break;
                case QWebEnginePermission::PermissionType::Geolocation: what = "know where you are"; break;
                case QWebEnginePermission::PermissionType::Notifications: what = "show notifications"; break;
                case QWebEnginePermission::PermissionType::ClipboardReadWrite: what = "read what you copied"; break;
                case QWebEnginePermission::PermissionType::MouseLock: what = "hide the mouse"; break;
                default: break;
            }
            if (what && ask(this, origin(permission.origin()) + " wants to " + what + ".")) { permission.grant(); calls = calls || strstr(what, "camera") || strstr(what, "microphone"); } else permission.deny();
        });
    }
    ~View() override { qApp->removeEventFilter(this); give_back(); }

    // A page that nobody sees for some time stops: it stays as it was, and takes nothing of the processor. Some time later its process
    // ends, with its memory: it keeps its history and its place, and loads again when somebody comes back. One where something was
    // written isn't ended, as that would be lost. One that plays, calls or downloads goes on.
    void hideEvent(QHideEvent* event) override { QWebEngineView::hideEvent(event); if (!event->spontaneous()) wait_to_rest(); }
    void showEvent(QShowEvent* event) override {
        QWebEngineView::showEvent(event);
        idle->stop(); last->stop();
        if (page()->lifecycleState() != QWebEnginePage::LifecycleState::Active) page()->setLifecycleState(QWebEnginePage::LifecycleState::Active);
    }
    void wait_to_rest() {
        idle->stop(); last->stop();
        if (isVisible()) return;
        if (set.sleeps > 0) idle->start(set.sleeps * 1000);
        if (set.ends > 0) last->start(set.ends * 1000);
    }
    void rest(bool ends) {
        using State = QWebEnginePage::LifecycleState;
        const auto now = page()->lifecycleState();
        if (isVisible() || now == State::Discarded || url().isEmpty() || (now == State::Frozen && !ends)) return;
        if (now == State::Frozen) { if (!keeps) page()->setLifecycleState(State::Discarded); return; }
        if (page()->recentlyAudible() || calls || downloads || page()->isLoading()) { (ends ? last : idle)->start(5000); return; }
        QPointer<View> me = this;
        auto answered = std::make_shared<bool>(false);
        const auto end = [me, answered, ends](bool was_written) {
            if (!me || *answered || me->isVisible()) return;
            *answered = true;
            me->keeps = was_written;
            me->page()->setLifecycleState(ends && !was_written ? State::Discarded : State::Frozen);
        };
        page()->runJavaScript(WRITTEN, QWebEngineScript::ApplicationWorld, [end](const QVariant& said) { end(said.toBool()); });
        QTimer::singleShot(5000, this, [end] { end(false); });          // one that is stuck doesn't answer
    }
    void hide_ads() { if (const QString code = hiding(site_of(url())); !code.isEmpty()) page()->runJavaScript(code, QWebEngineScript::ApplicationWorld); }
    void ask_page(const QString& code) {
        QPointer<View> me = this;
        page()->runJavaScript(code, QWebEngineScript::ApplicationWorld, [me](const QVariant& said) { if (me && !said.toString().isEmpty()) me->tell(SAID, 0, said.toString()); });
    }
    // After a selection with the mouse. The page needs a moment to know of it
    bool eventFilter(QObject* one, QEvent* event) override {
        if (event->type() == QEvent::MouseButtonRelease && !set.picked.isEmpty() && one->isWidgetType() && isAncestorOf(static_cast<QWidget*>(one)))
            QTimer::singleShot(80, this, [this] { if (!set.picked.isEmpty()) ask_page(set.picked); });
        return false;
    }
    void can() { tell(CAN, (history()->canGoBack() ? 1 : 0) | (history()->canGoForward() ? 2 : 0)); }
};

void download(QWebEngineDownloadRequest* request) {
    View* from = nullptr;
    for (const auto& one : views) if (one && one->page() == request->page()) from = static_cast<View*>(one.data());
    const QString path = place_for(from ? from->window() : nullptr, request->suggestedFileName());
    if (path.isEmpty()) { request->cancel(); return; }
    request->setDownloadDirectory(QFileInfo(path).absolutePath());
    request->setDownloadFileName(QFileInfo(path).fileName());
    QPointer<View> still = from;
    if (from) from->downloads++;
    QObject::connect(request, &QWebEngineDownloadRequest::stateChanged, request, [request, still](QWebEngineDownloadRequest::DownloadState state) {
        if (!still) return;
        if (state == QWebEngineDownloadRequest::DownloadCompleted || state == QWebEngineDownloadRequest::DownloadCancelled || state == QWebEngineDownloadRequest::DownloadInterrupted) still->downloads = qMax(0, still->downloads - 1);
        if (state == QWebEngineDownloadRequest::DownloadCompleted) still->tell(SAVED, 1, request->downloadFileName());
        if (state == QWebEngineDownloadRequest::DownloadInterrupted) still->tell(SAVED, 0, request->downloadFileName());
    });
    request->accept();
}
} // namespace

extern "C" {
// It can come before the first page
static QList<QPair<qint64, QByteArray>> waiting;
void carla_web_set(qint64 what, const char* raw) {
    if (!profile) { waiting.append({ what, raw }); return; }
    const QString text = QString::fromUtf8(raw);
    if (what == AT_START) set_start(text); else set_common(what, text);
    if (what == SLEEPS) for (const auto& one : std::as_const(views)) if (one) static_cast<View*>(one.data())->wait_to_rest();
}
// Without a name nothing is kept: no cookies, no cache in the disk
void carla_web_start(const char* name) {
    if (profile) return;
    // Each page keeps less room for what its scripts throw away: with many tabs it is some 30% less memory, and they are as fast.
    // Chromium reads it when it starts
    if (QByteArray flags = qgetenv("QTWEBENGINE_CHROMIUM_FLAGS"); !flags.contains("--js-flags")) qputenv("QTWEBENGINE_CHROMIUM_FLAGS", (flags + " --js-flags=--max-semi-space-size=4").trimmed());
    profile = *name ? new QWebEngineProfile(QString::fromUtf8(name), qApp) : new QWebEngineProfile(qApp);
    QObject::connect(profile, &QWebEngineProfile::downloadRequested, qApp, download);
    if (*name) kept = profile->persistentStoragePath(); else { temporary = new QTemporaryDir; kept = temporary->path(); }
    start_rules();
    for (const auto& one : std::exchange(waiting, {})) carla_web_set(one.first, one.second.constData());
}
QWidget* carla_web_make(QWidget* parent, void* host, Say say) {
    auto* view = new View(parent, host, say);
    views.removeAll(nullptr);
    views.append(view);
    return view;
}
void carla_web_do(QWidget* one, qint64 what, qint64 number, const char* raw) {
    auto* view = static_cast<View*>(one);
    const QString text = QString::fromUtf8(raw);
    switch (what) {
        case GO: view->load(QUrl::fromUserInput(text)); view->setFocus(); break;
        case BACK: view->back(); break;
        case FORWARD: view->forward(); break;
        case RELOAD: view->reload(); break;
        case STOP: view->stop(); break;
        case ZOOM: view->setZoomFactor(qBound(qint64(25), number, qint64(500)) / 100.0 / scale()); break;
        case FIND: view->findText(text, number ? QWebEnginePage::FindBackward : QWebEnginePage::FindFlags()); break;
        case HTML: view->setHtml(text); break;
        case RUN: view->page()->runJavaScript(text); break;
        case LEAVE_FULL: view->triggerPageAction(QWebEnginePage::ExitFullScreen); break;
        case ASK: view->ask_page(text); break;
        case MUTE: view->muted = number; view->page()->setAudioMuted(number); break;
        default: break;
    }
}
// The pages go before the profile, and it writes the cookies when it goes
void carla_web_end() {
    for (const auto& one : views) delete one.data();
    views.clear();
    delete profile;
    profile = nullptr;
    delete temporary; temporary = nullptr;
}
}
