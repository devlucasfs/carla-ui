# carla-ui

Apps for Linux, Windows, the web and Android in Carla, in the style of Flutter: you say how the window is for the values of now, and the library changes only what is different. On the desktop Qt 6 draws it; in the web, and in Android, it is HTML, CSS and JavaScript, with no Qt.

![All the widgets, light and dark](pictures/gallery.png)

![Charts, icons, Markdown and two sides](pictures/more.png)

```carla
..@import("./../libs/carla-ui.h.crl");

using Counter = |int `id:"count"`|;

extend Counter {
    void add = fn(self) { @destruct(self); count += 1; }

    Widget* build = fn(self) {
        @destruct(self);
        Center(Column(
            Text("You pushed the button this many times:"),
            Textf("%", count)::size(48)::bold(),
            Button("Add", ::Counter.add, self),
        )::gap(12)::cross(CENTER))
    }
}

@_start
int main = fn() {
    let counter := Counter { 0 };
    RunApp("Counter", 400, 300, ::Counter.build, &counter);
    0
}
```

There is no `setState`. After each event, `build` runs again.

`@destruct(self)` gives a name to each member, from its `id` note. They are the members themselves and not copies, so `count += 1` changes the app and `Checkbox("Dark", &dark)` writes in it. It needs a `carla` from after 26.8; without it, everything also works with `self->0.*`.

## To use it

It needs Qt 6 (`qt6-base` in Arch, `libqt6widgets6` in Debian and Ubuntu).

1. In the folder of your project: `carla pkg --install devlucasfs@carla-ui`. It puts in `libs/` the header, the bridge of Qt and the one of the web, and keeps the rest in `local-packages/carla-ui`.
2. In `target.eva`, under `@target`: `libs: "shared:carla-ui"`.
3. Only for a `WebView` in the desktop: `qt6-webengine` (`libqt6webenginewidgets6` in Debian and Ubuntu). It is loaded when the first `WebView` appears, so the other apps don't carry it.

Without `pkg`: copy `include.h.crl` as `libs/carla-ui.h.crl`, and from `lib-binaries` the `.so` as `libs/libcarla-ui.so` and `carla-ui-web.js` as `libs/carla-ui.js`.

To see the examples: `./lib/build.sh`, that builds the bridge with a C++ compiler, and then

```sh
carla build && ./target/x86_64-linux/native-bin/bin                          # a list of tasks
carla build -m example/gallery.crl && ./target/x86_64-linux/native-bin/bin   # all the widgets
carla build -m example/chess/main.crl && ./target/x86_64-linux/native-bin/bin   # chess, for two or against the computer
carla build -m example/browser/main.crl && ./target/x86_64-linux/native-bin/bin   # a web browser
```

## In Windows

```sh
carla build -t x86_64-windows
./local-packages/carla-ui/windows/pack.sh --name "My app"          # target/My app.zip
```

The `.zip` has the program and the Qt that it needs: who gets it opens the `.exe`, with nothing to install. Both commands also run in Linux, that needs MinGW-w64 to link (`mingw-w64-gcc` in Arch, `gcc-mingw-w64-x86-64` in Debian and Ubuntu). There is no `WebView` there: Qt WebEngine isn't made for MinGW.

## In the web

```sh
carla build -t wasm64-web                # libs/carla-ui.js has the widgets
xdg-open target/wasm64-web/native-bin/index.html
```

The same code, with no change. Your program becomes WebAssembly, made by the `wasm64-web` of Morgana (no LLVM, no Emscripten), and each widget is an element of the page. `index.html` has all of it in one file: open it, or put it in any server. `program.wasm` and `carla.js` are the parts of it, for a page of your own (`web/index.html`, with the line `<!-- carla -->`).

It needs a browser with memory64: Chrome and Edge 133, Firefox 134. Safari doesn't have it yet.

What isn't the same there:

- **There are no threads.** Something long stops the page: do it in parts, with `After`. `constexpr(runa: arch == "wasm64")` is the code only for the web.
- **The files** of `files` are in the `localStorage` of the page, with some 5 MB. `PickFile` and `PickSave` give "".
- **A second window** is a panel over the page.
- **A `WebView`** is an `iframe`: many sites don't open in one, and what they have inside isn't known.
- **`Clipboard`** only gives what the app itself copied.

## In Android

```sh
carla build -t wasm64-web
./local-packages/carla-ui/android/build.sh --name "My app" --id com.me.app        # target/My_app.apk
adb install target/My_app.apk                                            # or send the file to the phone
```

It is the app of the web in the WebView of the system, with a page of Java around it: the bars get the color of the app, the key to go back closes what is open, and a link opens outside. It needs Java, but not the SDK of Android. `--help` has the rest: icon, version, permission for the internet, and your own key, that a store asks for. The phone needs Android 7, and its WebView (or Chrome) from 133 on.

## The widgets

| For | Use |
| --- | --- |
| To put in place | `Column` `Row` `Wrap` `Grid` `Stack` `Center` `Expanded` `Spacer` `Gap` `Scroll` |
| To group | `Box` `Card` `Divider` `Scaffold` `Expander` `Split` |
| To show | `Text` `Textf` `Markdown` `Image` `Icon` `Avatar` `Badge` `Progress` `Spinner` `LineChart` `BarChart` `Canvas` |
| To touch | `Button` (`outlined` `flat` `tonal` `danger`, `icon`), `IconButton`, `on_tap` in anything |
| With a value | `TextField` `TextArea` `Checkbox` `Switch` `Radio` `Slider` `Dropdown` `Number` `DatePicker` `Chip` |
| Over the rest | `Dialog` `Menu` `Notice` |
| Many pages | `Tabs` `Pages` |
| The web | `WebView`, with a `Web` |
| Many items | `List`, that only makes the ones that are seen |
| For all of them | `width` `height` `wide` `tall` `pad` `flex` `key` `tip` `disabled` `fill` `radius` `border` `shadow` `animate` `snug` `picks` `sets` `hide` `focus` |
| Windows | `RunApp` `OpenWindow` `shortcut` `Message` `Ask` `PickFile` `PickSave` `Clipboard` `FocusOn` `OpenOut` `DataFolder` |
| Time and threads | `Every` `After` `Refresh` |
| Colors | `Theme(TEAL, DARK)`, and `Primary()` `Surface()` `Raised()` `Ink()` `Faint()` |

- **A value changes by itself.** `Checkbox("Done", &done)` writes in `done`; `TextField(&name, "Your name")` writes in a `Field`.
- **A function can get a number**: `Button("Remove", ::App.remove, self)::value(id)` calls `remove(self, id)`. That is how the buttons of a list are told apart.
- **Give a `key` to the items of a list** that can change their place.
- **A tap that only changes a value** needs no function: `Text("Close")::sets(&open, false)`, `::picks(&tab, 2)`.
- **`animate(300)`** makes the place, the size and the color of a `Box` change little by little.
- **`cross(STRETCH)` takes all the room**; with `snug()`, only as much as the widest one inside.
- **`::` or `.`**: after a value it is `Text("a")::bold()`, and after a variable `list.add(...)`.
- **`WindowWidth()` and `WindowHeight()`**, inside of a `build`, are for a phone: `if WindowWidth() > 640 : Row(a, b) else Column(a, b)`.
- **What a pointer reaches has to live** for as long as the window. The texts are copied.
- **`carla-ui` is only for the main thread.** Another one changes the values and calls `Refresh()`.

## The web

```carla
let web := Web.init();              -- it lives for as long as the window
web.go("https://example.com");

WebView(&web)                       -- in the `build`
```

`web` always has what the page has now: `url()` `title()` `progress()` `is_loading()` `can_back()` `can_forward()` `zoom()` `found()` `link()`. And it does `go` `html` `back` `forward` `reload` `stop` `find` `set_zoom` `run`, that is a line of JavaScript.

- **Nothing is kept** without a `KeepWeb("my-app")` before the first one: no cookies, no cache in the disk.
- **The camera, the microphone, the place and the notifications** are always asked to who is using it. A wrong certificate is refused, and a page can't open a window without a click.
- **`on_open(::App.open, self)`** gets the links to another window. Without it, they open in the same one.
- **`hide(true)`** keeps a page alive without showing it, as the tabs of the browser do. A page that leaves the tree ends.

![The browser of the example](pictures/browser.png)

## Tests of your app

```carla
let window := OpenWindow("Counter", 400, 300, ::Counter.build, &counter);
_ = Tap("Add");
if !Shows("1") { io.println("it didn't add"); }
_ = window.save_picture("counter.png");
```

A menu is `Tap("Menu")` and then `Tap("Copy")`. `Type("Your name", "Ana\n")` uses the keyboard. With `QT_QPA_PLATFORM=offscreen` there is no need for a screen. The ones of the library are `./tests/run.sh`, and the same ones also run in Chromium. `tests/web.mjs` opens a page without a screen, with a real mouse and real keys.

## What it doesn't have

- **Animations** of what appears and goes away: only the ones of a `Box` that stays.
- **A `WebView` in the tests without a GPU** needs `QTWEBENGINE_CHROMIUM_FLAGS=--disable-gpu`, and the page is white in `save_picture`.
- **macOS, and ARM64 in the desktop.** The bridge of Qt is for Linux and Windows on x86_64: there, use the web.
- **A `WebView` in Windows.**
- **A native Android**, with the widgets of the system: it is a page.

## How it is made

`include.h.crl` has the tree, what is different between two trees, the layout, and the colors. `lib/ui.cpp` is the bridge: the windows of Qt, the controls, the painting and the size of a text. `windows/build.sh` makes the one of Windows from the same file. `lib/web.cpp` is the one of the web pages. `lib/web/ui.js` and `ui.css` have the same functions as `ui.cpp`, with elements of HTML.
