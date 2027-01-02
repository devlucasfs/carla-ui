// What the web pages of Linux (web.cpp) and of Windows (web_windows.cpp) have in common: what an app says for all of them, the ads, and the files
#pragma once
#include <QtWidgets>
#include <QtNetwork>
#include "ads.hpp"
#ifdef __GLIBC__
#include <malloc.h>
#endif

// The same numbers of ui.cpp and of include.h.crl
enum Tell { URL, TITLE, PROGRESS, LOADING, CAN, OPEN, LINK, FOUND, FULL, SAVED, ICON, SOUND, SAID, BLOCKED, RESTS };
enum Do { GO, BACK, FORWARD, RELOAD, STOP, ZOOM, FIND, HTML, RUN, LEAVE_FULL, ASK, MUTE };
enum Set { FOLDER, ASKS, ADS, LISTS, ALLOWED, OWN_RULES, AT_START, PICKED, SLEEPS };
using Say = void (*)(void* host, qint64 what, qint64 number, const char* text);

namespace {
// What an app says for all the pages
struct { QString folder; bool asks = true, ads = false; QList<QByteArray> allowed; QString picked; int sleeps = 0, ends = 0; } set;
ads::List own_rules, big_rules;
QString kept;                                   // where the icons and the lists of ads are
bool is_allowed(const QByteArray& site) { return std::any_of(set.allowed.begin(), set.allowed.end(), [&](const auto& one) { return ads::same_site(site, one); }); }
QByteArray site_of(const QUrl& url) { return url.host().toLower().toLatin1(); }

// What a page used is free, but the C library keeps it for later: this gives it back to the system
void give_back() {
#ifdef __GLIBC__
    static QTimer* timer = nullptr;
    if (!timer) { timer = new QTimer(qApp); timer->setSingleShot(true); QObject::connect(timer, &QTimer::timeout, qApp, [] { malloc_trim(0); }); }
    timer->start(1500);
#endif
}

// EasyList and the others: a file that is read in another thread, and comes again after four days
QNetworkAccessManager* network = nullptr;
int lists_turn = 0;
void read_lists(const QStringList& files, int turn) {
    QThreadPool::globalInstance()->start([files, turn] {
        auto* all = new ads::List;
        for (const QString& path : files) { QFile file(path); if (file.open(QIODevice::ReadOnly)) all->add(file.readAll()); }
        QMetaObject::invokeMethod(qApp, [all, turn] { if (turn == lists_turn) big_rules = std::move(*all); delete all; give_back(); }, Qt::QueuedConnection);
    });
}
void set_lists(const QString& text) {
    const int turn = ++lists_turn;
    if (text.isEmpty()) { big_rules = {}; give_back(); return; }
    QStringList files;
    const QStringList urls = text.split('\n', Qt::SkipEmptyParts);
    for (const QString& url : urls) files << kept + "/ads-" + QCryptographicHash::hash(url.toUtf8(), QCryptographicHash::Sha1).toHex().left(12) + ".txt";
    read_lists(files, turn);
    for (int i = 0; i < urls.size(); i++) {
        const QString path = files[i];
        if (QFileInfo(path).lastModified().daysTo(QDateTime::currentDateTime()) < 4 && QFileInfo::exists(path)) continue;
        if (!network) network = new QNetworkAccessManager(qApp);
        QNetworkRequest request{ QUrl(urls[i]) };
        request.setTransferTimeout(60000);
        auto* reply = network->get(request);
        QObject::connect(reply, &QNetworkReply::finished, qApp, [reply, path, files, turn] {
            reply->deleteLater();
            const QByteArray data = reply->readAll();
            if (reply->error() != QNetworkReply::NoError || !data.startsWith("[Adblock")) return;       // the page of a hotel isn't a list
            QSaveFile file(path);
            if (file.open(QIODevice::WriteOnly) && file.write(data) == data.size() && file.commit() && turn == lists_turn) read_lists(files, turn);
        });
    }
}
// The same picture has the same name, so the one of another day is still there
QString file_of(const QPixmap& picture) {
    if (picture.isNull()) return {};
    QByteArray data; QBuffer to(&data); to.open(QIODevice::WriteOnly); picture.save(&to, "PNG");
    const QString folder = kept + "/icons", path = folder + "/" + QCryptographicHash::hash(data, QCryptographicHash::Sha1).toHex() + ".png";
    if (QFileInfo::exists(path)) return path;
    QDir().mkpath(folder);
    QSaveFile file(path);
    return file.open(QIODevice::WriteOnly) && file.write(data) == data.size() && file.commit() ? path : QString();
}
// Where a file goes: who uses the app says it, or it gets a name that nobody has. "" when they don't want it
QString place_for(QWidget* window, const QString& suggested) {
    const QString folder = !set.folder.isEmpty() && QDir(set.folder).exists() ? set.folder : QStandardPaths::writableLocation(QStandardPaths::DownloadLocation);
    // only the last part of the name: what comes before is of who sent it
    const QFileInfo name(QFileInfo(suggested).fileName());
    QString path = folder + "/" + (name.fileName().isEmpty() ? QString("download") : name.fileName());
    if (set.asks) return QFileDialog::getSaveFileName(window, "Save", path);
    for (int i = 1; QFileInfo::exists(path); i++) path = folder + "/" + name.completeBaseName() + QString(" (%1)").arg(i) + (name.suffix().isEmpty() ? QString() : "." + name.suffix());
    return path;
}
bool is_stopped(const QUrl& url, const QByteArray& site, quint32 type) {
    if (!set.ads || (!url.scheme().startsWith("http") && !url.scheme().startsWith("ws")) || is_allowed(site)) return false;
    const QByteArray address = url.toEncoded().toLower();
    const int mine = own_rules.asks(address, site, type);
    if (mine < 0) return false;
    const int big = big_rules.asks(address, site, type);
    return big >= 0 && (mine || big);
}
// JavaScript that hides what is of ads in a page of this site, one time
QString hiding(const QByteArray& site) {
    if (!set.ads || site.isEmpty() || is_allowed(site)) return {};
    QByteArray css; own_rules.css(site, css); big_rules.css(site, css);
    const QString text = QString::fromUtf8(QJsonDocument(QJsonArray{ QString::fromUtf8(css) }).toJson(QJsonDocument::Compact));
    return "if (!globalThis.carlaAds) { globalThis.carlaAds = true; const s = new CSSStyleSheet(); s.replaceSync(" + text + "[0]); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; } ''";
}
// Is there something in the page that somebody wrote, and that would be lost?
const QString WRITTEN = "[...document.querySelectorAll('input,textarea')].some(e => !/^(hidden|submit|button|reset|image|checkbox|radio|range|color)$/.test(e.type) && e.value !== e.defaultValue) || [...document.querySelectorAll('[contenteditable=\"\"],[contenteditable=true]')].some(e => e.textContent.trim())";
void start_rules() { QDir().mkpath(kept); own_rules.add(ads::OWN); }
// The ones that aren't of a page
bool set_common(qint64 what, const QString& text) {
    switch (what) {
        case FOLDER: set.folder = text; return true;
        case ASKS: set.asks = text == "1"; return true;
        case LISTS: set_lists(text); return true;
        case ALLOWED: set.allowed.clear(); for (const auto& one : text.split(',', Qt::SkipEmptyParts)) set.allowed << one.trimmed().toLower().toLatin1(); return true;
        case OWN_RULES: own_rules = {}; own_rules.add(ads::OWN); own_rules.add(text.toUtf8()); return true;
        case SLEEPS: set.sleeps = text.section(',', 0, 0).toInt(); set.ends = text.section(',', 1, 1).toInt(); return true;
        case ADS: set.ads = text == "1"; return true;
        case PICKED: set.picked = text; return true;
        default: return false;
    }
}
} // namespace
