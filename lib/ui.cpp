// The bridge between Carla and Qt 6. It only has what needs Qt: windows, native controls, painting and the size of
// a text. The tree of widgets, what changed in it and where each one goes are in ../include.h.crl.
//
// An `Int` is the `int` of Carla. Everything runs in the main thread.

#include <QtWidgets>
#ifdef _WIN32
// not windows.h, that has names of ours
extern "C" __declspec(dllimport) unsigned long __stdcall GetConsoleProcessList(unsigned long* list, unsigned long room);
extern "C" __declspec(dllimport) int __stdcall FreeConsole();
#else
#include <sys/eventfd.h>
#include <unistd.h>
#include <dlfcn.h>
#endif

using Int = qint64;     // a `long` of Windows has 32 bits

// The same numbers of include.h.crl
enum Kind { BOX = 10, TEXT, BUTTON, FIELD, AREA, CHECK, SWITCH, RADIO, SLIDER, DROPDOWN, PROGRESS, IMAGE, CANVAS, SCROLL, DIVIDER, LIST, MENU, ICON, NUMBER, DATE, MARKDOWN, SPINNER, CHART, GRIP, WEB };
enum Event { BUILD, LAYOUT, TAP, CHANGE, SUBMIT, CALL, PAINT, CLOSE, SCROLLED };
enum Look { FILLED, OUTLINED, FLAT, TONAL, DANGER };

using Dispatch = void (*)(Int event, void* node, Int a, const char* text, void* extra);

namespace {
Dispatch dispatch = nullptr;
void* context = nullptr;
QPainter* painter = nullptr;
bool quiet = false;     // a value that comes from Carla isn't an event
bool pending = false;
int wake = -1;
QByteArray lent;        // the last text given to Carla

struct Theme { QColor primary, on_primary, surface, raised, ink, faint, outline, danger; } theme;

QColor argb(Int value) { return QColor::fromRgba(QRgb(value)); }
QColor mix(QColor a, QColor b, double part) {
    auto one = [&](int x, int y) { return int(x + (y - x) * part); };
    return QColor(one(a.red(), b.red()), one(a.green(), b.green()), one(a.blue(), b.blue()));
}

void schedule() {
    if (pending) return;
    pending = true;
    QTimer::singleShot(0, qApp, [] { if (!pending) return; pending = false; dispatch(BUILD, nullptr, 0, nullptr, nullptr); });
}

// What every control has: the node of the tree that it shows. It is null after the node goes away.
struct Bound {
    void* node = nullptr;
    bool ring = false;      // it has the focus, and it was the keyboard that gave it
    virtual ~Bound() = default;
    void send(Event event, Int value = 0, const char* text = nullptr) {
        if (!node || quiet) return;
        // The last event may have moved what the tree points to, so the tree is made again before this one uses it. Not
        // with a text: its place never moves, and a build now would put the old text back.
        if (pending && !text && event != LAYOUT) { pending = false; dispatch(BUILD, nullptr, 0, nullptr, nullptr); }
        if (node) dispatch(event, node, value, text, nullptr);
    }
};

// Lines in a square of 24. M and L go to a point; O is a circle: x y radius; A is a part of one: x y radius start size
const char* const ICONS[][2] = {
    { "back", "M 19 12 L 5 12 M 11 6 L 5 12 L 11 18" }, { "forward", "M 5 12 L 19 12 M 13 6 L 19 12 L 13 18" },
    { "up", "M 12 19 L 12 5 M 6 11 L 12 5 L 18 11" }, { "down", "M 12 5 L 12 19 M 6 13 L 12 19 L 18 13" },
    { "left", "M 15 5 L 8 12 L 15 19" }, { "right", "M 9 5 L 16 12 L 9 19" }, { "open", "M 5 9 L 12 16 L 19 9" }, { "shut", "M 5 15 L 12 8 L 19 15" },
    { "reload", "A 12 12 7.5 40 285 M 18.5 3 L 18.2 7.6 L 13.6 7.3" }, { "close", "M 6 6 L 18 18 M 18 6 L 6 18" },
    { "add", "M 12 5 L 12 19 M 5 12 L 19 12" }, { "remove", "M 5 12 L 19 12" }, { "check", "M 5 13 L 10 18 L 19 7" },
    { "home", "M 3.5 11 L 12 4 L 20.5 11 M 6 9.5 L 6 20 L 18 20 L 18 9.5" }, { "search", "O 10.5 10.5 6 M 15 15 L 20 20" },
    { "star", "M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5" },
    { "star_full", "F M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5" },
    { "menu", "M 4 7 L 20 7 M 4 12 L 20 12 M 4 17 L 20 17" }, { "more", "F O 12 5 1.6 O 12 12 1.6 O 12 19 1.6" },
    { "lock", "M 6 11 L 18 11 L 18 20 L 6 20 L 6 11 M 8.5 11 L 8.5 8 A 12 8 3.5 180 -180 L 15.5 11" },
    { "warning", "M 12 4 L 21 20 L 3 20 L 12 4 M 12 10 L 12 14.5 M 12 17 L 12 17.2" }, { "info", "O 12 12 8.5 M 12 11 L 12 16 M 12 8 L 12 8.2" },
    { "download", "M 12 4 L 12 15 M 7 10.5 L 12 15.5 L 17 10.5 M 5 20 L 19 20" }, { "upload", "M 12 16 L 12 4.5 M 7 9 L 12 4 L 17 9 M 5 20 L 19 20" },
    { "trash", "M 4 7 L 20 7 M 9 7 L 9 4 L 15 4 L 15 7 M 6 7 L 7 20 L 17 20 L 18 7 M 10 11 L 10 16 M 14 11 L 14 16" },
    { "edit", "M 4 20 L 5 15.5 L 16 4.5 L 19.5 8 L 8.5 19 L 4 20" }, { "clock", "O 12 12 8.5 M 12 7 L 12 12 L 15.5 14" },
    { "person", "O 12 8 4 M 4.5 20.5 A 12 20.5 7.5 180 -180" }, { "folder", "M 3 6 L 9.5 6 L 11.5 8.5 L 21 8.5 L 21 19 L 3 19 L 3 6" },
    { "file", "M 6 3 L 14 3 L 18.5 7.5 L 18.5 21 L 6 21 L 6 3 M 14 3 L 14 7.5 L 18.5 7.5" }, { "copy", "M 9 8 L 20 8 L 20 20 L 9 20 L 9 8 M 15 8 L 15 4 L 4 4 L 4 16 L 9 16" },
    { "play", "F M 7 4.5 L 19 12 L 7 19.5 L 7 4.5" }, { "pause", "F M 6.5 5 L 10 5 L 10 19 L 6.5 19 L 6.5 5 M 14 5 L 17.5 5 L 17.5 19 L 14 19 L 14 5" },
    { "sun", "O 12 12 4 M 12 2.5 L 12 5 M 12 19 L 12 21.5 M 2.5 12 L 5 12 M 19 12 L 21.5 12 M 5.3 5.3 L 7 7 M 17 17 L 18.7 18.7 M 18.7 5.3 L 17 7 M 7 17 L 5.3 18.7" },
    { "settings", "M 4 7 L 12 7 M 18 7 L 20 7 O 15 7 2.5 M 4 17 L 6 17 M 12 17 L 20 17 O 9 17 2.5" }, { "globe", "O 12 12 8.5 M 3.5 12 L 20.5 12 M 12 3.5 L 8.5 8 L 8.5 16 L 12 20.5 L 15.5 16 L 15.5 8 L 12 3.5" },
};
void draw_icon(QPainter& p, const QString& name, const QRectF& area, const QColor& color) {
    const char* lines = nullptr;
    for (const auto& one : ICONS) if (name == one[0]) lines = one[1];
    if (!lines) return;
    const double k = qMin(area.width(), area.height()) / 24;
    const double x = area.center().x() - 12 * k, y = area.center().y() - 12 * k;
    const QStringList parts = QString(lines).split(' ');
    QPainterPath path;
    bool full = false;
    for (int i = 0; i < parts.size();) {
        const QChar what = parts[i++][0];
        auto next = [&] { return parts[i++].toDouble(); };
        if (what == 'F') { full = true; continue; }
        const double at_x = x + next() * k, at_y = y + next() * k;
        if (what == 'M') path.moveTo(at_x, at_y);
        if (what == 'L') path.lineTo(at_x, at_y);
        if (what == 'O') { const double r = next() * k; path.addEllipse(QPointF(at_x, at_y), r, r); }
        if (what == 'A') {
            const double r = next() * k, start = next(), size = next();
            const QRectF circle(at_x - r, at_y - r, 2 * r, 2 * r);
            if (path.elementCount() == 0) path.arcMoveTo(circle, start);
            path.arcTo(circle, start, size);
        }
    }
    p.setPen(QPen(color, qMax(1.2, 1.8 * k), Qt::SolidLine, Qt::RoundCap, Qt::RoundJoin));
    p.setBrush(full ? QBrush(color) : QBrush(Qt::NoBrush));
    p.drawPath(path);
}

// Our own widgets. The ones of Chromium have no RTTI, so a `dynamic_cast` of a widget that may not be ours can crash.
QHash<const QObject*, Bound*> ours;
Bound* bound_of(const QObject* one) { return ours.value(one, nullptr); }
template <class T> T* keep(T* one) {
    ours.insert(one, one);
    QObject::connect(one, &QObject::destroyed, [](QObject* gone) { ours.remove(gone); });
    return one;
}

QFont font_of(Int size, Int weight) {
    QFont font = QApplication::font();
    font.setPixelSize(size > 0 ? int(size) : 14);
    font.setWeight(QFont::Weight(weight > 0 ? int(weight) : 400));
    return font;
}

// Behind a box, and the mouse goes through it
struct Shadow : QWidget {
    int depth = 0, radius = 0;
    explicit Shadow(QWidget* parent) : QWidget(parent) { setAttribute(Qt::WA_TransparentForMouseEvents); }
    int margin() const { return depth * 3; }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        p.setPen(Qt::NoPen);
        const int m = margin();
        for (int i = 0; i < m; i++) {
            p.setBrush(QColor(0, 0, 0, qMax(1, 26 / m)));
            p.drawRoundedRect(QRectF(rect()).adjusted(i, i + depth, -i, -i + depth), radius + m - i, radius + m - i);
        }
    }
};

struct Box : QWidget, Bound {
    QColor fill, border;
    int radius = 0, line = 0, ms = 0;       // `ms`: how long a change takes
    bool placed = false;                    // the first place and the first color come at once
    bool blocks = false;                    // a tap ends here, and does nothing
    QPropertyAnimation* moving = nullptr;
    QVariantAnimation* coloring = nullptr;
    bool taps = false, over = false, down = false;
    QPointer<Shadow> shadow;
    explicit Box(QWidget* parent) : QWidget(parent) {}
    ~Box() override { delete shadow; }
    void place(const QRect& to) {
        if (moving && moving->state() == QAbstractAnimation::Running) {
            if (moving->endValue().toRect() == to) return;
            moving->stop();
        }
        if (ms <= 0 || !placed || geometry() == to) { placed = true; setGeometry(to); return; }
        if (!moving) moving = new QPropertyAnimation(this, "geometry", this);
        moving->setDuration(ms); moving->setEasingCurve(QEasingCurve::OutCubic);
        moving->setStartValue(geometry()); moving->setEndValue(to); moving->start();
    }
    void color(const QColor& to) {
        if (coloring) coloring->stop();
        if (ms <= 0 || !placed || !fill.isValid() || !to.isValid()) { fill = to; return; }
        if (!coloring) {
            coloring = new QVariantAnimation(this);
            connect(coloring, &QVariantAnimation::valueChanged, this, [this](const QVariant& now) { fill = now.value<QColor>(); update(); });
        }
        coloring->setDuration(ms); coloring->setStartValue(fill); coloring->setEndValue(to); coloring->start();
    }
    void follow() {
        if (!shadow) return;
        const int m = shadow->margin();
        shadow->setGeometry(geometry().adjusted(-m, -m, m, m));
        shadow->show();
    }
    void moveEvent(QMoveEvent*) override { follow(); }
    void resizeEvent(QResizeEvent*) override { follow(); }
    void set_taps(bool on) {
        taps = on;
        setCursor(on ? Qt::PointingHandCursor : Qt::ArrowCursor);
        setFocusPolicy(on ? Qt::TabFocus : Qt::NoFocus);
    }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        const double half = line / 2.0;
        const QRectF area = QRectF(rect()).adjusted(half, half, -half, -half);
        const double round = qMin<double>(radius, qMin(width(), height()) / 2.0);
        p.setPen(line ? QPen(border, line) : QPen(Qt::NoPen));
        p.setBrush(fill.isValid() ? QBrush(fill) : QBrush(Qt::NoBrush));
        p.drawRoundedRect(area, round, round);
        if (taps && (over || down)) {
            QColor veil = theme.ink; veil.setAlpha(down ? 34 : 16);
            p.setPen(Qt::NoPen); p.setBrush(veil); p.drawRoundedRect(area, round, round);
        }
        if (ring) { p.setPen(QPen(theme.primary, 2)); p.setBrush(Qt::NoBrush); p.drawRoundedRect(QRectF(rect()).adjusted(1, 1, -1, -1), round, round); }
    }
    void enterEvent(QEnterEvent*) override { over = true; if (taps) update(); }
    void leaveEvent(QEvent*) override { over = false; if (taps) update(); }
    void mousePressEvent(QMouseEvent* event) override {
        if (blocks) return;
        if (!taps || event->button() != Qt::LeftButton) { event->ignore(); return; }
        down = true; update();
    }
    void mouseReleaseEvent(QMouseEvent* event) override {
        if (blocks) return;
        if (!down) { event->ignore(); return; }
        down = false; update();
        if (rect().contains(event->position().toPoint())) send(TAP);
    }
    void keyPressEvent(QKeyEvent* event) override {
        if (taps && (event->key() == Qt::Key_Space || event->key() == Qt::Key_Return || event->key() == Qt::Key_Enter)) send(TAP);
        else event->ignore();
    }
};

struct Label : QLabel, Bound {
    bool marks = false;
    explicit Label(QWidget* parent, bool marks = false) : QLabel(parent), marks(marks) {
        setTextFormat(marks ? Qt::MarkdownText : Qt::PlainText); setWordWrap(true); setOpenExternalLinks(marks);
    }
    // The color of a link is taken when the text is read, so with other colors it's read again
    void changeEvent(QEvent* event) override {
        QLabel::changeEvent(event);
        if (marks && event->type() == QEvent::PaletteChange && !text().isEmpty()) { const QString now = text(); clear(); setText(now); }
    }
};

struct Icon : QWidget, Bound {
    QString name;
    QColor color;
    explicit Icon(QWidget* parent) : QWidget(parent) { setAttribute(Qt::WA_TransparentForMouseEvents); }
    QSize sizeHint() const override { return { 24, 24 }; }
    void paintEvent(QPaintEvent*) override { QPainter p(this); p.setRenderHint(QPainter::Antialiasing); draw_icon(p, name, rect(), color.isValid() ? color : theme.ink); }
};

struct Spinner : QWidget, Bound {
    int turn = 0;
    QTimer timer;
    explicit Spinner(QWidget* parent) : QWidget(parent) { connect(&timer, &QTimer::timeout, this, [this] { turn = (turn + 6) % 360; update(); }); }
    void showEvent(QShowEvent*) override { timer.start(16); }
    void hideEvent(QHideEvent*) override { timer.stop(); }
    QSize sizeHint() const override { return { 32, 32 }; }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        const double line = qMax(2.0, qMin(width(), height()) / 10.0), side = qMin(width(), height()) - 2 * line;
        const QRectF circle((width() - side) / 2, (height() - side) / 2, side, side);
        p.setPen(QPen(mix(theme.surface, theme.primary, .25), line)); p.drawEllipse(circle);
        p.setPen(QPen(theme.primary, line, Qt::SolidLine, Qt::RoundCap)); p.drawArc(circle, -turn * 16, 100 * 16);
    }
};

struct Chart : QWidget, Bound {
    QList<double> values;
    bool bars = false;
    explicit Chart(QWidget* parent) : QWidget(parent) {}
    QSize sizeHint() const override { return { 240, 140 }; }
    void paintEvent(QPaintEvent*) override {
        if (values.isEmpty()) return;
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        const auto [least, most] = std::minmax_element(values.begin(), values.end());
        double low = qMin(0.0, *least), high = qMax(0.0, *most);
        if (high == low) high = low + 1;
        const QFontMetrics fm(font());
        const double left = qMax(fm.horizontalAdvance(QString::number(high)), fm.horizontalAdvance(QString::number(low))) + 8, top = 8, w = width() - left - 6, h = height() - 16;
        auto y_of = [&](double v) { return top + h - (v - low) / (high - low) * h; };
        for (const double part : { low, (low + high) / 2, high }) {
            p.setPen(QPen(mix(theme.surface, theme.outline, .6), 1)); p.drawLine(QPointF(left, y_of(part)), QPointF(width() - 6, y_of(part)));
            p.setPen(theme.faint); p.drawText(QRectF(0, y_of(part) - 9, left - 6, 18), Qt::AlignRight | Qt::AlignVCenter, QString::number(part));
        }
        const int n = int(values.size());
        if (bars) {
            const double each = w / n, thick = qMax(1.0, each * .64);
            p.setPen(Qt::NoPen); p.setBrush(theme.primary);
            for (int i = 0; i < n; i++) {
                const double a = y_of(values[i]), b = y_of(0);
                p.drawRoundedRect(QRectF(left + i * each + (each - thick) / 2, qMin(a, b), thick, qAbs(a - b)), qMin(4.0, thick / 2), qMin(4.0, thick / 2));
            }
            return;
        }
        QPolygonF line;
        for (int i = 0; i < n; i++) line << QPointF(left + (n > 1 ? w * i / (n - 1) : w / 2), y_of(values[i]));
        QPolygonF under = line;
        under << QPointF(line.last().x(), y_of(low)) << QPointF(line.first().x(), y_of(low));
        QColor veil = theme.primary; veil.setAlpha(34);
        p.setPen(Qt::NoPen); p.setBrush(veil); p.drawPolygon(under);
        p.setPen(QPen(theme.primary, 2.2, Qt::SolidLine, Qt::RoundCap, Qt::RoundJoin)); p.setBrush(Qt::NoBrush); p.drawPolyline(line);
        if (n <= 24) { p.setPen(QPen(theme.surface, 1.5)); p.setBrush(theme.primary); for (const auto& at : line) p.drawEllipse(at, 4, 4); }
    }
};

// What is between the two sides of a Split: it gives how much the mouse moved it
struct Grip : QWidget, Bound {
    int from = 0;
    explicit Grip(QWidget* parent) : QWidget(parent) { setCursor(Qt::SplitHCursor); }
    QSize sizeHint() const override { return { 7, 40 }; }
    void enterEvent(QEnterEvent*) override { update(); }
    void leaveEvent(QEvent*) override { update(); }
    void paintEvent(QPaintEvent*) override { QPainter(this).fillRect(QRect(width() / 2 - (underMouse() ? 1 : 0), 0, underMouse() ? 3 : 1, height()), underMouse() ? theme.primary : mix(theme.surface, theme.outline, .6)); }
    void mousePressEvent(QMouseEvent* event) override { from = event->globalPosition().toPoint().x(); }
    void mouseMoveEvent(QMouseEvent* event) override {
        const int now = event->globalPosition().toPoint().x();
        if (now != from) { const int by = now - from; from = now; send(CHANGE, by); }
    }
};

struct Number : QSpinBox, Bound {
    explicit Number(QWidget* parent) : QSpinBox(parent) {
        setButtonSymbols(QAbstractSpinBox::PlusMinus);
        connect(this, &QSpinBox::valueChanged, this, [this](int value) { send(CHANGE, value); });
    }
    void wheelEvent(QWheelEvent* event) override { event->ignore(); }
};

struct Date : QDateEdit, Bound {
    explicit Date(QWidget* parent) : QDateEdit(parent) {
        setCalendarPopup(true);
        connect(this, &QDateEdit::dateChanged, this, [this](QDate day) { send(CHANGE, 0, day.toString(Qt::ISODate).toUtf8().constData()); });
    }
    void wheelEvent(QWheelEvent* event) override { event->ignore(); }
};

// The page is of lib/web.cpp, that is only opened by the first one of these
struct Web : QWidget, Bound {
    using Say = void (*)(void*, Int, Int, const char*);
    static inline void (*start)(const char*) = nullptr;
    static inline QWidget* (*make)(QWidget*, void*, Say) = nullptr;
    static inline void (*act)(QWidget*, Int, Int, const char*) = nullptr;
    static inline void (*end)() = nullptr;
    static inline QByteArray name;
    QWidget* view = nullptr;
    static bool load() {
        static bool tried = false;
        if (tried) return make;
        tried = true;
        QLibrary library("carla-ui-web");
        if (!library.load()) {
#ifndef _WIN32                          // the Qt of MinGW has no WebEngine
            // next to this one
            Dl_info here;
            if (dladdr(reinterpret_cast<void*>(&load), &here)) { library.setFileName(QFileInfo(here.dli_fname).absolutePath() + "/libcarla-ui-web.so"); library.load(); }
#endif
        }
        start = reinterpret_cast<void (*)(const char*)>(library.resolve("carla_web_start"));
        act = reinterpret_cast<void (*)(QWidget*, Int, Int, const char*)>(library.resolve("carla_web_do"));
        end = reinterpret_cast<void (*)()>(library.resolve("carla_web_end"));
        make = reinterpret_cast<QWidget* (*)(QWidget*, void*, Say)>(library.resolve("carla_web_make"));
        if (make) start(name.constData()); else qWarning("no web: %s", qPrintable(library.errorString()));
        return make;
    }
    explicit Web(QWidget* parent) : QWidget(parent) {
        if (load()) view = make(this, this, [](void* host, Int what, Int number, const char* text) { static_cast<Web*>(host)->tell(what, number, text); });
        else view = new QLabel("This app has no web: it needs Qt WebEngine, that is only in Linux, and libcarla-ui-web.so.", this);
        setFocusProxy(view);
    }
    void tell(Int what, Int number, const char* text) { if (node) dispatch(CHANGE, node, number * 16 + what, text, nullptr); }
    QSize sizeHint() const override { return { 640, 480 }; }
    void resizeEvent(QResizeEvent*) override { view->setGeometry(rect()); }
};

struct Button : QAbstractButton, Bound {
    Int look = FILLED;
    QString icon;
    explicit Button(QWidget* parent) : QAbstractButton(parent) {
        setCursor(Qt::PointingHandCursor);
        connect(this, &QAbstractButton::clicked, this, [this] { send(TAP); });
    }
    QSize sizeHint() const override {
        const QFontMetrics fm(font());
        if (text().isEmpty()) return { 38, 38 };
        return { qMax(40, fm.horizontalAdvance(text()) + (look == FLAT ? 24 : 40) + (icon.isEmpty() ? 0 : 24)), fm.height() + 20 };
    }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        QColor back, front = theme.primary;
        if (look == FILLED) { back = theme.primary; front = theme.on_primary; }
        if (look == DANGER) { back = theme.danger; front = Qt::white; }
        if (look == TONAL) back = mix(theme.surface, theme.primary, .2);
        if (!isEnabled()) { front = mix(theme.surface, theme.ink, .4); if (back.isValid()) back = mix(theme.surface, theme.ink, .12); }
        const QRectF area = QRectF(rect()).adjusted(.5, .5, -.5, -.5);
        const double round = qMin(area.height() / 2, 20.0);
        p.setPen(look == OUTLINED ? QPen(theme.outline, 1) : QPen(Qt::NoPen));
        p.setBrush(back.isValid() ? QBrush(back) : QBrush(Qt::NoBrush));
        p.drawRoundedRect(area, round, round);
        if (isEnabled() && (underMouse() || isDown())) {
            QColor veil = front; veil.setAlpha(isDown() ? 50 : 24);
            p.setPen(Qt::NoPen); p.setBrush(veil); p.drawRoundedRect(area, round, round);
        }
        if (ring) { p.setPen(QPen(look == FILLED ? theme.ink : theme.primary, 2)); p.setBrush(Qt::NoBrush); p.drawRoundedRect(area.adjusted(1, 1, -1, -1), round, round); }
        p.setPen(front);
        p.setFont(font());
        if (icon.isEmpty()) { p.drawText(rect(), Qt::AlignCenter, text()); return; }
        const int words_size = text().isEmpty() ? 0 : QFontMetrics(font()).horizontalAdvance(text()) + 6;
        const double left = (width() - words_size - 18) / 2.0;
        draw_icon(p, icon, QRectF(left, height() / 2.0 - 9, 18, 18), text().isEmpty() && look == FLAT && isEnabled() ? theme.ink : front);
        p.setPen(front);
        p.drawText(QRectF(left + 24, 0, words_size, height()), Qt::AlignVCenter | Qt::AlignLeft, text());
    }
};

// A button with a list that opens under it. It gives the number of what was chosen.
struct Menu : Button {
    QStringList lines;
    explicit Menu(QWidget* parent) : Button(parent) {
        look = FLAT;
        disconnect(this, &QAbstractButton::clicked, nullptr, nullptr);
        connect(this, &QAbstractButton::clicked, this, [this] {
            auto* menu = new QMenu(this);
            menu->setAttribute(Qt::WA_DeleteOnClose);
            for (int i = 0; i < lines.size(); i++) {
                if (lines[i] == "-") { menu->addSeparator(); continue; }
                connect(menu->addAction(QString(lines[i]).replace("&", "&&")), &QAction::triggered, this, [this, i] { send(CHANGE, i); });
            }
            menu->popup(mapToGlobal(QPoint(0, height() + 4)));
        });
    }
};

struct Field : QLineEdit, Bound {
    explicit Field(QWidget* parent) : QLineEdit(parent) {
        connect(this, &QLineEdit::textChanged, this, [this](const QString& text) { send(CHANGE, 0, text.toUtf8().constData()); });
        connect(this, &QLineEdit::returnPressed, this, [this] { send(SUBMIT); });
    }
};

struct Area : QPlainTextEdit, Bound {
    explicit Area(QWidget* parent) : QPlainTextEdit(parent) {
        connect(this, &QPlainTextEdit::textChanged, this, [this] { send(CHANGE, 0, toPlainText().toUtf8().constData()); });
    }
};

// A checkbox, a switch and a radio: the same thing with three drawings
struct Toggle : QAbstractButton, Bound {
    Kind kind;
    Toggle(QWidget* parent, Kind kind) : QAbstractButton(parent), kind(kind) {
        setCheckable(true);
        setCursor(Qt::PointingHandCursor);
        connect(this, &QAbstractButton::clicked, this, [this] {
            const bool on = isChecked();
            // the value is the one that Carla has: if it doesn't change there, it doesn't change here
            if (this->kind == RADIO) setChecked(true);
            send(CHANGE, on || this->kind == RADIO);
        });
    }
    int mark() const { return kind == SWITCH ? 46 : 20; }
    QSize size_in(Int room) const {
        if (text().isEmpty()) return { mark() + 2, 28 };
        const QRect area = QFontMetrics(font()).boundingRect(QRect(0, 0, int(qBound(1L, room - mark() - 13, 1000000L)), 1000000), Qt::TextWordWrap | Qt::AlignLeft, text());
        return { mark() + 13 + area.width(), qMax(28, area.height() + 8) };
    }
    QSize sizeHint() const override { return size_in(1000000); }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        const bool on = isChecked();
        QColor main = on ? theme.primary : theme.faint;
        if (!isEnabled()) main = mix(theme.surface, theme.ink, .3);
        const double middle = height() / 2.0;
        if (kind == SWITCH) {
            const QRectF track(1, middle - 13, 44, 26);
            p.setPen(QPen(on ? main : theme.outline, on ? 0 : 1.5));
            p.setBrush(on ? main : theme.raised);
            p.drawRoundedRect(track, 13, 13);
            p.setPen(Qt::NoPen);
            p.setBrush(on ? theme.on_primary : main);
            const double r = on ? 9 : 7;
            p.drawEllipse(QPointF(on ? 32 : 14, middle), r, r);
        } else if (kind == CHECK) {
            const QRectF square(2, middle - 9, 18, 18);
            p.setPen(on ? QPen(Qt::NoPen) : QPen(main, 2));
            p.setBrush(on ? QBrush(main) : QBrush(Qt::NoBrush));
            p.drawRoundedRect(square, 4, 4);
            if (on) {
                p.setPen(QPen(theme.on_primary, 2.2, Qt::SolidLine, Qt::RoundCap, Qt::RoundJoin));
                p.drawPolyline(QPolygonF({ { 6, middle }, { 9.5, middle + 3.7 }, { 16, middle - 4 } }));
            }
        } else {
            p.setPen(QPen(main, 2)); p.setBrush(Qt::NoBrush);
            p.drawEllipse(QPointF(11, middle), 9, 9);
            if (on) { p.setPen(Qt::NoPen); p.setBrush(main); p.drawEllipse(QPointF(11, middle), 5, 5); }
        }
        if (ring) { p.setPen(QPen(theme.primary, 1, Qt::DotLine)); p.setBrush(Qt::NoBrush); p.drawRoundedRect(QRectF(rect()).adjusted(.5, .5, -.5, -.5), 6, 6); }
        p.setPen(isEnabled() ? theme.ink : main);
        p.setFont(font());
        p.drawText(rect().adjusted(mark() + 12, 0, 0, 0), Qt::AlignVCenter | Qt::AlignLeft | Qt::TextWordWrap, text());
    }
};

struct Slider : QAbstractSlider, Bound {
    explicit Slider(QWidget* parent) : QAbstractSlider(parent) {
        setOrientation(Qt::Horizontal);
        setFocusPolicy(Qt::StrongFocus);
        setCursor(Qt::PointingHandCursor);
        connect(this, &QAbstractSlider::valueChanged, this, [this](int value) { update(); send(CHANGE, value); });
    }
    QSize sizeHint() const override { return { 240, 32 }; }
    double part() const { return maximum() > minimum() ? double(value() - minimum()) / (maximum() - minimum()) : 0; }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        const double middle = height() / 2.0, x = 11 + part() * (width() - 22);
        const QColor main = isEnabled() ? theme.primary : theme.outline;
        p.setPen(Qt::NoPen);
        p.setBrush(mix(theme.surface, main, .25)); p.drawRoundedRect(QRectF(8, middle - 3, width() - 16, 6), 3, 3);
        p.setBrush(main); p.drawRoundedRect(QRectF(8, middle - 3, x - 8, 6), 3, 3);
        if (ring || underMouse()) { QColor veil = main; veil.setAlpha(40); p.setBrush(veil); p.drawEllipse(QPointF(x, middle), 15, 15); p.setBrush(main); }
        p.drawEllipse(QPointF(x, middle), 9, 9);
    }
    void go(QMouseEvent* event) { setValue(minimum() + qRound((event->position().x() - 11) / qMax(1, width() - 22) * (maximum() - minimum()))); }
    void mousePressEvent(QMouseEvent* event) override { go(event); }
    void mouseMoveEvent(QMouseEvent* event) override { go(event); }
};

struct Dropdown : QComboBox, Bound {
    explicit Dropdown(QWidget* parent) : QComboBox(parent) {
        setCursor(Qt::PointingHandCursor);
        connect(this, &QComboBox::currentIndexChanged, this, [this](int index) { if (index >= 0) send(CHANGE, index); });
    }
    // it would steal the wheel from the list that it is in
    void wheelEvent(QWheelEvent* event) override { event->ignore(); }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        p.setPen(QPen(hasFocus() ? theme.primary : theme.outline, hasFocus() ? 2 : 1));
        p.setBrush(theme.raised);
        p.drawRoundedRect(QRectF(rect()).adjusted(1, 1, -1, -1), 8, 8);
        p.setPen(isEnabled() ? theme.ink : theme.faint);
        p.drawText(rect().adjusted(13, 0, -30, 0), Qt::AlignVCenter | Qt::AlignLeft, currentText());
        p.setPen(QPen(theme.faint, 2, Qt::SolidLine, Qt::RoundCap, Qt::RoundJoin));
        const double x = width() - 20, y = height() / 2.0;
        p.drawPolyline(QPolygonF({ { x - 4, y - 2 }, { x, y + 2 }, { x + 4, y - 2 } }));
    }
};

struct Progress : QWidget, Bound {
    Int value = 0;
    int turn = 0;
    QTimer timer;
    explicit Progress(QWidget* parent) : QWidget(parent) { connect(&timer, &QTimer::timeout, this, [this] { turn = (turn + 2) % 140; update(); }); }
    QSize sizeHint() const override { return { 240, 6 }; }
    void set(Int now) {
        if (now == value) return;
        value = now;
        if (value < 0) timer.start(16); else timer.stop();      // less than 0: nobody knows how much is left
        update();
    }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        p.setPen(Qt::NoPen);
        const double r = height() / 2.0;
        p.setBrush(mix(theme.surface, theme.primary, .25)); p.drawRoundedRect(rect(), r, r);
        p.setBrush(theme.primary);
        if (value < 0) { QPainterPath clip; clip.addRoundedRect(rect(), r, r); p.setClipPath(clip); p.drawRoundedRect(QRectF((turn - 40) / 100.0 * width(), 0, .4 * width(), height()), r, r); }
        else p.drawRoundedRect(QRectF(0, 0, width() * qMin(value, 100L) / 100.0, height()), r, r);
    }
};

struct Picture : QWidget, Bound {
    QPixmap image;
    QString path;
    int radius = 0;
    explicit Picture(QWidget* parent) : QWidget(parent) {}
    QSize sizeHint() const override { return image.isNull() ? QSize(48, 48) : image.size(); }
    void paintEvent(QPaintEvent*) override {
        QPainter p(this);
        p.setRenderHints(QPainter::Antialiasing | QPainter::SmoothPixmapTransform);
        if (image.isNull()) { p.setPen(QPen(theme.outline, 1)); p.drawRect(rect().adjusted(0, 0, -1, -1)); p.drawLine(rect().topLeft(), rect().bottomRight()); p.drawLine(rect().topRight(), rect().bottomLeft()); return; }
        const QSize size = image.size().scaled(this->size(), Qt::KeepAspectRatio);
        const QRect place(QPoint((width() - size.width()) / 2, (height() - size.height()) / 2), size);
        if (radius) { QPainterPath clip; clip.addRoundedRect(place, radius, radius); p.setClipPath(clip); }
        p.drawPixmap(place, image);
    }
};

struct Canvas : QWidget, Bound {
    explicit Canvas(QWidget* parent) : QWidget(parent) {}
    QSize sizeHint() const override { return { 240, 160 }; }
    void mousePressEvent(QMouseEvent* event) override { touch(event); }
    void mouseMoveEvent(QMouseEvent* event) override { touch(event); }
    // both numbers in one: the high half is y
    void touch(QMouseEvent* event) { const QPoint at = event->position().toPoint(); send(TAP, (Int(at.y()) << 32) | quint32(at.x())); }
    void paintEvent(QPaintEvent*) override {
        if (!node) return;
        QPainter p(this);
        p.setRenderHint(QPainter::Antialiasing);
        painter = &p;
        dispatch(PAINT, node, (Int(height()) << 32) | quint32(width()), nullptr, nullptr);
        painter = nullptr;
    }
};

struct Scroll : QScrollArea, Bound {
    explicit Scroll(QWidget* parent) : QScrollArea(parent) {
        setFrameShape(NoFrame);
        setHorizontalScrollBarPolicy(Qt::ScrollBarAlwaysOff);
        auto* inside = new QWidget;
        setWidget(inside);
        viewport()->setAutoFillBackground(false);
        inside->setAutoFillBackground(false);
    }
};

// It only has the items that are seen: the tree is made again
// for each place of the bar. A QScrollArea would need a widget as tall as the whole list, and Qt has a limit for that.
struct List : QWidget, Bound {
    QScrollBar bar{ Qt::Vertical, this };
    explicit List(QWidget* parent) : QWidget(parent) { connect(&bar, &QScrollBar::valueChanged, this, [this] { send(SCROLLED); }); }
    void resizeEvent(QResizeEvent*) override { bar.setGeometry(width() - 8, 0, 8, height()); }
    void tall(Int high) {
        bar.setPageStep(height()); bar.setSingleStep(24);
        bar.setRange(0, int(qBound(0L, high - height(), 2000000000L)));
        bar.setVisible(bar.maximum() > 0);
    }
    void wheelEvent(QWheelEvent* event) override {
        if (bar.maximum() == 0) { event->ignore(); return; }
        const int by = event->pixelDelta().isNull() ? event->angleDelta().y() : event->pixelDelta().y();
        bar.setValue(bar.value() - by);
    }
};

struct Divider : QWidget, Bound {
    explicit Divider(QWidget* parent) : QWidget(parent) {}
    QSize sizeHint() const override { return { 240, 1 }; }
    void paintEvent(QPaintEvent*) override { QPainter(this).fillRect(rect(), mix(theme.surface, theme.outline, .6)); }
};

struct Window : QWidget, Bound {
    Window() { setAttribute(Qt::WA_DeleteOnClose); }
    void paintEvent(QPaintEvent*) override { QPainter(this).fillRect(rect(), theme.surface); }
    void resizeEvent(QResizeEvent*) override { send(LAYOUT); }
    // The tree goes away soon, and what is inside of the window a little later: nobody talks to the tree after this
    void closeEvent(QCloseEvent*) override {
        for (QWidget* child : findChildren<QWidget*>()) if (auto* bound = bound_of(child)) bound->node = nullptr;
        void* was = node; node = nullptr;
        if (was) dispatch(CLOSE, was, 0, nullptr, nullptr);
    }
    void mousePressEvent(QMouseEvent*) override { if (auto* now = focusWidget()) now->clearFocus(); }
};

struct Focus : QObject {
    using QObject::QObject;
    bool eventFilter(QObject* one, QEvent* event) override {
        if (event->type() == QEvent::FocusIn || event->type() == QEvent::FocusOut) {
            const auto why = static_cast<QFocusEvent*>(event)->reason();
            if (auto* bound = bound_of(one)) bound->ring = event->type() == QEvent::FocusIn && (why == Qt::TabFocusReason || why == Qt::BacktabFocusReason);
        }
        return false;
    }
};

QWidget* widget(void* handle) { return static_cast<QWidget*>(handle); }
template <class T> T* as(void* handle) { return dynamic_cast<T*>(widget(handle)); }
const char* lend(const QString& text) { lent = text.toUtf8(); return lent.constData(); }
QString words(const char* text) { return text ? QString::fromUtf8(text) : QString(); }

QString shown(QWidget* one) {
    if (auto* label = dynamic_cast<QLabel*>(one)) return label->text();
    if (auto* button = dynamic_cast<Button*>(one); button && button->text().isEmpty()) return button->icon;
    if (auto* icon = dynamic_cast<Icon*>(one)) return icon->name;
    if (auto* number = dynamic_cast<QAbstractSpinBox*>(one)) return number->text();      // a Number and a DatePicker
    if (auto* button = dynamic_cast<QAbstractButton*>(one)) return button->text();
    if (auto* field = dynamic_cast<QLineEdit*>(one)) return field->text().isEmpty() ? field->placeholderText() : field->text();
    if (auto* area = dynamic_cast<QPlainTextEdit*>(one)) return area->toPlainText().isEmpty() ? area->placeholderText() : area->toPlainText();
    if (auto* list = dynamic_cast<QComboBox*>(one)) return list->currentText();
    return {};
}
// By what it shows, or by the hint of a field
QWidget* find(const char* wanted) {
    const QString text = words(wanted);
    for (QWidget* window : QApplication::topLevelWidgets()) {
        if (!bound_of(window) || !window->isVisible()) continue;
        for (QWidget* one : window->findChildren<QWidget*>()) {
            if (!one->isVisible() || !bound_of(one)) continue;
            if (shown(one) == text) return one;
            if (auto* field = dynamic_cast<QLineEdit*>(one); field && field->placeholderText() == text) return one;
            if (auto* area = dynamic_cast<QPlainTextEdit*>(one); area && area->placeholderText() == text) return one;
        }
    }
    return nullptr;
}
// Qt gives the focus of who goes away to the next one, that nobody asked for
void leave_focus(QWidget* one) { if (auto* now = one->window()->focusWidget(); now && (now == one || one->isAncestorOf(now))) now->clearFocus(); }
void take_focus(QWidget* one) {
    one->setFocus(Qt::OtherFocusReason);
    if (auto* field = dynamic_cast<QLineEdit*>(one)) field->selectAll();
}
void settle() { for (int i = 0; i < 8; i++) { QCoreApplication::sendPostedEvents(nullptr, QEvent::DeferredDelete); QCoreApplication::processEvents(QEventLoop::AllEvents, 5); } }
} // namespace

extern "C" {
void ui_end();

void* ui_context() { return context; }
void ui_set_context(void* mine) { context = mine; }

void ui_start(Dispatch to) {
    static int count = 1;
    static char name[] = "carla", *list[] = { name, nullptr };
    dispatch = to;
    QApplication::setStyle("Fusion");
    QCoreApplication::setAttribute(Qt::AA_ShareOpenGLContexts);     // for the web, that comes later
    new QApplication(count, list);
    qApp->installEventFilter(new Focus(qApp));
#ifdef _WIN32
    // Opened with two clicks, the console is only of this app: nobody wants it. In a terminal it stays
    unsigned long others[2];
    if (GetConsoleProcessList(others, 2) == 1) FreeConsole();
#else
    // A thread of Carla doesn't have what the libc needs, so it can't call Qt: it writes here
    wake = eventfd(0, EFD_NONBLOCK | EFD_CLOEXEC);
    auto* notifier = new QSocketNotifier(wake, QSocketNotifier::Read, qApp);
    QObject::connect(notifier, &QSocketNotifier::activated, qApp, [] { quint64 n; if (::read(wake, &n, 8) > 0) schedule(); });
#endif
}
void ui_end() { settle(); if (Web::end) { Web::end(); settle(); } }
#ifdef _WIN32
// From any thread: there they are the ones of the system
void ui_wake() { QMetaObject::invokeMethod(qApp, [] { schedule(); }, Qt::QueuedConnection); }
#endif
Int ui_wake_file() { return wake; }
void ui_run() { QApplication::exec(); ui_end(); }
void ui_quit() { QApplication::quit(); }
void ui_schedule() { schedule(); }
void* ui_call(void* (*build)(void*), void* self) { return build(self); }

Int ui_is_dark() { return QGuiApplication::styleHints()->colorScheme() == Qt::ColorScheme::Dark; }
void ui_theme(const Int* c) {
    theme = { argb(c[0]), argb(c[1]), argb(c[2]), argb(c[3]), argb(c[4]), argb(c[5]), argb(c[6]), argb(c[7]) };
    QPalette palette;
    palette.setColor(QPalette::Link, theme.primary); palette.setColor(QPalette::LinkVisited, theme.primary);
    palette.setColor(QPalette::Window, theme.surface); palette.setColor(QPalette::WindowText, theme.ink);
    palette.setColor(QPalette::Base, theme.raised); palette.setColor(QPalette::Text, theme.ink);
    palette.setColor(QPalette::Button, theme.raised); palette.setColor(QPalette::ButtonText, theme.ink);
    palette.setColor(QPalette::Highlight, theme.primary); palette.setColor(QPalette::HighlightedText, theme.on_primary);
    palette.setColor(QPalette::PlaceholderText, theme.faint);
    QApplication::setPalette(palette);
    qApp->setStyleSheet(QString(
        "QLineEdit, QPlainTextEdit { background: %1; color: %2; border: 1px solid %3; border-radius: 8px; padding: 7px 11px; }"
        "QLineEdit:focus, QPlainTextEdit:focus { border: 2px solid %4; padding: 6px 10px; }"
        "QSpinBox, QDateEdit { background: %1; color: %2; border: 1px solid %3; border-radius: 8px; padding: 6px 10px; selection-background-color: %4; }"
        "QSpinBox:focus, QDateEdit:focus { border: 2px solid %4; padding: 5px 9px; }"
        "QSpinBox::up-button, QSpinBox::down-button { width: 0; } QDateEdit::drop-down { border: 0; width: 26px; }"
        "QCalendarWidget QWidget { background: %1; color: %2; } QCalendarWidget QAbstractItemView { selection-background-color: %4; selection-color: %5; }"
        "QScrollBar:vertical { background: transparent; width: 8px; margin: 0; }"
        "QScrollBar::handle:vertical { background: %3; border-radius: 4px; min-height: 28px; }"
        "QScrollBar::add-line, QScrollBar::sub-line { height: 0; } QScrollBar::add-page, QScrollBar::sub-page { background: transparent; }"
        "QMenu { background: %1; color: %2; border: 1px solid %3; padding: 4px; } QMenu::item { padding: 7px 24px 7px 14px; border-radius: 4px; }"
        "QMenu::item:selected { background: %4; color: %5; } QMenu::separator { height: 1px; background: %3; margin: 4px 8px; }"
        "QToolTip { background: %2; color: %1; border: 0; padding: 5px 8px; }")
        .arg(theme.raised.name(), theme.ink.name(), theme.outline.name(), theme.primary.name(), theme.on_primary.name()));
    for (QWidget* one : QApplication::allWidgets()) one->update();
}

// ------------------------------------------------------------------------------- windows

void* ui_window(void* node, const char* title, Int w, Int h) {
    auto* window = keep(new Window);
    window->setWindowTitle(words(title));
    window->resize(int(w), int(h));
    window->node = node;
    return static_cast<QWidget*>(window);
}
void ui_show(void* window) { widget(window)->show(); }
void ui_close(void* window) { widget(window)->close(); }
void ui_title(void* window, const char* title) { widget(window)->setWindowTitle(words(title)); }
Int ui_width(void* one) { return widget(one)->width(); }
Int ui_height(void* one) { return widget(one)->height(); }
void ui_freeze(void* window, Int on) { widget(window)->setUpdatesEnabled(!on); }
void ui_shortcut(void* window, const char* keys, void* call, void* self) {
    auto* shortcut = new QShortcut(QKeySequence(words(keys)), widget(window));
    QObject::connect(shortcut, &QShortcut::activated, qApp, [=] { dispatch(CALL, self, 0, nullptr, call); });
}
void ui_timer(Int ms, Int again, void* call, void* self) {
    auto* timer = new QTimer(qApp);
    timer->setSingleShot(!again);
    QObject::connect(timer, &QTimer::timeout, timer, [=] { if (!again) timer->deleteLater(); dispatch(CALL, self, 0, nullptr, call); });
    timer->start(int(ms));
}

// ------------------------------------------------------------------------------- controls

void* ui_make(Int kind, void* parent) {
    QWidget* in = widget(parent);
    QWidget* made = nullptr;
    switch (kind) {
        case BOX: made = keep(new Box(in)); break;
        case TEXT: made = keep(new Label(in)); break;
        case BUTTON: made = keep(new Button(in)); break;
        case FIELD: made = keep(new Field(in)); break;
        case AREA: made = keep(new Area(in)); break;
        case CHECK: case SWITCH: case RADIO: made = keep(new Toggle(in, Kind(kind))); break;
        case SLIDER: made = keep(new Slider(in)); break;
        case DROPDOWN: made = keep(new Dropdown(in)); break;
        case PROGRESS: made = keep(new Progress(in)); break;
        case IMAGE: made = keep(new Picture(in)); break;
        case CANVAS: made = keep(new Canvas(in)); break;
        case SCROLL: made = keep(new Scroll(in)); break;
        case ICON: made = keep(new Icon(in)); break;
        case NUMBER: made = keep(new Number(in)); break;
        case DATE: made = keep(new Date(in)); break;
        case MARKDOWN: made = keep(new Label(in, true)); break;
        case SPINNER: made = keep(new Spinner(in)); break;
        case CHART: made = keep(new Chart(in)); break;
        case GRIP: made = keep(new Grip(in)); break;
        case WEB: made = keep(new Web(in)); break;
        case LIST: made = keep(new List(in)); break;
        case MENU: made = keep(new Menu(in)); break;
        default: made = keep(new Divider(in));
    }
    made->setFont(font_of(0, 0));
    return made;
}
// It may be the one whose event is running, so it goes away later
void ui_drop(void* one) {
    for (QWidget* child : widget(one)->findChildren<QWidget*>()) if (auto* bound = bound_of(child)) bound->node = nullptr;
    if (auto* bound = as<Bound>(one)) bound->node = nullptr;
    if (auto* box = as<Box>(one); box && box->shadow) box->shadow->hide();
    leave_focus(widget(one));
    widget(one)->hide();
    widget(one)->deleteLater();
}
void* ui_inside(void* one) { auto* scroll = as<Scroll>(one); return scroll ? scroll->widget() : one; }
void ui_bind(void* one, void* node) { if (auto* bound = as<Bound>(one)) bound->node = node; }
void ui_raise(void* one) { if (auto* box = as<Box>(one); box && box->shadow) box->shadow->raise(); widget(one)->raise(); }
void ui_place(void* one, Int x, Int y, Int w, Int h) {
    const QRect to = { int(x), int(y), int(w), int(h) };
    if (auto* box = as<Box>(one)) { box->place(to); box->follow(); } else widget(one)->setGeometry(to);
    if (widget(one)->isHidden()) widget(one)->show();
}
void ui_inside_size(void* one, Int w, Int h) {
    if (auto* list = as<List>(one)) { list->tall(h); return; }
    if (auto* scroll = as<Scroll>(one)) scroll->widget()->resize(int(w), int(h)); }

// 1 when something that changes its size is new
Int ui_text(void* one, const char* raw, Int size, Int weight, Int color, Int align, Int look, Int picks) {
    const QString text = words(raw);
    const QFont font = font_of(size, weight);
    bool changed = false;
    if (widget(one)->font() != font) { widget(one)->setFont(font); changed = true; }
    if (auto* label = as<Label>(one)) {
        if (label->text() != text) { label->setText(text); changed = true; }
        const QColor ink = color < 0 ? theme.ink : argb(color);
        if (label->palette().color(QPalette::WindowText) != ink) { QPalette palette = label->palette(); palette.setColor(QPalette::WindowText, ink); label->setPalette(palette); }
        label->setAlignment((align == 1 ? Qt::AlignHCenter : align == 2 ? Qt::AlignRight : Qt::AlignLeft) | Qt::AlignTop);
        label->setTextInteractionFlags(label->marks ? Qt::TextBrowserInteraction : picks ? Qt::TextSelectableByMouse : Qt::NoTextInteraction);
    } else if (auto* button = as<QAbstractButton>(one)) {
        // a & would be a shortcut
        if (button->text() != text) { button->setText(text); button->setShortcut({}); changed = true; }
        if (auto* mine = as<Button>(one); mine && mine->look != look) { mine->look = look; changed = true; }
        if (changed) button->update();
    }
    return changed;
}
Int ui_icon(void* one, const char* name, Int color) {
    const QString wanted = words(name);
    if (auto* icon = as<Icon>(one)) {
        const QColor ink = color < 0 ? QColor() : argb(color);
        if (icon->name != wanted || icon->color != ink) { icon->name = wanted; icon->color = ink; icon->update(); }
    }
    if (auto* button = as<Button>(one); button && button->icon != wanted) { button->icon = wanted; button->update(); return 1; }
    return 0;
}
void ui_chart(void* one, const Int* values, Int count, Int bars) {
    auto* chart = as<Chart>(one);
    QList<double> list;
    for (Int i = 0; i < count; i++) list << double(values[i]);
    if (chart && (chart->values != list || chart->bars != bool(bars))) { chart->values = list; chart->bars = bars; chart->update(); }
}
void ui_web(void* one, Int what, Int number, const char* text) { if (auto* web = as<Web>(one); web && Web::act) Web::act(web->view, what, number, text); }
void ui_web_name(const char* name) { Web::name = name; }
Int ui_has_web() { return Web::load(); }
const char* ui_data_folder(const char* name) {
    const QString path = QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/" + words(name);
    QDir().mkpath(path);
    return lend(path);
}
void ui_open_out(const char* url) { QDesktopServices::openUrl(QUrl::fromUserInput(words(url))); }
void ui_hide(void* one, Int on) { if (widget(one)->isVisibleTo(widget(one)->parentWidget()) == bool(on)) { if (on) leave_focus(widget(one)); widget(one)->setVisible(!on); } }
void ui_focus(void* one) { take_focus(widget(one)); }
Int ui_has_focus(const char* text) { QWidget* one = find(text); return one && one->window()->focusWidget() == one; }
Int ui_focus_on(const char* text) { QWidget* one = find(text); if (one) take_focus(one); return one != nullptr; }
void ui_box(void* one, Int fill, Int radius, Int border, Int line, Int shadow, Int taps, Int ms) {
    if (auto* picture = as<Picture>(one)) { picture->radius = int(radius); return; }
    auto* box = as<Box>(one);
    if (!box) return;
    const QColor back = fill < 0 ? QColor() : argb(fill), edge = border < 0 ? theme.outline : argb(border);
    box->ms = int(ms);
    const QColor goes = box->coloring && box->coloring->state() == QAbstractAnimation::Running ? box->coloring->endValue().value<QColor>() : box->fill;
    if (goes != back || box->radius != radius || box->border != edge || box->line != line) {
        if (goes != back) box->color(back);
        box->radius = int(radius); box->border = edge; box->line = int(line);
        box->update();
    }
    box->blocks = taps == 2;
    if (box->taps != (taps == 1)) box->set_taps(taps == 1);
    if (shadow > 0) {
        if (!box->shadow) { box->shadow = new Shadow(box->parentWidget()); box->shadow->stackUnder(box); }
        if (box->shadow->depth != shadow || box->shadow->radius != radius) { box->shadow->depth = int(shadow); box->shadow->radius = int(radius); box->shadow->update(); }
    } else delete box->shadow;
}
void ui_state(void* one, Int enabled, const char* tip) {
    if (widget(one)->isEnabledTo(widget(one)->parentWidget()) != bool(enabled)) widget(one)->setEnabled(enabled);
    const QString text = words(tip).toHtmlEscaped();
    if (widget(one)->toolTip() != text) widget(one)->setToolTip(text);
}
void ui_field(void* one, const char* text, const char* hint, Int secret) {
    quiet = true;
    const QString now = words(text), help = words(hint);
    if (auto* field = as<Field>(one)) {
        if (field->text() != now) field->setText(now);
        if (field->placeholderText() != help) field->setPlaceholderText(help);
        const auto mode = secret ? QLineEdit::Password : QLineEdit::Normal;
        if (field->echoMode() != mode) field->setEchoMode(mode);
    } else if (auto* date = as<Date>(one)) {
        const QDate day = QDate::fromString(now, Qt::ISODate);
        if (day.isValid() && date->date() != day) date->setDate(day);
    } else if (auto* area = as<Area>(one)) {
        if (area->toPlainText() != now) area->setPlainText(now);
        if (area->placeholderText() != help) area->setPlaceholderText(help);
    }
    quiet = false;
}
void ui_value(void* one, Int value, Int low, Int high) {
    quiet = true;
    if (auto* toggle = as<Toggle>(one)) toggle->setChecked(value);
    else if (auto* slider = as<Slider>(one)) { slider->setRange(int(low), int(high)); slider->setValue(int(value)); }
    else if (auto* number = as<Number>(one)) { number->setRange(int(low), int(high)); number->setValue(int(value)); }
    else if (auto* progress = as<Progress>(one)) progress->set(value);
    else if (auto* list = as<Dropdown>(one)) list->setCurrentIndex(int(value));
    quiet = false;
}
// Separated by a line break
Int ui_options(void* one, const char* text) {
    if (auto* menu = as<Menu>(one)) { menu->lines = words(text).split('\n'); return 0; }
    auto* list = as<Dropdown>(one);
    const QString all = words(text);
    if (!list || list->property("all").toString() == all) return 0;
    quiet = true;
    list->setProperty("all", all);
    list->clear();
    list->addItems(all.split('\n'));
    quiet = false;
    return 1;
}
Int ui_image(void* one, const char* path) {
    auto* picture = as<Picture>(one);
    if (!picture || picture->path == words(path)) return 0;
    picture->path = words(path);
    picture->image = QPixmap(picture->path);
    picture->update();
    return 1;
}
Int ui_scrolled(void* one) { auto* list = as<List>(one); return list ? list->bar.value() : 0; }
void ui_scroll_to(void* one, Int to) { if (auto* list = as<List>(one)) list->bar.setValue(int(to)); else if (auto* scroll = as<Scroll>(one)) scroll->verticalScrollBar()->setValue(int(to)); }
void* ui_call_item(void* (*build)(void*, Int), void* self, Int i) { return build(self, i); }

// A line over the bottom of the window that is in use, for some seconds
void ui_notice(const char* text) {
    QWidget* window = QApplication::activeWindow();
    if (!window || !bound_of(window)) for (QWidget* one : QApplication::topLevelWidgets()) if (bound_of(one) && one->isVisible()) window = one;
    if (!window) return;
    static QPointer<QLabel> last;
    delete last;
    auto* line = new QLabel(words(text), window);
    last = line;
    line->setTextFormat(Qt::PlainText);
    line->setObjectName("notice");
    line->setFont(font_of(0, 0));
    line->setStyleSheet(QString("background: %1; color: %2; border-radius: 8px; padding: 10px 16px;").arg(theme.ink.name(), theme.surface.name()));
    line->adjustSize();
    line->move((window->width() - line->width()) / 2, window->height() - line->height() - 24);
    line->show(); line->raise();
    QTimer::singleShot(3000, line, &QObject::deleteLater);
}
void ui_repaint(void* one) { widget(one)->update(); }

// The size that it wants, with at most `room` of width
void ui_measure(void* one, Int room, Int* w, Int* h) {
    if (auto* label = as<Label>(one)) {
        if (label->marks) {
            QTextDocument text;
            text.setDefaultFont(label->font()); text.setDocumentMargin(0); text.setMarkdown(label->text());
            text.setTextWidth(qMin(room, 1000000L));
            *w = qMin<Int>(qCeil(text.idealWidth()) + 1, room); *h = qCeil(text.size().height()) + 2;
            return;
        }
        const QFontMetrics fm(label->font());
        const QRect area = fm.boundingRect(QRect(0, 0, int(qMin(room, 1000000L)), 1000000), Qt::TextWordWrap | Qt::AlignLeft | Qt::TextExpandTabs, label->text().isEmpty() ? QString(" ") : label->text());
        *w = qMin<Int>(area.width() + 1, qMax(room, 1L)); *h = area.height();
        return;
    }
    if (auto* picture = as<Picture>(one)) {
        const QSize size = picture->sizeHint();
        *w = qMin<Int>(size.width(), room); *h = size.width() ? size.height() * *w / size.width() : 0;
        return;
    }
    widget(one)->ensurePolished();
    if (as<Scroll>(one) || as<List>(one)) { *w = qMin(room, 240L); *h = 160; return; }
    auto* toggle = as<Toggle>(one);
    const QSize size = toggle ? toggle->size_in(room) : widget(one)->sizeHint();
    *w = qMin<Int>(size.width(), room);
    *h = as<Area>(one) ? 120 : as<Dropdown>(one) ? qMax(40, size.height()) : as<Number>(one) || as<Date>(one) ? 38 : size.height();
}

// ------------------------------------------------------------------------------- a canvas

void ui_draw_box(Int x, Int y, Int w, Int h, Int radius, Int color) {
    if (!painter) return;
    painter->setPen(Qt::NoPen); painter->setBrush(argb(color)); painter->drawRoundedRect(QRectF(x, y, w, h), radius, radius);
}
void ui_draw_line(Int x, Int y, Int to_x, Int to_y, Int line, Int color) {
    if (!painter) return;
    painter->setPen(QPen(argb(color), line, Qt::SolidLine, Qt::RoundCap)); painter->drawLine(QPointF(x, y), QPointF(to_x, to_y));
}
void ui_draw_circle(Int x, Int y, Int radius, Int line, Int color) {
    if (!painter) return;
    painter->setPen(line ? QPen(argb(color), line) : QPen(Qt::NoPen)); painter->setBrush(line ? QBrush(Qt::NoBrush) : QBrush(argb(color)));
    painter->drawEllipse(QPointF(x, y), radius, radius);
}
void ui_draw_text(Int x, Int y, const char* text, Int size, Int color) {
    if (!painter) return;
    painter->setFont(font_of(size, 400)); painter->setPen(argb(color));
    painter->drawText(QPointF(x, y + QFontMetricsF(painter->font()).ascent()), words(text));
}

// ------------------------------------------------------------------------------- dialogs

void ui_message(const char* title, const char* text) {
    QMessageBox box(QMessageBox::NoIcon, words(title), words(text), QMessageBox::Ok, QApplication::activeWindow());
    box.setTextFormat(Qt::PlainText); box.exec();
}
Int ui_ask(const char* title, const char* text) {
    QMessageBox box(QMessageBox::NoIcon, words(title), words(text), QMessageBox::Yes | QMessageBox::No, QApplication::activeWindow());
    box.setTextFormat(Qt::PlainText); return box.exec() == QMessageBox::Yes;
}
const char* ui_open_file(const char* title, const char* filter) { return lend(QFileDialog::getOpenFileName(QApplication::activeWindow(), words(title), {}, words(filter))); }
const char* ui_save_file(const char* title, const char* filter) { return lend(QFileDialog::getSaveFileName(QApplication::activeWindow(), words(title), {}, words(filter))); }
const char* ui_clipboard() { return lend(QGuiApplication::clipboard()->text()); }
void ui_set_clipboard(const char* text) { QGuiApplication::clipboard()->setText(words(text)); }

// ------------------------------------------------------------------------------- for tests

void ui_settle() { settle(); }
Int ui_has(const char* text) {
    for (QWidget* window : QApplication::topLevelWidgets())
        for (QLabel* line : window->findChildren<QLabel*>("notice")) if (line->isVisible() && line->text() == words(text)) return 1;
    return find(text) != nullptr;
}
Int ui_tap(const char* text) {
    // an open menu is over everything
    if (auto* menu = qobject_cast<QMenu*>(QApplication::activePopupWidget())) {
        for (QAction* one : menu->actions()) if (one->text().replace("&&", "&") == words(text)) { one->trigger(); menu->close(); settle(); return 1; }
        return 0;
    }
    QWidget* one = find(text);
    if (!one) return 0;
    // on what is there for the mouse, that isn't always the one that was found
    QWidget* window = one->window();
    const QPoint at = one->mapTo(window, bound_of(one) && dynamic_cast<Toggle*>(one) ? QPoint(10, one->height() / 2) : one->rect().center());
    QWidget* target = window->childAt(at);
    if (!target) return 0;
    const QPointF local = target->mapFrom(window, at), global = window->mapToGlobal(at);
    QMouseEvent press(QEvent::MouseButtonPress, local, global, Qt::LeftButton, Qt::LeftButton, Qt::NoModifier);
    QApplication::sendEvent(target, &press);
    QMouseEvent release(QEvent::MouseButtonRelease, local, global, Qt::LeftButton, Qt::NoButton, Qt::NoModifier);
    QApplication::sendEvent(target, &release);
    settle();
    return 1;
}
// With the keys, over what is there. A \n is the Enter.
Int ui_type(const char* text, const char* keys) {
    QWidget* one = find(text);
    if (!one) return 0;
    one->setFocus();
    if (auto* field = dynamic_cast<QLineEdit*>(one)) field->selectAll();
    if (auto* area = dynamic_cast<QPlainTextEdit*>(one)) area->selectAll();
    if (auto* number = dynamic_cast<QAbstractSpinBox*>(one)) number->selectAll();
    QPointer<QWidget> still = one;
    for (const QChar key : words(keys)) {
        QKeyEvent press(QEvent::KeyPress, key == '\n' ? Qt::Key_Return : 0, Qt::NoModifier, key == '\n' ? QString("\r") : QString(key));
        QApplication::sendEvent(one, &press);
        settle();
        if (!still) return 0;               // a build took the field away while it was in use
    }
    return 1;
}
Int ui_where(const char* text, Int* out) {
    QWidget* one = find(text);
    if (!one) return 0;
    const QPoint at = one->mapTo(one->window(), QPoint(0, 0));
    out[0] = at.x(); out[1] = at.y(); out[2] = one->width(); out[3] = one->height();
    return 1;
}
Int ui_count() { Int n = 0; for (QWidget* one : QApplication::allWidgets()) if (bound_of(one)) n++; return n; }
Int ui_picture(void* window, const char* path) { settle(); return widget(window)->grab().save(words(path)); }
void ui_resize(void* window, Int w, Int h) { widget(window)->resize(int(w), int(h)); settle(); }

} // extern "C"
