# carla-ui

Apps for Linux, Windows, the web and Android in Carla, in the style of Flutter: you say how the window is for the values of now, and the library changes only what is different. On the desktop Qt 6 draws it; in the web, and in Android, it is HTML, CSS and JavaScript, with no Qt.

**[See it running: carla-lang.vercel.app](https://carla-lang.vercel.app)**, the site of Carla, is made with it · [To use it](#to-use-it) · [Examples](#examples) · [The site](#a-big-one-the-site-of-carla) · [Widgets](#the-widgets) · [The web](#in-the-web) · [Android](#in-android) · [Windows](#in-windows)

![All the widgets, light and dark](pictures/gallery.png)

![Charts, icons, Markdown and two sides](pictures/more.png)

![A bigger app: a table, a modal, notices and windows](pictures/studio.png)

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
        )::gap(12)::cross(.center))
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

It needs Qt 6 (`qt6-base` in Arch, `libqt6widgets6` and `libqt6network6` in Debian and Ubuntu).

1. In the folder of your project: `carla pkg --install devlucasfs@carla-ui`. It puts in `libs/` the header, the bridge of Qt and the one of the web, and keeps the rest in `local-packages/carla-ui`.
2. In `target.eva`, under `@target`: `libs: "shared:carla-ui"`.
3. Only for a `WebView` in the desktop: `qt6-webengine` (`libqt6webenginewidgets6` in Debian and Ubuntu). It is loaded when the first `WebView` appears, so the other apps don't carry it.

Without `pkg`: copy `include.h.crl` as `libs/carla-ui.h.crl`, and from `lib-binaries` the `.so` as `libs/libcarla-ui.so` and `carla-ui-web.js` as `libs/carla-ui.js`.

## Examples

`./lib/build.sh` builds the bridge, with a C++ compiler. Then, for any of them:

```sh
carla build -m example/calculator.crl && ./target/x86_64-linux/native-bin/bin
```

| Example | What it is |
| --- | --- |
| [`main.crl`](example/main.crl) | A list of tasks. It is the one of `carla build` without `-m` |
| [`counter.crl`](example/counter.crl) | The smallest one |
| [`calculator.crl`](example/calculator.crl) | A calculator, with the mouse or the keyboard |
| [`gallery.crl`](example/gallery.crl) | All the widgets |
| [`studio.crl`](example/studio.crl) | Modals, notices, a table and windows |
| [`fonts.crl`](example/fonts.crl) | The fonts and the icons of Google |
| [`chess/main.crl`](example/chess/main.crl) | Chess, for two or against the computer |
| [`browser/main.crl`](example/browser/main.crl) | A web browser: groups of tabs, a side bar, a text marker, a blocker of ads, and tabs that rest |

### A calculator

![The calculator](pictures/calculator.png)

It is one file of 246 lines. Each key is a `Button` with a `value`, so all of them call the same function; a `shortcut` for each one makes the keyboard work too. The keys share the window with `Expanded`, and follow its size.

### A big one: the site of Carla

![The start of the site, and the apps that run in it](pictures/site.png)

[carla-lang.vercel.app](https://carla-lang.vercel.app) has a repository of its own, [Carla-repos/site](https://github.com/Carla-repos/site): some 3 800 lines of Carla, with no framework of JavaScript and no page of HTML written by hand. It is the example to read for how a big app is put together:

- **Each part in its file**: the sections, the texts, what can be touched, and the events. `main.crl` starts with a map of them.
- **Code to play with**: a slider or a switch changes the code that is shown, and what it prints.
- **Apps inside of the page**: the chess, the calculator and the studio of [`example`](example), in windows that move and change their size.
- **[The docs of Carla](https://github.com/Carla-repos/site/tree/main/site/docs)**, with a search. Each page has its address, as `/docs/carla/types`, with `GoTo` and `OnGo`, and is made of widgets from its Markdown.
- **Six languages**, the docs too, and two of them from right to left (Darija and Hebrew), with [`Translations`](#in-other-languages). The choice is remembered, and `check.py` says what a change in the English left behind.
- **For a phone too**, and with its fonts inside.

```sh
git clone https://github.com/Carla-repos/site && cd site
./build.sh && ./site/serve.py 8090 public      # http://localhost:8090
```

## In Windows

```sh
carla build -t x86_64-windows
./local-packages/carla-ui/windows/pack.sh --name "My app"          # target/My app.zip; with a `WebView`, also --web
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
- **A second window** is a panel over the page: its bar moves it, its sides and corners change its size, and it can be maximized and minimized, with the mouse or the finger.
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
| To put in place | `Column` `Row` `Wrap` `Grid` `Stack` `Center` `Expanded` `Spacer` `Gap` `Scroll` `ScrollX` `Each` `If` |
| To group | `Box` `Card` `Divider` `Scaffold` `Expander` `Accordion` `Split` `SplitDown` `Toolbar` `StatusBar` |
| To show | `Text` `Textf` `Rich` `Markdown` `Image` `Icon` `Avatar` `Badge` `Kbd` `Link` `Stat` `ListTile` `Timeline` `Empty` `Canvas` |
| How much, and to wait | `Progress` `Ring` `Spinner` `Skeleton` `LineChart` `BarChart` `PieChart` `DonutChart` `Legend` |
| To touch | `Button` (`outlined` `flat` `tonal` `danger`, `icon`), `IconButton`, and in anything `on_tap` `on_double_tap` `on_hover` `menu` |
| With a value | `TextField` `TextArea` `SearchField` `Suggest` `Checkbox` `Switch` `Radio` `Slider` `Dropdown` `Number` `DatePicker` `TimePicker` `ColorPicker` `Chip` `Segmented` `Rating`, and `Labeled` around them |
| Over the rest | `Modal` `Confirm` `Prompt` `Drawer` `Sheet` `Popover` `Palette` `Busy` `Overlay` `Dialog` `Menu` |
| To tell something | `Notify` `Banner` `Notice` |
| To go around | `Tabs` `Pages` `NavRail` `NavBar` `Breadcrumb` `Stepper` `Pagination` `Carousel` `MenuBar` |
| The web | `WebView`, with a `Web` |
| Many items | `List` and `Table`, that only make the ones that are seen; `Branch` and `Leaf` for a tree |
| For all of them | `width` `height` `wide` `tall` `min_width` `max_width` `min_height` `max_height` `aspect` `pad` `flex` `place` `key` `tip` `disabled` `fill` `gradient` `glow` `radius` `border` `shadow` `animate` `enter` `snug` `picks` `sets` `hide` `focus` |
| Of a text | `font` `style` `size` `bold` `italic` `underline` `strike` `mono` `one_line` `side` `selectable` `color` `ink` `leading` |
| Windows | `RunApp` `OpenWindow` `ThisWindow` `TitleBar` `shortcut` `Message` `Ask` `PickFile` `PickSave` `Clipboard` `FocusOn` `OpenOut` `DataFolder` |
| Languages | `Translations` `Say` `RightToLeft` `IsRightToLeft`, and `left_to_right` in a widget |
| Places | `Here` `GoTo` `GoInstead` `GoBack` `OnGo` |
| Time and threads | `Every` `After` `Refresh` `BuildTime` |
| Colors | `Theme(.teal, .dark)`, and `.primary` `.surface` `.raised` `.ink` `.faint`, or `Primary()` as a number |

- **A value changes by itself.** `Checkbox("Done", &done)` writes in `done`; `TextField(&name, "Your name")` writes in a `Field`.
- **A function can get a number**: `Button("Remove", ::App.remove, self)::value(id)` calls `remove(self, id)`. That is how the buttons of a list are told apart.
- **Give a `key` to the items of a list** that can change their place.
- **A tap that only changes a value** needs no function: `Text("Close")::sets(&open, false)`, `::picks(&tab, 2)`.
- **`GoTo("/docs/types")`** goes to another place of the app, and `OnGo(::App.route, self)` hears it: ask `Here()`, and show another page. In the web it is the address of the page, so the buttons of the browser work, and somebody can send it. The server has to give the same `index.html` in all of them.
- **`words.link("types", "/docs/types", BLUE)`** and `words.code("int", RED)` put a link or a code inside of a `Rich` text.
- **`Reveal(7)`**, in an event, scrolls until the widget with `key(7)` is in the top.
- **`animate(300)`** makes the size and the color of a `Box` change little by little, and its place too when it has an `at(x, y)`.
- **`cross(.stretch)` takes all the room**; with `snug()`, only as much as the widest one inside.
- **`::` or `.`**: after a value it is `Text("a")::bold()`, and after a variable `list.add(...)`.
- **`WindowWidth()` and `WindowHeight()`**, inside of a `build`, are for a phone: `if ScreenSize() == .phone : Column(a, b) else Row(a, b)`.
- **What a pointer reaches has to live** for as long as the window. The texts are copied.
- **`carla-ui` is only for the main thread.** Another one changes the values and calls `Refresh()`.

## Names, and not numbers

What is one of a few things is an `enum`, and `.name` is enough:

```carla
Row(a, b)::align(.between)::cross(.center)
Text("Hello")::style(.title)::color(.faint)
Button("Remove", ::App.remove, self)::look(.danger)::icon(.trash)
Card(inside)::place(.bottom_right)::enter(.fade)
Theme(.teal, .dark)
```

| `enum` | Names |
| --- | --- |
| `Align` | `start` `center` `end` `between` `around` `evenly` `stretch` |
| `Anchor` | `center` `top` `bottom` `left` `right` `top_left` `top_right` `bottom_left` `bottom_right` |
| `Color` | of the theme: `primary` `on_primary` `surface` `raised` `ink` `faint` `outline` `danger` `success` `warning` `info` `clear`; and `red` `orange` `yellow` `green` `teal` `blue` `purple` `pink` `brown` `gray` `black` `white` |
| `Style` | `body` `caption` `label` `title` `headline` `display` `code` |
| `Look` | `filled` `outlined` `flat` `tonal` `danger` |
| `Tone` | `info` `success` `warning` `danger` |
| `Enter` | `none` `fade` `zoom` `up` `down` `left` `right` |
| `Fit` | `contain` `cover` `fill` |
| `Mode` | `light` `dark` `system` |
| `IconName` | the 85 icons of the library, and all the ones of Google: `search` `bell` `rocket_launch`... |
| `IconSet` | `lines` `outlined` `rounded` `sharp` |
| `FontName` | `inter` `roboto` `poppins` `lobster` `jetbrains_mono`... |

The names of before, as `CENTER`, `DARK` and `Icon("search")`, still work. In the two sides of an `if` the whole name is needed: `if on : Align.end else Align.start`. A function that wants the number of a color takes `Paint(.primary)`.

## Google Fonts and icons

![The icons and some fonts of Google](pictures/fonts.png)

```carla
AppFont(.inter);                                    -- all the texts
Icons(.rounded);                                    -- all the icons: .outlined, .rounded or .sharp

Text("Hello")::font(.lobster)                       -- only this one
Text("Hello")::font("Rubik Mono One")               -- any name of fonts.google.com
Icon(.rocket_launch)::color(.primary)
Icon(.favorite)::filled()
Button("Remove", ::App.remove, self)::icon(.delete_forever)
```

All the 4 000 [icons of Google](https://fonts.google.com/icons) are names of `IconName`, and `Icon("rocket_launch")` works too. A name that starts with a number has a `_` before it (`._10k`), and one that is a word of Carla has it after (`.repeat_`, `.switch_`). The 85 that the library already had keep their names, as `.trash` and `.bell`; with `Icons(.rounded)` they are the drawings of Google too. The few that mean something else there are `.error_`, `.forward_`...

**Where they come from.** The font of the system, then a folder `fonts` next to the program or where it was opened, then what was already downloaded (`~/.cache/carla-ui/fonts`), and only then the internet, one time. While a font doesn't come, or without internet, the text has the one of the system. In the web, the browser asks Google.

**With no internet**, and to tell nothing to Google about who uses your app, take them with it:

```sh
python3 local-packages/carla-ui/fonts/get.py Inter Lobster --icons rounded                     # to ./fonts
python3 local-packages/carla-ui/fonts/get.py --page target/wasm64-web/native-bin/index.html    # the web: inside of the page
```

`windows/pack.sh` and `android/build.sh` take the folder `fonts` by themselves. In Android, without it, the app needs `--internet`. `FontsFrom("")` never asks the internet, and `FontsFrom("https://...")` asks another site that gives the same as `fonts.googleapis.com`. The icons are under the Apache License 2.0; each font has its own license, that almost always is the OFL.

## In other languages

The texts stay in the code, and a file says what they are in another language: a line that starts with `= ` is the line before it.

```
Save
= Salvar
% files
= % arquivos
```

```carla
Translations(@embed("./pt.txt"));       -- "" goes back to the ones of the code

Button(Say("Save"), ::App.save, self)
Textf(Say("% files"), count)
```

It can change at any time, and the windows are made again. A text that isn't in the file stays as it is. `Close`, `Cancel`, and the two texts of the `Palette` are of the library, and can be in the file too.

For Arabic, Hebrew and the others that are read from right to left, `RightToLeft(true)` turns the whole app: rows, tables, drawers and texts start in the right, and `.start` is that side. What has to stay as it is, as a code or the keys of a calculator, takes a `left_to_right()`. An arrow is of the app: `if IsRightToLeft() : IconName.arrow_back else IconName.arrow_forward`.

## Over the rest of the window

They go in any place of the `build`, and take no room there. Each one is there while its `bool` is true:

```carla
Column(
    Text("New task")::sets(&adding, true),

    Modal(&adding, "New task", TextField(&name, "What is it?")::focus(), Button("Add", ::App.add, self)),
    Confirm(&removing, .danger, "Remove it?", "It can't come back.", "Remove", ::App.remove, self),
    Drawer(&menu, .left, items),
    Popover(Text("Filter")::sets(&filter, true), &filter, .bottom_left, options),
)
```

A tap out of it and the Esc close the last one that opened, and in Android the key to go back too. The Tab stays inside of it, and then the keys go back to who had them. `enter(...)` makes anything appear, and go away, little by little.

A notice is of an event, and not of the `build`:

```carla
Notify(.success, "Saved");
Notify(.danger, "The task was removed", "", "Undo", ::App.undo, self);
NotifyAt(.top_right); NotifyFor(8000);
```

## A table

```carla
Table(&table, orders, ::App.cell, self, Col("Client", 2), Col("Price", 1, .end))::on_change(::App.sort, self)
```

`table` is a `TableState.init()` that lives with the window, and `cell` is a `Widget* cell = fn(self, int row, int column)`. A tap on a title changes `table.column()` and `table.is_down()`, and calls `sort(self, column)`: the app puts its rows in order. `table.chosen()` is the row that was touched.

## Windows

```carla
let window := OpenWindow("Editor", 800, 600, ::App.edit, self);
window.min_size(400, 300); window.state(.maximized); window.on_close(::App.leaving, self);
```

- **`OpenWindow(..., .dialog)`** stops the others while it is open; `.tool` stays over them; `.frameless` has only what you draw, in a `.clear` the rest is seen through (round corners, a shape of your own), and `TitleBar("Name")` is its bar. `moves_window()` makes anything be one.
- **`on_close`** is called when the person wants to close it, and then only `window.close()` does it. That is where a "Save it?" goes.
- **`WindowsLike(.macos)`** gives the windows of a page in the web the look of the ones of macOS.
- **Also** `to_front` `max_size` `move` `center` `on_top` `toggle_full` `resize` `title` `shortcut`.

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

A menu is `Tap("Menu")` and then `Tap("Copy")`. There are also `DoubleTap`, `RightTap`, `Hover`, and `Press("Esc")`, that is a key or a `shortcut`. `Type("Your name", "Ana\n")` uses the keyboard. With `QT_QPA_PLATFORM=offscreen` there is no need for a screen. The ones of the library are `./tests/run.sh`, and the same ones also run in Chromium. `tests/web.mjs` opens a page without a screen, with a real mouse and real keys.

## What it doesn't have

- **In Wayland**, `move`, `center` and `on_top` depend on the system, that may not do them.
- **A `WebView` in the tests without a GPU** needs `QTWEBENGINE_CHROMIUM_FLAGS=--disable-gpu`, and the page is white in `save_picture`.
- **macOS, and ARM64 in the desktop.** The bridge of Qt is for Linux and Windows on x86_64: there, use the web.
- **A native Android**, with the widgets of the system: it is a page.

## How it is made

`include.h.crl` has the tree, what is different between two trees, the layout, and the colors. `lib/ui.cpp` is the bridge: the windows of Qt, the controls, the painting and the size of a text. `windows/build.sh` makes the one of Windows from the same file. `lib/web.cpp` is the one of the web pages in Linux, `lib/web_windows.cpp` in Windows, and `lib/web.hpp` and `lib/ads.hpp` are for both. `lib/web/ui.js` and `ui.css` have the same functions as `ui.cpp`, with elements of HTML.
