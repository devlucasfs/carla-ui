// The web pages of carla-ui: Qt WebEngine, that is Chromium. It is a library apart, that ui.cpp opens only when an app
// makes the first WebView, as it brings some 200 MB.

#include <QtWebEngineWidgets>
#include <QtWidgets>

// The same numbers of ui.cpp and of include.h.crl
enum Tell { URL, TITLE, PROGRESS, LOADING, CAN, OPEN, LINK, FOUND, FULL, SAVED };
enum Do { GO, BACK, FORWARD, RELOAD, STOP, ZOOM, FIND, HTML, RUN, LEAVE_FULL };
using Say = void (*)(void* host, qint64 what, qint64 number, const char* text);

namespace {
QWebEngineProfile* profile = nullptr;
QList<QPointer<QWebEngineView>> views;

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
    void tell(Tell what, qint64 number = 0, const QString& text = {}) { say(host, what, number, text.toUtf8().constData()); }
    View(QWidget* parent, void* host, Say say) : QWebEngineView(parent), host(host), say(say) {
        auto* page = new QWebEnginePage(profile, this);
        setPage(page);
        page->settings()->setAttribute(QWebEngineSettings::FullScreenSupportEnabled, true);
        page->settings()->setAttribute(QWebEngineSettings::PlaybackRequiresUserGesture, true);
        page->settings()->setAttribute(QWebEngineSettings::JavascriptCanOpenWindows, false);      // only after a click
        connect(page, &QWebEnginePage::urlChanged, this, [this](const QUrl& url) {
            const bool blank = url == QUrl("about:blank");
            tell(URL, 0, blank ? QString() : url.toDisplayString());
            tell(TITLE, 0, blank ? QString() : this->page()->title());      // the one of before isn't of this address
            can();
        });
        connect(page, &QWebEnginePage::titleChanged, this, [this](const QString& title) { tell(TITLE, 0, title); });
        connect(page, &QWebEnginePage::loadProgress, this, [this](int part) { tell(PROGRESS, part); });
        connect(page, &QWebEnginePage::loadStarted, this, [this] { tell(LOADING, 1); can(); });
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
            if (what && ask(this, origin(permission.origin()) + " wants to " + what + ".")) permission.grant(); else permission.deny();
        });
    }
    void can() { tell(CAN, (history()->canGoBack() ? 1 : 0) | (history()->canGoForward() ? 2 : 0)); }
};

void download(QWebEngineDownloadRequest* request) {
    View* from = nullptr;
    for (const auto& one : views) if (one && one->page() == request->page()) from = static_cast<View*>(one.data());
    const QString folder = QStandardPaths::writableLocation(QStandardPaths::DownloadLocation);
    // only the last part of the name: what comes before is of who sent it
    const QString path = QFileDialog::getSaveFileName(from ? from->window() : nullptr, "Save", folder + "/" + QFileInfo(request->suggestedFileName()).fileName());
    if (path.isEmpty()) { request->cancel(); return; }
    request->setDownloadDirectory(QFileInfo(path).absolutePath());
    request->setDownloadFileName(QFileInfo(path).fileName());
    QPointer<View> still = from;
    QObject::connect(request, &QWebEngineDownloadRequest::stateChanged, request, [request, still](QWebEngineDownloadRequest::DownloadState state) {
        if (!still) return;
        if (state == QWebEngineDownloadRequest::DownloadCompleted) still->tell(SAVED, 1, request->downloadFileName());
        if (state == QWebEngineDownloadRequest::DownloadInterrupted) still->tell(SAVED, 0, request->downloadFileName());
    });
    request->accept();
}
} // namespace

extern "C" {
// Without a name nothing is kept: no cookies, no cache in the disk
void carla_web_start(const char* name) {
    if (profile) return;
    profile = *name ? new QWebEngineProfile(QString::fromUtf8(name), qApp) : new QWebEngineProfile(qApp);
    QObject::connect(profile, &QWebEngineProfile::downloadRequested, qApp, download);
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
        case ZOOM: view->setZoomFactor(qBound(qint64(25), number, qint64(500)) / 100.0); break;
        case FIND: view->findText(text, number ? QWebEnginePage::FindBackward : QWebEnginePage::FindFlags()); break;
        case HTML: view->setHtml(text); break;
        case RUN: view->page()->runJavaScript(text); break;
        case LEAVE_FULL: view->triggerPageAction(QWebEnginePage::ExitFullScreen); break;
        default: break;
    }
}
// The pages go before the profile, and it writes the cookies when it goes
void carla_web_end() {
    for (const auto& one : views) delete one.data();
    views.clear();
    delete profile;
    profile = nullptr;
}
}
