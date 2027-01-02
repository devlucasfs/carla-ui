// The bridge between Carla and a page: what lib/ui.cpp is for Qt, with the same functions. Each widget is an element of
// HTML, and ui.css has how they look. The tree, what changed in it and where each one goes are in ../../include.h.crl.
(() => {
"use strict";
const K = { BOX: 10, TEXT: 11, BUTTON: 12, FIELD: 13, AREA: 14, CHECK: 15, SWITCH: 16, RADIO: 17, SLIDER: 18, DROPDOWN: 19, PROGRESS: 20, IMAGE: 21, CANVAS: 22,
    SCROLL: 23, DIVIDER: 24, LIST: 25, MENU: 26, ICON: 27, NUMBER: 28, DATE: 29, MARKDOWN: 30, SPINNER: 31, CHART: 32, GRIP: 33, WEB: 34, RING: 35, SKELETON: 36, TIME: 37 };
const EV = { BUILD: 0, LAYOUT: 1, TAP: 2, CHANGE: 3, SUBMIT: 4, CALL: 5, PAINT: 6, CLOSE: 7, SCROLLED: 8, ESCAPE: 9, PICKED: 10, DOUBLE: 11, HOVER: 12, CLOSING: 13 };
const ENTER = ["", "fade", "zoom", "up", "down", "left", "right"];
const LOOKS = ["filled", "outlined", "flat", "tonal", "danger"];
const LONGEST = 16000000;               // no browser goes much further than this with the height of an element

let dispatcher = 0, context = 0, pending = false, quiet = false, pen = null;
let theme = {};
const text = at => carla.text(BigInt(at));
const css = color => { const c = color >>> 0; return `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${(c >>> 24) / 255})`; };
const color_of = value => css(Number(BigInt.asUintN(32, BigInt(value))));
const hex_of = value => { const c = value >>> 0; return "#" + ((c << 8 | c >>> 24) >>> 0).toString(16).padStart(8, "0"); };       // the same, and faster

// ---------------------------------------------------------------- events

const dispatch = (event, node, number = 0, words = null, extra = 0) => carla.guarded(() =>
    carla.call(dispatcher, event, node, number, words === null ? 0 : carla.lend(words), extra));
const build = () => { pending = false; dispatch(EV.BUILD, 0); };
function schedule() {
    if (pending) return;
    pending = true;
    const go = () => { if (pending) build(); };
    if (document.hidden) setTimeout(go); else requestAnimationFrame(go);
}
// As in ui.cpp: the last event may have moved what the tree points to, so the tree is made again before this one uses it.
// Not with a text: a build now would put the old text back
function send(one, event, number = 0, words = null) {
    if (!one.node || quiet) return;
    if (pending && words === null && event !== EV.LAYOUT) build();
    if (one.node) dispatch(event, one.node, number, words);
}

// ---------------------------------------------------------------- the widgets

const all = new Map();                  // number -> what this file knows of a widget
let next = 1;
const known = id => all.get(id);
const windows = [];

function element(tag, name, inside = []) { const e = document.createElement(tag); if (name) e.className = name; e.append(...inside); return e; }
function register(one) { one.id = next++; all.set(one.id, one); one.el.ui = one; return one; }

const ICONS = {"back": "M 19 12 L 5 12 M 11 6 L 5 12 L 11 18", "forward": "M 5 12 L 19 12 M 13 6 L 19 12 L 13 18", "up": "M 12 19 L 12 5 M 6 11 L 12 5 L 18 11", "down": "M 12 5 L 12 19 M 6 13 L 12 19 L 18 13", "left": "M 15 5 L 8 12 L 15 19", "right": "M 9 5 L 16 12 L 9 19", "open": "M 5 9 L 12 16 L 19 9", "shut": "M 5 15 L 12 8 L 19 15", "reload": "A 12 12 7.5 40 285 M 18.5 3 L 18.2 7.6 L 13.6 7.3", "close": "M 6 6 L 18 18 M 18 6 L 6 18", "add": "M 12 5 L 12 19 M 5 12 L 19 12", "remove": "M 5 12 L 19 12", "check": "M 5 13 L 10 18 L 19 7", "home": "M 3.5 11 L 12 4 L 20.5 11 M 6 9.5 L 6 20 L 18 20 L 18 9.5", "search": "O 10.5 10.5 6 M 15 15 L 20 20", "star": "M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5", "star_full": "F M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5", "menu": "M 4 7 L 20 7 M 4 12 L 20 12 M 4 17 L 20 17", "more": "F O 12 5 1.6 O 12 12 1.6 O 12 19 1.6", "lock": "M 6 11 L 18 11 L 18 20 L 6 20 L 6 11 M 8.5 11 L 8.5 8 A 12 8 3.5 180 -180 L 15.5 11", "warning": "M 12 4 L 21 20 L 3 20 L 12 4 M 12 10 L 12 14.5 M 12 17 L 12 17.2", "info": "O 12 12 8.5 M 12 11 L 12 16 M 12 8 L 12 8.2", "download": "M 12 4 L 12 15 M 7 10.5 L 12 15.5 L 17 10.5 M 5 20 L 19 20", "upload": "M 12 16 L 12 4.5 M 7 9 L 12 4 L 17 9 M 5 20 L 19 20", "trash": "M 4 7 L 20 7 M 9 7 L 9 4 L 15 4 L 15 7 M 6 7 L 7 20 L 17 20 L 18 7 M 10 11 L 10 16 M 14 11 L 14 16", "edit": "M 4 20 L 5 15.5 L 16 4.5 L 19.5 8 L 8.5 19 L 4 20", "clock": "O 12 12 8.5 M 12 7 L 12 12 L 15.5 14", "person": "O 12 8 4 M 4.5 20.5 A 12 20.5 7.5 180 -180", "folder": "M 3 6 L 9.5 6 L 11.5 8.5 L 21 8.5 L 21 19 L 3 19 L 3 6", "file": "M 6 3 L 14 3 L 18.5 7.5 L 18.5 21 L 6 21 L 6 3 M 14 3 L 14 7.5 L 18.5 7.5", "copy": "M 9 8 L 20 8 L 20 20 L 9 20 L 9 8 M 15 8 L 15 4 L 4 4 L 4 16 L 9 16", "play": "F M 7 4.5 L 19 12 L 7 19.5 L 7 4.5", "pause": "F M 6.5 5 L 10 5 L 10 19 L 6.5 19 L 6.5 5 M 14 5 L 17.5 5 L 17.5 19 L 14 19 L 14 5", "sun": "O 12 12 4 M 12 2.5 L 12 5 M 12 19 L 12 21.5 M 2.5 12 L 5 12 M 19 12 L 21.5 12 M 5.3 5.3 L 7 7 M 17 17 L 18.7 18.7 M 18.7 5.3 L 17 7 M 7 17 L 5.3 18.7", "settings": "M 4 7 L 12 7 M 18 7 L 20 7 O 15 7 2.5 M 4 17 L 6 17 M 12 17 L 20 17 O 9 17 2.5", "globe": "O 12 12 8.5 M 3.5 12 L 20.5 12 M 12 3.5 L 8.5 8 L 8.5 16 L 12 20.5 L 15.5 16 L 15.5 8 L 12 3.5", "bell": "M 6 17 L 18 17 L 16.5 14.5 L 16.5 10 A 12 10 4.5 0 180 L 7.5 14.5 L 6 17 M 10.5 20 L 13.5 20 M 12 5.5 L 12 4", "mail": "M 3 6 L 21 6 L 21 18 L 3 18 L 3 6 M 3 7 L 12 13.5 L 21 7", "heart": "M 12 20 L 4.6 12.6 A 8 9 4.6 225 -208 L 12 7.6 A 16 9 4.6 163 -208 L 12 20", "calendar": "M 4 6 L 20 6 L 20 20 L 4 20 L 4 6 M 4 10.5 L 20 10.5 M 8 3.5 L 8 7.5 M 16 3.5 L 16 7.5", "filter": "M 4 5 L 20 5 L 14 12.5 L 14 19 L 10 17 L 10 12.5 L 4 5", "sort": "M 8 5 L 8 19 M 4.5 15.5 L 8 19 L 11.5 15.5 M 16 19 L 16 5 M 12.5 8.5 L 16 5 L 19.5 8.5", "link": "M 10 7 L 7.5 7 A 7.5 12 5 90 180 L 10 17 M 14 7 L 16.5 7 A 16.5 12 5 90 -180 L 14 17 M 8.5 12 L 15.5 12", "image": "M 3.5 5 L 20.5 5 L 20.5 19 L 3.5 19 L 3.5 5 M 3.5 16 L 9 10.5 L 14.5 16 L 17 13.5 L 20.5 17 O 15.5 9 1.4", "eye": "M 2.5 12 L 6.5 7.8 L 12 6 L 17.5 7.8 L 21.5 12 L 17.5 16.2 L 12 18 L 6.5 16.2 L 2.5 12 O 12 12 3", "eye_off": "M 2.5 12 L 6.5 7.8 L 12 6 L 17.5 7.8 L 21.5 12 L 17.5 16.2 L 12 18 L 6.5 16.2 L 2.5 12 O 12 12 3 M 5 20 L 19 4", "send": "M 4 12 L 20.5 4 L 14 20 L 11.5 12.8 L 4 12 M 11.5 12.8 L 20.5 4", "save": "M 4 4 L 16.5 4 L 20 7.5 L 20 20 L 4 20 L 4 4 M 8 4 L 8 9 L 15 9 L 15 4 M 7.5 20 L 7.5 14 L 16.5 14 L 16.5 20", "undo": "M 8 5 L 4 9 L 8 13 M 4 9 L 15 9 A 15 14 5 90 -180 L 9 19", "redo": "M 16 5 L 20 9 L 16 13 M 20 9 L 9 9 A 9 14 5 90 180 L 15 19", "maximize": "M 5 5 L 19 5 L 19 19 L 5 19 L 5 5", "minimize": "M 5 18 L 19 18", "restore": "M 5 9 L 15 9 L 15 19 L 5 19 L 5 9 M 9 9 L 9 5 L 19 5 L 19 15 L 15 15", "moon": "M 19.5 14.5 A 12 12 7.9 -18 -245 A 16.5 7.5 7.6 163 113", "list": "M 9 6 L 20 6 M 9 12 L 20 12 M 9 18 L 20 18 M 4.5 6 L 4.6 6 M 4.5 12 L 4.6 12 M 4.5 18 L 4.6 18", "grid": "M 4 4 L 10.5 4 L 10.5 10.5 L 4 10.5 L 4 4 M 13.5 4 L 20 4 L 20 10.5 L 13.5 10.5 L 13.5 4 M 4 13.5 L 10.5 13.5 L 10.5 20 L 4 20 L 4 13.5 M 13.5 13.5 L 20 13.5 L 20 20 L 13.5 20 L 13.5 13.5", "chart": "M 4 4 L 4 20 L 20.5 20 M 8.5 16 L 8.5 12 M 12.5 16 L 12.5 7 M 16.5 16 L 16.5 10", "cloud": "M 7 18.5 A 7 14.5 4 270 -170 A 12 10 5 170 -160 A 17 14.5 4 80 -170 L 7 18.5", "error": "O 12 12 8.5 M 9 9 L 15 15 M 15 9 L 9 15", "success": "O 12 12 8.5 M 8 12.5 L 11 15.3 L 16.2 9.3", "pin": "M 12 21 L 6.5 13.5 A 12 10 6.6 212 -244 L 12 21 O 12 10 2.3", "tag": "M 4 4 L 12 4 L 20.5 12.5 L 12.5 20.5 L 4 12 L 4 4 O 8.2 8.2 1.3", "bookmark": "M 6.5 4 L 17.5 4 L 17.5 20.5 L 12 16 L 6.5 20.5 L 6.5 4", "flag": "M 5 21 L 5 4 L 18.5 4 L 15.5 8.5 L 18.5 13 L 5 13", "phone": "M 7.5 3 L 16.5 3 L 16.5 21 L 7.5 21 L 7.5 3 M 11 18 L 13 18", "camera": "M 3 8 L 7.5 8 L 9.5 5 L 14.5 5 L 16.5 8 L 21 8 L 21 19 L 3 19 L 3 8 O 12 13 3.4", "key": "O 8 15.5 4 M 11 12.5 L 19.5 4 M 16 7.5 L 19 10.5", "unlock": "M 6 11 L 18 11 L 18 20 L 6 20 L 6 11 M 8.5 11 L 8.5 7 A 12 7 3.5 180 -150", "cart": "M 2.5 4 L 5.5 4 L 8 15.5 L 18.5 15.5 L 20.5 7.5 L 6.3 7.5 O 9.5 19 1.4 O 17 19 1.4", "gift": "M 4 9 L 20 9 L 20 12.5 L 4 12.5 L 4 9 M 5.5 12.5 L 5.5 20.5 L 18.5 20.5 L 18.5 12.5 M 12 9 L 12 20.5 M 12 9 L 8 4.5 M 12 9 L 16 4.5", "users": "O 9 8.5 3.5 M 2.5 19.5 A 9 19.5 6.5 180 -180 M 15.5 5.2 A 15.5 8.5 3.3 90 -180 M 18 13.6 A 15 19.5 6.5 62 -62", "logout": "M 13 4 L 5 4 L 5 20 L 13 20 M 10 12 L 20.5 12 M 16.5 8 L 20.5 12 L 16.5 16", "login": "M 11 4 L 19 4 L 19 20 L 11 20 M 3.5 12 L 14 12 M 10 8 L 14 12 L 10 16", "code": "M 8.5 6.5 L 3 12 L 8.5 17.5 M 15.5 6.5 L 21 12 L 15.5 17.5", "terminal": "M 3 4.5 L 21 4.5 L 21 19.5 L 3 19.5 L 3 4.5 M 7 9 L 10 12 L 7 15 M 12 15.5 L 16.5 15.5", "drag": "F O 9 6 1.4 O 15 6 1.4 O 9 12 1.4 O 15 12 1.4 O 9 18 1.4 O 15 18 1.4", "chat": "M 4 5 L 20 5 L 20 16.5 L 11 16.5 L 7 20.5 L 7 16.5 L 4 16.5 L 4 5", "map": "M 3.5 6.5 L 9 4 L 15 6.5 L 20.5 4 L 20.5 17.5 L 15 20 L 9 17.5 L 3.5 20 L 3.5 6.5 M 9 4 L 9 17.5 M 15 6.5 L 15 20", "bolt": "M 13.5 3 L 5.5 13.5 L 11.5 13.5 L 10.5 21 L 18.5 10.5 L 12.5 10.5 L 13.5 3", "stop": "F M 6 6 L 18 6 L 18 18 L 6 18 L 6 6", "next": "F M 5.5 5 L 15 12 L 5.5 19 L 5.5 5 M 17 5 L 18.5 5 L 18.5 19 L 17 19 L 17 5", "previous": "F M 18.5 5 L 9 12 L 18.5 19 L 18.5 5 M 7 5 L 5.5 5 L 5.5 19 L 7 19 L 7 5", "volume": "M 4 9.5 L 8 9.5 L 13 5 L 13 19 L 8 14.5 L 4 14.5 L 4 9.5 M 16 9 A 13.5 12 4 48 -96 M 18.6 6.6 A 13.5 12 7.4 46 -92", "zoom_in": "O 10.5 10.5 6 M 15 15 L 20 20 M 8 10.5 L 13 10.5 M 10.5 8 L 10.5 13", "zoom_out": "O 10.5 10.5 6 M 15 15 L 20 20 M 8 10.5 L 13 10.5", "mute": "M 4 9.5 L 8 9.5 L 13 5 L 13 19 L 8 14.5 L 4 14.5 L 4 9.5 M 16 9.5 L 21 14.5 M 21 9.5 L 16 14.5", "marker": "M 14.5 3.5 L 20.5 9.5 L 12.5 17 L 7.5 17 L 7 11.5 L 14.5 3.5 M 7 11.5 L 12.5 17 M 7.5 17 L 5 19.5 M 3.5 21 L 20.5 21", "guard": "M 12 3 L 20 6 L 19.5 12.5 L 16.5 17.5 L 12 21 L 7.5 17.5 L 4.5 12.5 L 4 6 L 12 3"};
// the one of Google that is the same as one of these, when it has another name
const GOOGLE = {"back": "arrow_back", "forward": "arrow_forward", "up": "arrow_upward", "down": "arrow_downward", "left": "chevron_left", "right": "chevron_right", "open": "keyboard_arrow_down", "shut": "keyboard_arrow_up", "reload": "refresh", "star_full": "star", "more": "more_vert", "trash": "delete", "clock": "schedule", "file": "draft", "copy": "content_copy", "play": "play_arrow", "sun": "light_mode", "globe": "language", "bell": "notifications", "heart": "favorite", "calendar": "calendar_month", "filter": "filter_alt", "eye": "visibility", "eye_off": "visibility_off", "maximize": "crop_square", "restore": "filter_none", "moon": "dark_mode", "grid": "grid_view", "chart": "bar_chart", "error": "cancel", "success": "check_circle", "pin": "location_on", "tag": "sell", "phone": "smartphone", "camera": "photo_camera", "unlock": "lock_open", "cart": "shopping_cart", "gift": "redeem", "users": "group", "drag": "drag_indicator", "next": "skip_next", "previous": "skip_previous", "volume": "volume_up", "mute": "volume_off", "marker": "ink_highlighter", "guard": "shield"};
const SETS = ["", "Outlined", "Rounded", "Sharp"];
let icon_set = 0;
// ---- the fonts of Google. The page may have them inside (fonts/get.py), and then nothing is asked to anybody
const fonts = { base: "https://fonts.googleapis.com", names: [""], app: 0, round: 1, asked: new Set() };
const has_inside = family => (document.getElementById("carla-fonts")?.dataset.families ?? "").split("|").includes(family);
function need_font(family, address) {
    if (fonts.asked.has(family)) return;
    fonts.asked.add(family);
    const wanted = has_inside(family) ? [] : fonts.base ? [address] : null;
    if (!wanted) return;
    const came = () => { sizes.clear(); fonts.round++; for (const one of all.values()) if (one.kind === K.CHART || one.kind === K.CANVAS) dirty.add(one); schedule(); };
    // a browser only gets the weights that something uses, so these are asked for now
    const load = () => Promise.allSettled([400, 600, 700].map(w => document.fonts.load(`${w} 14px "${family}"`))).then(came);
    if (!wanted.length) { load(); return; }
    const link = element("link");
    link.rel = "stylesheet"; link.href = fonts.base + address;
    link.addEventListener("load", load); link.addEventListener("error", () => console.warn(`the font ${family} didn't come`));
    document.head.append(link);
}
function font_number(family) {
    if (!family) return 0;
    if (!/^[A-Za-z0-9 ]{1,80}$/.test(family)) { console.warn(`\`${family}\` isn't the name of a font`); return 0; }
    const at = fonts.names.indexOf(family);
    if (at > 0) return at;
    need_font(family, `/css?family=${family.replaceAll(" ", "+")}:400,500,600,700,400italic,700italic&display=swap`);
    return fonts.names.push(family) - 1;
}
const font_stack = number => (number ? `"${fonts.names[number]}", ` : "") + 'system-ui, "Noto Sans", "Segoe UI", Roboto, sans-serif';
const family_of = marks => (marks ?? 0) >> 8 & 0xFFF ? font_stack(marks >> 8 & 0xFFF) : "";
const leading_of = marks => (marks ?? 0) >> 20 ? String((marks >> 20) / 100) : "";
// A text with colors: \x01, b (bold), n, m (as code) or l (a link: its address goes after a comma), the color, \x03, the text, \x02
const LINK = /^(https?:\/\/|mailto:|\/(?!\/))/i;       // to the web, to the mail, or to another place of the app
function link_to(to) {
    const e = element("a", "ui-link"); e.href = to;
    if (to[0] !== "/") { e.target = "_blank"; e.rel = "noopener noreferrer"; }
    // with a key, or the other buttons of the mouse, it is of the browser: another tab
    e.addEventListener("click", c => { c.stopPropagation(); if (to[0] === "/" && !(c.ctrlKey || c.metaKey || c.shiftKey || c.altKey)) { c.preventDefault(); go(to, 0); } });
    return e;
}
function rich(words) {
    const out = [];
    for (const part of words.split("\x01")) {
        const at = part.indexOf("\x03"), end = part.indexOf("\x02");
        if (at < 0 || end < 0) { out.push(part); continue; }
        const comma = part.indexOf(","), to = part[0] === "l" && comma > 0 ? part.slice(comma + 1, at) : "";
        const e = LINK.test(to) ? link_to(to) : element("span"); e.append(part.slice(at + 1, end));
        e.style.color = color_of(part.slice(1, part[0] === "l" && comma > 0 ? comma : at)); if (part[0] === "b") e.style.fontWeight = 700;
        if (part[0] === "m") e.className = "ui-code";
        if (!RIGHT.test(e.textContent)) e.classList.add("from-left");
        out.push(e, part.slice(end + 1));
    }
    return out;
}
const plain = words => words.replace(/\x01[^\x03]*\x03|\x02/g, "");
function glyph(name, size, filled) {
    const family = "Material Symbols " + SETS[icon_set || 2], e = element("span", "ui-glyph", [GOOGLE[name] ?? name]);
    need_font(family, `/css2?family=${family.replaceAll(" ", "+")}:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block`);
    e.setAttribute("aria-hidden", "true"); e.style.fontFamily = `"${family}"`;
    if (size) { e.style.fontSize = e.style.width = e.style.height = size + "px"; }
    if (filled || name === "star_full") e.style.fontVariationSettings = '"FILL" 1';
    return e;
}
const label_of = name => /^[\w ]*$/.test(name ?? "") ? name ?? "" : "";                   // an icon of Google that is a number says nothing
const shapes = new Map();
function icon_shape(name) {
    if (shapes.has(name)) return shapes.get(name);
    const parts = (ICONS[name] ?? "").split(" ").filter(Boolean);
    let path = "", full = false;
    for (let i = 0; i < parts.length;) {
        const what = parts[i++], take = () => Number(parts[i++]);
        if (what === "F") { full = true; continue; }
        const x = take(), y = take();
        if (what === "M" || what === "L") path += `${what}${x} ${y}`;
        if (what === "O") { const r = take(); path += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }
        if (what === "A") {
            const r = take(), from = take() * Math.PI / 180, size = take() * Math.PI / 180;
            const at = a => `${(x + r * Math.cos(a)).toFixed(3)} ${(y - r * Math.sin(a)).toFixed(3)}`;
            path += `${path && !path.endsWith("M") ? "L" : "M"}${at(from)}A${r} ${r} 0 ${Math.abs(size) > Math.PI ? 1 : 0} ${size > 0 ? 0 : 1} ${at(from + size)}`;
        }
    }
    const made = { path, full };
    shapes.set(name, made);
    return made;
}
const SVG = "http://www.w3.org/2000/svg";
function icon(name, size, filled) {
    if (name && (icon_set || !(name in ICONS))) return glyph(name, size, filled);
    const { path, full } = icon_shape(name), svg = document.createElementNS(SVG, "svg"), line = document.createElementNS(SVG, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
    if (size) { svg.setAttribute("width", size); svg.setAttribute("height", size); }
    for (const [k, v] of Object.entries({ d: path, fill: full ? "currentColor" : "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" })) line.setAttribute(k, v);
    svg.append(line);
    return svg;
}

// A text with marks. All of it is escaped first, and a link only goes to the web or to the mail
function markdown(source) {
    const safe = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const line = s => {
        const kept = [];
        const keep = html => `\u0001${kept.push(html) - 1}\u0002`;
        s = safe(s.replace(/[\u0001\u0002]/g, ""))
            .replace(/`([^`]+)`/g, (_, c) => keep(`<code>${c}</code>`))
            .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, (_, t, to) => keep(`<a href="${to}" target="_blank" rel="noopener noreferrer">${t}</a>`))
            .replace(/(\*\*|__)(?=\S)(.+?)\1/g, "<b>$2</b>").replace(/(\*|_)(?=\S)(.+?)\1/g, "<i>$2</i>").replace(/~~(.+?)~~/g, "<s>$1</s>");
        return s.replace(/\u0001(\d+)\u0002/g, (_, i) => kept[i]);
    };
    const lines = source.split("\n"), out = [];
    const row = s => s.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    for (let i = 0; i < lines.length;) {
        const now = lines[i];
        let m;
        if (!now.trim()) i++;
        else if (/^```/.test(now)) { const code = []; for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]); i++; out.push(`<pre><code>${safe(code.join("\n"))}</code></pre>`); }
        else if ((m = /^(#{1,6})\s+(.*)/.exec(now))) { out.push(`<h${m[1].length}>${line(m[2])}</h${m[1].length}>`); i++; }
        else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(now)) { out.push("<hr>"); i++; }
        else if (/^\s*([-*+]|\d+[.)])\s/.test(now)) {
            const kind = /^\s*\d/.test(now) ? "ol" : "ul", items = [];
            for (; i < lines.length && (m = /^\s*(?:[-*+]|\d+[.)])\s+(.*)/.exec(lines[i])); i++) items.push(`<li>${line(m[1])}</li>`);
            out.push(`<${kind}>${items.join("")}</${kind}>`);
        }
        else if (/^>/.test(now)) { const said = []; for (; i < lines.length && /^>/.test(lines[i]); i++) said.push(line(lines[i].replace(/^>\s?/, ""))); out.push(`<blockquote>${said.join("<br>")}</blockquote>`); }
        else if (now.includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] ?? "")) {
            const cells = (s, t) => `<tr>${row(s).map(c => `<${t}>${line(c)}</${t}>`).join("")}</tr>`;
            let table = cells(now, "th");
            for (i += 2; i < lines.length && lines[i].includes("|"); i++) table += cells(lines[i], "td");
            out.push(`<table>${table}</table>`);
        }
        else { const said = []; for (; i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+[.)]\s)/.test(lines[i]); i++) said.push(line(lines[i])); if (!said.length) said.push(line(lines[i++])); out.push(`<p>${said.join(" ")}</p>`); }
    }
    return out.join("");
}

// The keys of a button, for what isn't one
const pressable = (e, act) => e.addEventListener("keydown", k => { if (k.target === e && (k.key === "Enter" || k.key === " ")) { k.preventDefault(); act(); } });
const still = e => e.addEventListener("click", c => c.stopPropagation());       // a tap on it isn't of what is behind

const make = {
    [K.BOX](one) {
        one.el = element("div", "ui-box");
        one.el.addEventListener("click", c => { if (one.blocks) c.stopPropagation(); else if (one.taps) { c.stopPropagation(); send(one, EV.TAP); } });
        pressable(one.el, () => one.taps && send(one, EV.TAP));
        one.hears = 0;
        // a tap in what is over the rest doesn't take the keys from the field that it is of
        one.el.addEventListener("mousedown", m => { if (one.blocks && !m.target.closest("input, textarea, select, button, .picks, .ui-markdown")) m.preventDefault(); });
        one.el.addEventListener("dblclick", d => { if (one.hears & 1) { d.stopPropagation(); send(one, EV.DOUBLE); } });
        one.el.addEventListener("mouseenter", () => { if (one.hears & 2) send(one, EV.HOVER, 1); });
        one.el.addEventListener("mouseleave", () => { if (one.hears & 2) send(one, EV.HOVER, 0); });
        // a phone sends it too, after a long touch
        one.el.addEventListener("contextmenu", c => { if (one.hears & 4) { c.preventDefault(); c.stopPropagation(); open_menu(one, [c.clientX, c.clientY]); } });
    },
    [K.TEXT](one) { one.el = element("div", "ui-text"); },
    [K.MARKDOWN](one) { one.el = element("div", "ui-markdown"); },
    [K.BUTTON](one) { one.el = element("button", "ui-button filled"); one.look = 0; one.el.type = "button"; still(one.el); one.el.addEventListener("click", () => send(one, EV.TAP)); },
    [K.MENU](one) {
        one.el = element("button", "ui-button flat"); one.look = 2; one.el.type = "button"; one.el.setAttribute("aria-haspopup", "menu");
        still(one.el);
        one.el.addEventListener("click", () => open_menu(one));
    },
    [K.FIELD](one) {
        one.el = element("input", "ui-field"); one.el.type = "text"; one.el.autocomplete = "off"; still(one.el);
        one.el.addEventListener("input", () => send(one, EV.CHANGE, 0, one.el.value));
        for (const change of ["focus", "blur"]) one.el.addEventListener(change, () => { if (one.shape && one.node) schedule(); });
        one.el.addEventListener("keydown", k => { if (k.key === "Enter" && !k.isComposing) { k.preventDefault(); send(one, EV.SUBMIT); } });
    },
    [K.AREA](one) { one.el = element("textarea", "ui-field"); still(one.el); one.el.addEventListener("input", () => send(one, EV.CHANGE, 0, one.el.value)); },
    [K.CHECK]: toggle, [K.SWITCH]: toggle, [K.RADIO]: toggle,
    [K.SLIDER](one) { one.el = element("input", "ui-slider"); one.el.type = "range"; still(one.el); one.el.addEventListener("input", () => send(one, EV.CHANGE, one.el.valueAsNumber)); },
    [K.DROPDOWN](one) { one.el = element("select", "ui-field"); still(one.el); one.el.addEventListener("change", () => send(one, EV.CHANGE, one.el.selectedIndex)); },
    [K.PROGRESS](one) { one.el = element("div", "ui-progress", [element("i")]); one.el.setAttribute("role", "progressbar"); },
    [K.IMAGE](one) {
        one.el = element("img", "ui-image"); one.el.alt = ""; one.el.draggable = false;
        // its size is only known now
        one.el.addEventListener("load", () => { one.fresh = true; schedule(); });
    },
    [K.CANVAS](one) {
        one.el = element("canvas", "ui-canvas"); still(one.el);
        const touch = p => { const area = one.el.getBoundingClientRect(); const x = Math.round(p.clientX - area.left), y = Math.round(p.clientY - area.top); send(one, EV.TAP, BigInt(y) << 32n | BigInt.asUintN(32, BigInt(x))); };
        one.el.addEventListener("pointerdown", p => { one.el.setPointerCapture(p.pointerId); touch(p); });
        one.el.addEventListener("pointermove", p => { if (p.buttons) touch(p); });
    },
    [K.CHART](one) { one.el = element("canvas", "ui-chart"); },
    [K.SCROLL](one) { one.el = element("div", "ui-scroll", [element("div", "ui-inside")]); one.inside = register({ el: one.el.firstChild, part: true }); },
    [K.LIST](one) {
        one.el = element("div", "ui-list", [element("div", "ui-inside"), element("div")]);
        one.inside = register({ el: one.el.firstChild, part: true });
        one.high = 0;
        // now, and not later: what is seen has to be there before this frame is painted
        one.el.addEventListener("scroll", () => { send(one, EV.SCROLLED); if (pending) build(); });
    },
    [K.DIVIDER](one) { one.el = element("div", "ui-divider"); },
    [K.ICON](one) { one.el = element("div", "ui-icon"); },
    [K.NUMBER](one) {
        one.el = element("input", "ui-field"); one.el.type = "number"; one.el.step = 1; still(one.el);
        const within = v => Math.min(one.most, Math.max(one.least, Math.trunc(v)));
        // while somebody writes, what isn't a number of the range yet stays as it is
        one.el.addEventListener("input", () => { const v = one.el.valueAsNumber; if (Number.isFinite(v) && within(v) === v) send(one, EV.CHANGE, v); });
        one.el.addEventListener("change", () => { const v = one.el.valueAsNumber; const now = Number.isFinite(v) ? within(v) : one.value; one.el.value = now; if (now !== one.value) send(one, EV.CHANGE, now); });
    },
    [K.DATE](one) { one.el = element("input", "ui-field"); one.el.type = "date"; still(one.el); one.el.addEventListener("change", () => { if (one.el.value) send(one, EV.CHANGE, 0, one.el.value); }); },
    [K.SPINNER](one) { one.el = element("div", "ui-spinner"); one.el.setAttribute("role", "status"); },
    [K.GRIP](one) {
        one.el = element("div", "ui-grip"); one.el.setAttribute("role", "separator");
        let from = 0;
        const place = p => one.shape ? p.clientY : p.clientX;
        one.el.addEventListener("pointerdown", p => { one.el.setPointerCapture(p.pointerId); from = place(p); });
        one.el.addEventListener("pointermove", p => { const by = Math.round(place(p) - from); if (p.buttons && by) { from += by; send(one, EV.CHANGE, by); } });
    },
    [K.WEB]: web_page,
    [K.TIME](one) { one.el = element("input", "ui-field"); one.el.type = "time"; still(one.el); one.el.addEventListener("change", () => { if (one.el.value) send(one, EV.CHANGE, 0, one.el.value.slice(0, 5)); }); },
    [K.RING](one) { one.el = element("div", "ui-ring", [element("span")]); one.el.setAttribute("role", "progressbar"); },
    [K.SKELETON](one) { one.el = element("div", "ui-skeleton"); one.el.setAttribute("aria-hidden", "true"); },
};
function toggle(one) {
    const kind = one.kind === K.CHECK ? "check" : one.kind === K.SWITCH ? "switch" : "radio";
    const input = element("input"), words = element("span");
    input.type = kind === "radio" ? "radio" : "checkbox";
    if (kind === "switch") input.setAttribute("role", "switch");
    one.el = element("label", "ui-toggle " + kind, [input, element("i"), words]);
    one.input = input; one.words = words;
    still(one.el);
    // the value is the one that Carla has: if it doesn't change there, the next build puts it back
    input.addEventListener("change", () => send(one, EV.CHANGE, input.checked || kind === "radio" ? 1 : 0));
}

let menu = null;
function close_menu() { if (!menu) return; const { list, one } = menu; menu = null; list.remove(); if (one.el.isConnected) one.el.focus({ preventScroll: true }); }
function open_menu(one, point = null) {
    if (menu?.one === one && !point) { close_menu(); return; }
    close_menu();
    const list = element("div", "ui-menu");
    list.setAttribute("role", "menu");
    (one.lines ?? []).forEach((words, i) => {
        if (words === "-") { list.append(element("hr")); return; }
        const item = element("button", "", [words]);
        item.type = "button"; item.setAttribute("role", "menuitem");
        item.addEventListener("click", () => { close_menu(); send(one, point ? EV.PICKED : EV.CHANGE, i); });
        list.append(item);
    });
    document.body.append(list);
    const at = point ? { left: point[0], top: point[1], bottom: point[1] - 4 } : one.el.getBoundingClientRect(), size = list.getBoundingClientRect();
    list.style.left = Math.max(4, Math.min(at.left, innerWidth - size.width - 4)) + "px";
    list.style.top = (at.bottom + 4 + size.height > innerHeight && at.top > size.height + 4 ? at.top - size.height - 4 : at.bottom + 4) + "px";
    list.addEventListener("keydown", k => {
        const items = [...list.querySelectorAll("button")], now = items.indexOf(document.activeElement);
        if (k.key === "ArrowDown" || k.key === "ArrowUp") { k.preventDefault(); items[(now + (k.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
        if (k.key === "Escape" || k.key === "Tab") { k.preventDefault(); k.stopPropagation(); close_menu(); }
    });
    menu = { list, one, point };
    list.querySelector("button")?.focus({ preventScroll: true });
}
addEventListener("pointerdown", p => { if (menu && !menu.list.contains(p.target) && (menu.point || !menu.one.el.contains(p.target))) close_menu(); }, true);

// A page inside of the page. The browser hides what is in the one of somebody else, so there only the address that was asked for is known
function web_page(one) {
    const frame = one.el = element("iframe", "ui-web");
    frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups allow-same-origin");
    frame.referrerPolicy = "no-referrer";
    const past = []; let at = -1, zoom = 100;
    const tell = (what, number, words = "") => { if (one.node) dispatch(EV.CHANGE, one.node, number * 16 + what, words); };
    const can = () => tell(4, (at > 0 ? 1 : 0) | (at < past.length - 1 ? 2 : 0));
    const show = () => { tell(3, 1); frame.removeAttribute("srcdoc"); frame.src = past[at]; tell(0, 0, past[at]); can(); };
    frame.addEventListener("load", () => {
        let title = "";
        try { title = frame.contentDocument?.title ?? ""; } catch { /* of another site */ }
        tell(1, 0, title || (past[at] ?? "")); tell(2, 100); tell(3, 0);
    });
    one.act = (what, number, words) => {
        // "./page.html", that goes with this one. It can't touch the app either, as it isn't of the same place anymore
        const own = what === 0 && /^\.{0,2}\/(?!\/)/.test(words);
        if (what === 0) { frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups" + (own ? "" : " allow-same-origin")); frame.style.background = own ? "transparent" : ""; }
        if (own) { past.splice(at + 1); past.push(new URL(words, document.baseURI).href); at++; show(); return; }
        if (what === 0) {
            // an address without `https:`; and never `javascript:`, that would run as this page
            let to = /^[a-z][a-z0-9+.-]*:/i.test(words) && !/^[^/]*:\d/.test(words) ? words : (/^(localhost|127\.|\[)/.test(words) ? "http://" : "https://") + words;
            if (!/^https?:/i.test(to)) return;
            past.splice(at + 1); past.push(to); at++; show();
        }
        if (what === 1 && at > 0) { at--; show(); }
        if (what === 2 && at < past.length - 1) { at++; show(); }
        if (what === 3 && at >= 0) show();
        if (what === 4) tell(3, 0);
        if (what === 5) { zoom = number; frame.style.zoom = zoom / 100; }
        // without `allow-same-origin`: it can't touch the app
        if (what === 7) { frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups"); frame.srcdoc = words; }
    };
}

// ---------------------------------------------------------------- sizes

const marks_of = marks => ["", "one-line", "italic", "underline", "strike", "mono"].filter((name, i) => name && (marks ?? 0) >> i & 1).map(name => " " + name).join("");
const measure = element("div", "ui-measure");
const sizes = new Map();
function size_of(one, room) {
    const words = one.words_ ?? "", key = [one.kind === K.MARKDOWN, one.size ?? 14, one.weight ?? 400, (one.marks ?? 0) & ~1, room, words].join("|");
    let found = sizes.get(key);
    if (!found) {
        const test = element("div", one.kind === K.MARKDOWN ? "ui-markdown" : "ui-text" + marks_of(one.marks));
        Object.assign(test.style, { fontSize: (one.size ?? 14) + "px", fontWeight: one.weight ?? 400, maxWidth: Math.max(1, room) + "px", width: "max-content", fontFamily: family_of(one.marks), lineHeight: leading_of(one.marks) });
        if (one.kind === K.MARKDOWN) test.innerHTML = markdown(words); else if (one.marks & 64) test.append(...rich(words)); else test.textContent = words || " ";
        measure.replaceChildren(test);
        const area = test.getBoundingClientRect();
        found = [Math.ceil(area.width), Math.ceil(area.height)];
        if (sizes.size > 4000) sizes.clear();
        sizes.set(key, found);
    }
    return found;
}
document.fonts?.ready.then(() => { sizes.clear(); });

// ---------------------------------------------------------------- what is painted

const dirty = new Set();
function sheet(one) {
    const scale = devicePixelRatio || 1, w = one.w ?? 0, h = one.h ?? 0;
    if (w <= 0 || h <= 0) return null;
    one.el.width = Math.round(w * scale); one.el.height = Math.round(h * scale);
    const c = one.el.getContext("2d");
    c.scale(scale, scale);
    return c;
}
function paint(one) {
    if (!one.el.isConnected) return;
    const c = sheet(one);
    if (!c) return;
    if (one.kind === K.CANVAS) {
        pen = c;
        if (one.node) dispatch(EV.PAINT, one.node, BigInt(one.h) << 32n | BigInt(one.w));
        pen = null;
        return;
    }
    const values = one.values ?? [], w = one.w, h = one.h - 16, n = values.length;
    if (!n) return;
    if (one.bars >= 2) {
        const whole = values.reduce((a, v) => a + Math.max(0, v), 0), r = Math.min(w, one.h) / 2 - 2, x = w / 2, y = one.h / 2;
        let from = -Math.PI / 2;
        if (whole <= 0) return;
        c.lineWidth = 2; c.strokeStyle = theme.surface;
        values.forEach((v, i) => {
            const to = from + Math.max(0, v) / whole * 2 * Math.PI;
            c.beginPath();
            if (one.bars === 3) { c.arc(x, y, r, from, to); c.arc(x, y, r * .6, to, from, true); } else { c.moveTo(x, y); c.arc(x, y, r, from, to); }
            c.closePath(); c.fillStyle = theme.series[i % 8]; c.fill(); c.stroke();
            from = to;
        });
        return;
    }
    let low = Math.min(0, ...values), high = Math.max(0, ...values);
    if (high === low) high = low + 1;
    c.font = "12px " + font_stack(fonts.app);
    const left = Math.max(c.measureText(high).width, c.measureText(low).width) + 10, wide = w - left - 6, y_of = v => 8 + h - (v - low) / (high - low) * h;
    c.textAlign = "right"; c.textBaseline = "middle";
    for (const part of [low, (low + high) / 2, high]) {
        c.strokeStyle = theme.outline; c.globalAlpha = .6; c.lineWidth = 1;
        c.beginPath(); c.moveTo(left, Math.round(y_of(part)) + .5); c.lineTo(w - 6, Math.round(y_of(part)) + .5); c.stroke();
        c.globalAlpha = 1; c.fillStyle = theme.faint; c.fillText(String(part), left - 6, y_of(part));
    }
    c.fillStyle = c.strokeStyle = theme.primary;
    if (one.bars) {
        const each = wide / n, thick = Math.max(1, each * .64);
        values.forEach((v, i) => { const a = y_of(v), b = y_of(0); c.beginPath(); c.roundRect(left + i * each + (each - thick) / 2, Math.min(a, b), thick, Math.abs(a - b), Math.min(4, thick / 2)); c.fill(); });
        return;
    }
    const points = values.map((v, i) => [left + (n > 1 ? wide * i / (n - 1) : wide / 2), y_of(v)]);
    c.beginPath(); points.forEach(p => c.lineTo(...p)); c.lineTo(points[n - 1][0], y_of(low)); c.lineTo(points[0][0], y_of(low)); c.closePath();
    c.globalAlpha = .13; c.fill(); c.globalAlpha = 1;
    c.beginPath(); points.forEach(p => c.lineTo(...p)); c.lineWidth = 2.2; c.lineJoin = c.lineCap = "round"; c.stroke();
    if (n <= 24) for (const p of points) { c.beginPath(); c.arc(...p, 4, 0, 7); c.fill(); }
}
const paint_all = () => { const now = [...dirty]; dirty.clear(); now.forEach(paint); };

// ---------------------------------------------------------------- the address

// What isn't a site, as a file or an app of Android, has no addresses: they are only of the app
const has_address = /^https?:$/.test(location.protocol), address = () => { try { return decodeURI(location.pathname); } catch { return location.pathname; } };
const visited = []; let place = has_address ? address() : "/", told = null;
const tell_place = () => { if (told) dispatch(EV.CALL, told.who, 0, null, told.call); };
// 0 another one, 1 in the place of this one
function go(to, how) {
    if (!/^\/(?!\/)/.test(to) || to === place) return;
    if (has_address) { history[how ? "replaceState" : "pushState"](null, "", to); place = address(); } else { if (!how) visited.push(place); place = to; }
    tell_place();
}
addEventListener("popstate", () => { if (has_address && place !== address()) { place = address(); tell_place(); } });

// ---------------------------------------------------------------- windows

// A second window is a panel over the page: its bar moves it, and its sides change its size
const SIDES = ["n", "s", "w", "e", "nw", "ne", "sw", "se"], LEAST = [200, 120];
let dock = null;                        // the ones that are minimized
// To ask it to the browser makes it put all of the page in its place again, so it is only asked when it may be another one
function size_of_window(one) { return one ? one.room ??= [one.el.clientWidth, one.el.clientHeight] : [0, 0]; }
function open_window(node, title, w, h) {
    const area = element("div", "ui-window");
    const one = register({ el: area, window: true, node, frame: null, shortcuts: [], layers: 0, state: 0, kind_: 0, least: [0, 0], most: [0, 0] });
    if (windows.length === 0) {                     // the first one is the page, and only a test wants the size that was asked for
        document.body.append(area); document.title = title;
        if (location.hash === "#sized") Object.assign(area.style, { width: w + "px", height: h + "px", right: "auto", bottom: "auto" });
    }
    windows.push(one);
    if (windows.length > 1) open_frame(one, title, w, h);
    // from the size that it has now: it may change before the first time that this is called
    let last = area.clientWidth + "x" + area.clientHeight;
    new ResizeObserver(() => { one.room = null; const now = area.clientWidth + "x" + area.clientHeight; if (now !== last && area.clientWidth) send(one, EV.LAYOUT), paint_all(); last = now; }).observe(area);
    return one;
}
function open_frame(one, title, w, h) {
    const button = (label, sign, act) => { const b = element("button", "", [icon(sign, 15)]); b.type = "button"; b.title = label; b.setAttribute("aria-label", label); b.addEventListener("click", act); return b; };
    const name = element("span", "", [title]);
    const less = button("Minimize", "minimize", () => set_state(one, 2)), more = button("Maximize", "maximize", () => set_state(one, one.state === 1 ? 0 : 1)), end = button("Close", "close", () => leave_window(one));
    less.className = "sizes less"; more.className = "sizes more"; end.className = "end";
    const top = element("header", "", [name, less, more, end]), frame = element("div", "ui-frame", [top, one.el]);
    if (location.hash === "#sized") Object.assign(one.el.style, { flex: "none", width: w + "px", height: h + "px" });
    const wide = Math.min(w, innerWidth - 16), tall = Math.min(h + 38, innerHeight - 16), step = 24 * (windows.length - 2);
    one.frame = frame; one.name = name; one.more = more;
    frame.setAttribute("role", "dialog"); frame.setAttribute("aria-label", title);
    put_frame(one, (innerWidth - wide) / 2 + step, (innerHeight - tall) / 2 + step, wide, tall);
    top.addEventListener("dblclick", d => { if (!d.target.closest("button") && one.kind_ === 0) set_state(one, one.state === 1 ? 0 : 1); });
    moves(one, top);
    for (const side of SIDES) {
        const edge = element("i", "ui-edge " + side);
        let from = null;
        edge.addEventListener("pointerdown", p => { if (p.button) return; p.preventDefault(); edge.setPointerCapture(p.pointerId); holds(true); from = [p.clientX, p.clientY, ...one.at]; });
        edge.addEventListener("pointermove", p => { if (from && p.buttons) resize_frame(one, side, p.clientX - from[0], p.clientY - from[1], from.slice(2)); });
        for (const over of ["pointerup", "pointercancel"]) edge.addEventListener(over, () => { from = null; holds(false); });
        frame.append(edge);
    }
    frame.addEventListener("pointerdown", () => to_front(one), true);
    document.body.append(frame);
    stack();
    // the panels go behind the page while they come: nobody types in what is under them
    requestAnimationFrame(() => { if (one.frame?.isConnected && !frame.contains(document.activeElement)) { frame.tabIndex = -1; frame.focus({ preventScroll: true }); } });
}
// The bar never leaves the page, or nobody could bring it back
function put_frame(one, x, y, w, h) {
    one.room = null;
    x = Math.round(Math.max(60 - w, Math.min(x, innerWidth - 60))); y = Math.round(Math.max(0, Math.min(y, innerHeight - 38))); w = Math.round(w); h = Math.round(h);
    one.at = [x, y, w, h];
    Object.assign(one.frame.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
}
const bar_of = one => one.kind_ === 3 ? 0 : 38;
function resize_frame(one, side, by_x, by_y, [x, y, w, h]) {
    if (one.state) return;
    const bar = bar_of(one), least = [Math.max(LEAST[0], one.least[0]), Math.max(LEAST[1], one.least[1]) + bar], most = [one.most[0] || Infinity, one.most[1] ? one.most[1] + bar : Infinity];
    const within = (v, i) => Math.max(least[i], Math.min(v, most[i]));
    let to_w = w, to_h = h;
    if (side.includes("e")) to_w = within(Math.min(w + by_x, innerWidth - x), 0);
    if (side.includes("s")) to_h = within(Math.min(h + by_y, innerHeight - y), 1);
    if (side.includes("w")) { to_w = within(Math.min(w - by_x, x + w), 0); x += w - to_w; }
    if (side.includes("n")) { to_h = within(Math.min(h - by_y, y + h), 1); y += h - to_h; }
    Object.assign(one.el.style, { flex: "", width: "", height: "" });
    put_frame(one, x, y, to_w, to_h);
}
function moves(one, handle, own = () => true) {
    let from = null, moving = false;
    // of all of the page: a fast mouse is out of the bar in its first step
    const move = p => {
        const by = [p.clientX - from[0], p.clientY - from[1]];
        if (!p.buttons) { end(); return; }
        if (!moving && Math.abs(by[0]) + Math.abs(by[1]) < 4) return;
        moving = true;
        // as in a desktop, a window that is maximized comes out of it when it's moved
        if (one.state === 1) { const part = p.clientX / innerWidth; set_state(one, 0); from = [p.clientX, p.clientY, p.clientX - one.at[2] * part, 0, one.at[2], one.at[3]]; return; }
        put_frame(one, from[2] + by[0], from[3] + by[1], one.at[2], one.at[3]);
    };
    const end = () => { from = null; moving = false; holds(false); removeEventListener("pointermove", move, true); for (const over of ["pointerup", "pointercancel"]) removeEventListener(over, end, true); };
    handle.addEventListener("pointerdown", p => {
        if (p.button || !one.frame || !own(p) || p.target.closest("button, input, textarea, select")) return;
        from = [p.clientX, p.clientY, ...one.at]; holds(true);
        addEventListener("pointermove", move, true); for (const over of ["pointerup", "pointercancel"]) addEventListener(over, end, true);
    });
}
// 0 as it was, 1 maximized, 2 minimized, 3 the whole screen
function set_state(one, to) {
    const area = one.frame ?? one.el, was = one.state;
    if (was === to) return;
    if (was === 3 && document.fullscreenElement) document.exitFullscreen();
    if (to === 3) area.requestFullscreen?.().catch(() => { if (one.state === 3) one.state = was; });
    if (!one.frame && to !== 3 && to !== 0) return;             // the page is always the whole tab
    one.state = to;
    if (!one.frame) return;
    if (to === 1 || to === 3) Object.assign(one.el.style, { flex: "", width: "", height: "" });
    one.room = null;
    one.frame.classList.toggle("max", to === 1);
    one.frame.hidden = to === 2;
    one.more.replaceChildren(icon(to === 1 ? "restore" : "maximize", 15)); one.more.title = to === 1 ? "Restore" : "Maximize";
    one.tab?.remove(); one.tab = null;
    if (to === 2) {
        dock ??= element("div", "ui-dock");
        if (!dock.isConnected) document.body.append(dock);
        one.tab = element("button", "", [one.name.textContent]); one.tab.type = "button";
        one.tab.addEventListener("click", () => { set_state(one, was === 2 ? 0 : was); to_front(one); });
        dock.append(one.tab); stack();
    } else { to_front(one); stack(); }
    if (dock && !dock.childElementCount) dock.remove();
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) for (const one of windows) if (one.state === 3) one.state = 0; });
// In the order of `windows`; the ones that are always on top come after, and what is behind a dialog can't be touched
function stack() {
    const list = [...windows.filter(w => w.frame && !w.top), ...windows.filter(w => w.top)];
    list.forEach((w, i) => { w.frame.style.zIndex = 1000 + 2 * i; w.frame.classList.toggle("front", w === front()); });
    const dialog = list.filter(w => w.kind_ === 1).pop();
    let veil = document.querySelector(".ui-behind");
    if (!dialog) { veil?.remove(); return; }
    if (!veil) document.body.append(veil = element("div", "ui-behind"));
    veil.style.zIndex = Number(dialog.frame.style.zIndex) - 1;
}
function to_front(one) {
    const at = windows.indexOf(one);
    if (at < 1 || at === windows.length - 1 || windows.some(w => w.kind_ === 1 && w !== one)) return;
    windows.splice(at, 1); windows.push(one);
    stack();
}
// While a window moves, a page inside of one doesn't take the mouse
const holds = on => document.documentElement.classList.toggle("ui-moving", on);
addEventListener("resize", () => { for (const one of windows) one.room = null; for (const one of windows) if (one.frame) put_frame(one, one.at[0], one.at[1], Math.min(one.at[2], innerWidth), Math.min(one.at[3], innerHeight)); });
// Its own button: the app may want to ask something before
function leave_window(one) { if (one.asks && one.node) dispatch(EV.CLOSING, one.node); else close_window(one); }
function close_window(one) {
    const at = windows.indexOf(one);
    if (at < 0) return;
    windows.splice(at, 1);
    close_menu();
    forget(one.el);
    one.tab?.remove(); if (dock && !dock.childElementCount) dock.remove();
    (one.frame ?? one.el).remove();
    stack();
    const node = one.node;
    one.node = 0;
    if (node) dispatch(EV.CLOSE, node);
}
function forget(el) { for (const e of [el, ...el.querySelectorAll("*")]) if (e.ui) { if (!e.ui.window) e.ui.node = 0; dirty.delete(e.ui); all.delete(e.ui.id); } }
// The key to go back of a phone: true when there was something open to close
globalThis.carla_back = () => { if (menu) { close_menu(); return true; } if (front()?.layers > 0) { dispatch(EV.ESCAPE, front().node); return true; } if (windows.length > 1) { leave_window(front()); return true; } return false; };
const front = () => windows.findLast(w => w.state !== 2);          // the minimized ones aren't there for anybody

const KEYS = { esc: "escape", left: "arrowleft", right: "arrowright", up: "arrowup", down: "arrowdown", space: " ", del: "delete", return: "enter" };
addEventListener("keydown", k => {
    const one = windows.find(w => w.el.contains(document.activeElement)) ?? front();
    if (k.key === "Escape" && one?.layers > 0) { k.preventDefault(); dispatch(EV.ESCAPE, one.node); return; }
    if (k.key === "Tab" && one?.panel) {
        const list = [...one.panel.querySelectorAll("button, input, textarea, select, a[href], [tabindex='0']")].filter(e => !e.disabled && seen(e)), now = list.indexOf(document.activeElement);
        k.preventDefault();
        if (list.length) list[now < 0 ? (k.shiftKey ? list.length - 1 : 0) : (now + (k.shiftKey ? list.length - 1 : 1)) % list.length].focus();
        return;
    }
    for (const s of one?.shortcuts ?? []) {
        if (s.key !== k.key.toLowerCase() || s.ctrl !== (k.ctrlKey || k.metaKey) || s.alt !== k.altKey || (s.key.length > 1 || s.shift) && s.shift !== k.shiftKey) continue;
        k.preventDefault();
        dispatch(EV.CALL, s.who, 0, null, s.call);
        return;
    }
});

// ---------------------------------------------------------------- what a test looks for

const seen = e => e.isConnected && e.getClientRects().length > 0;
function shown(one) {
    if (one.window || one.part) return null;
    if (one.kind === K.TEXT || one.kind === K.MARKDOWN) return one.marks & 64 ? plain(one.words_) : one.words_ ?? "";
    if (one.kind === K.BUTTON || one.kind === K.MENU) return one.words_ || (one.icon ?? "");
    if (one.kind === K.ICON) return one.icon ?? "";
    if (one.input) return one.words.textContent;
    if (one.kind === K.DROPDOWN) return one.el.selectedOptions[0]?.text ?? "";
    if (one.kind === K.FIELD || one.kind === K.AREA) return one.el.value || one.el.placeholder;
    if (one.kind === K.NUMBER || one.kind === K.DATE || one.kind === K.TIME) return one.el.value;
    return null;
}
function find(words) {
    for (const w of windows) for (const e of w.el.querySelectorAll(".ui")) if (e.ui && seen(e) && (shown(e.ui) === words || e.placeholder && e.placeholder === words)) return e.ui;
    return null;
}
// What appears and what goes away: a test doesn't wait for it
const leaving = new Set();
function end_entering() { for (const e of [...leaving]) { e.remove(); leaving.delete(e); } for (const e of document.querySelectorAll("[data-enter]")) for (const a of e.getAnimations()) if (a.animationName?.startsWith("ui-in")) a.finish(); }
function settle() { for (let i = 0; i < 8; i++) { if (pending) build(); } end_entering(); paint_all(); }

// ---------------------------------------------------------------- what the program calls

const text_changed = (one, words, size, weight) => {
    size = size > 0 ? size : 14; weight = weight > 0 ? weight : 400;
    const same = one.words_ === words && (one.size ?? 14) === size && (one.weight ?? 400) === weight;
    if (!same) { one.words_ = words; one.size = size; one.weight = weight; one.el.style.fontSize = size + "px"; one.el.style.fontWeight = weight; }
    return !same;
};
const functions = {
    ui_context: () => context,
    ui_set_context(mine) { context = mine; },
    ui_start(to) {
        dispatcher = to;
        document.head.append(element("style", "", ["/* The look of the widgets in the web. The colors come from `Theme`, as in the desktop. */\nhtml, body { margin: 0; height: 100%; overflow: hidden; background: var(--surface); overscroll-behavior: none }\n.ui-window { position: fixed; inset: 0; overflow: hidden; background: var(--surface); color: var(--ink);\n    font: 400 14px/1.36 var(--font, system-ui, \"Noto Sans\", \"Segoe UI\", Roboto, sans-serif); -webkit-text-size-adjust: none; -webkit-tap-highlight-color: transparent }\n.ui-window *, .ui-menu *, .ui-measure * { box-sizing: border-box }\n.ui-window .ui { position: absolute; margin: 0; user-select: none; -webkit-user-select: none }\n.ui-window .ui[hidden] { display: none }\n.ui :focus-visible, .ui:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px }\n\n/* a second window, over the page */\n.ui-frame { position: fixed; display: flex; flex-direction: column; border-radius: 12px; background: var(--surface); box-shadow: 0 6px 24px #0004, 0 0 0 1px var(--outline); outline: none; animation: ui-in-zoom .15s ease-out }\n.ui-frame.front { box-shadow: 0 14px 52px #0007, 0 0 0 1px var(--outline) }\n.ui-frame[hidden] { display: none }\n.ui-frame.max, .ui-frame:fullscreen { left: 0 !important; top: 0 !important; width: 100% !important; height: 100% !important; border-radius: 0 }\n.ui-frame > header { border-radius: 12px 12px 0 0 } .ui-frame > .ui-window { border-radius: 0 0 12px 12px } .ui-frame.frameless > .ui-window { border-radius: 12px }\n.ui-frame:is(.max, :fullscreen) > * { border-radius: 0 !important }\n.ui-frame > header { flex: none; display: flex; align-items: center; gap: 2px; height: 38px; padding: 0 6px 0 14px; background: var(--raised); color: var(--faint); font: 600 13px var(--font, system-ui, sans-serif); cursor: default; touch-action: none; user-select: none }\n.ui-frame.front > header { color: var(--ink) }\n.ui-frame > header span { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }\n.ui-frame > header button { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 14px; background: none; color: inherit; cursor: pointer }\n.ui-frame > header button:hover { background: var(--veil-more) }\n.ui-frame > header button:last-child:hover { background: var(--danger); color: #fff }\n.ui-frame:is(.dialog, .tool) .sizes, .ui-frame.frameless > header { display: none }\n.ui-frame > .ui-window { position: relative; inset: auto; flex: 1; min-height: 0 }\n.ui-edge { position: absolute; z-index: 2147483001; touch-action: none }\n.ui-edge.n, .ui-edge.s { left: 12px; right: 12px; height: 9px; cursor: ns-resize } .ui-edge.w, .ui-edge.e { top: 12px; bottom: 12px; width: 9px; cursor: ew-resize }\n.ui-edge:is(.n, .nw, .ne) { top: -4px } .ui-edge:is(.s, .sw, .se) { bottom: -4px } .ui-edge:is(.w, .nw, .sw) { left: -4px } .ui-edge:is(.e, .ne, .se) { right: -4px }\n.ui-edge:is(.nw, .ne, .sw, .se) { width: 16px; height: 16px } .ui-edge:is(.nw, .se) { cursor: nwse-resize } .ui-edge:is(.ne, .sw) { cursor: nesw-resize }\n@media (pointer: coarse) { .ui-edge:is(.n, .s) { height: 12px } .ui-edge:is(.w, .e) { width: 12px } .ui-edge:is(.nw, .ne, .sw, .se) { width: 22px; height: 22px } }\n.ui-frame:is(.max, :fullscreen) > .ui-edge { display: none }\n/* a page has the mouse for itself: in a window that is behind, the first tap only brings it */\n:is(.ui-moving, .ui-frame:not(.front)) iframe { pointer-events: none }\n\n/* WindowsLike(.macos) */\n.ui-mac .ui-frame { border-radius: 11px; box-shadow: 0 10px 30px #0005, 0 0 0 .5px #000a, inset 0 0 0 .5px #ffffff2e }\n.ui-mac .ui-frame.front { box-shadow: 0 26px 70px #0009, 0 8px 22px #0005, 0 0 0 .5px #000c, inset 0 0 0 .5px #ffffff38 }\n.ui-mac .ui-frame > header { position: relative; gap: 8px; padding: 0 13px; border-radius: 11px 11px 0 0; font: 600 13px -apple-system, BlinkMacSystemFont, \"SF Pro Text\", Inter, var(--font, system-ui), sans-serif; letter-spacing: -.01em;\n    background: linear-gradient(color-mix(in srgb, var(--raised) 88%, #fff), var(--raised)); box-shadow: inset 0 -.5px #0009, inset 0 .5px #ffffff30 }\n.ui-mac .ui-frame:not(.front) > header { background: var(--raised) }\n.ui-mac .ui-frame > .ui-window { border-radius: 0 0 11px 11px } .ui-mac .ui-frame.frameless > .ui-window { border-radius: 11px }\n/* the name is in the middle of the bar, and not of what the buttons leave */\n.ui-mac .ui-frame > header > span { position: absolute; left: 76px; right: 76px; text-align: center; pointer-events: none }\n.ui-mac .ui-frame > header button { position: relative; width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 .5px #0003 } .ui-mac .ui-frame > header button > * { display: none }\n.ui-mac .ui-frame > header .end { order: 1 } .ui-mac .ui-frame > header .less { order: 2 } .ui-mac .ui-frame > header .more { order: 3 }\n.ui-mac .ui-frame > header .end, .ui-mac .ui-frame > header .end:hover { background: #ff5f57 } .ui-mac .ui-frame > header .less, .ui-mac .ui-frame > header .less:hover { background: #febc2e } .ui-mac .ui-frame > header .more, .ui-mac .ui-frame > header .more:hover { background: #28c840 }\n.ui-mac .ui-frame:not(.front) > header:not(:has(button:hover)) button { background: color-mix(in srgb, var(--ink) 24%, var(--raised)) }\n.ui-mac .ui-frame > header button:active { filter: brightness(.78) }\n/* more room for a finger than what is seen, and the signs come with the mouse */\n.ui-mac .ui-frame > header button::before { content: \"\"; position: absolute; inset: -12px -4px }\n.ui-mac .ui-frame > header button::after { content: \"\"; position: absolute; inset: 2.5px; opacity: 0; --sign: #4c0502; transition: opacity .1s } .ui-mac .ui-frame > header:has(button:hover, button:focus-visible) button::after { opacity: .8 }\n.ui-mac .ui-frame > header .end::after { background: linear-gradient(45deg, transparent 43%, var(--sign) 43% 57%, transparent 57%), linear-gradient(-45deg, transparent 43%, var(--sign) 43% 57%, transparent 57%) }\n.ui-mac .ui-frame > header .less::after { --sign: #985700; background: linear-gradient(var(--sign), var(--sign)) center/100% 1.5px no-repeat }\n.ui-mac .ui-frame > header .more::after { --sign: #0b650d; inset: 3.2px; background: linear-gradient(135deg, var(--sign) 38%, transparent 38% 62%, var(--sign) 62%) }\n.ui-mac .ui-dock { left: 50%; transform: translateX(-50%); justify-content: center; padding: 8px; border-radius: 20px; background: color-mix(in srgb, var(--raised) 55%, transparent); backdrop-filter: blur(24px) saturate(1.6); box-shadow: 0 12px 40px #0007, 0 0 0 .5px #000a, inset 0 0 0 .5px #ffffff38 }\n.ui-mac .ui-dock button { border-radius: 13px; box-shadow: inset 0 0 0 .5px #ffffff2e; transition: transform .15s; transform-origin: bottom } .ui-mac .ui-dock button:hover { transform: scale(1.09) translateY(-3px) }\n\n.ui-behind { position: fixed; inset: 0; background: #0006 }\n.ui-dock { position: fixed; z-index: 2147482000; left: 12px; bottom: 12px; display: flex; flex-wrap: wrap; gap: 8px; max-width: calc(100% - 24px) }\n.ui-dock button { max-width: 200px; padding: 9px 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 0; border-radius: 10px; background: var(--raised); color: var(--ink); box-shadow: 0 4px 16px #0004, 0 0 0 1px var(--outline); font: 600 13px var(--font, system-ui, sans-serif); cursor: pointer }\n\n/* what appears, and the same to go away */\n[data-enter=\"fade\"] { animation: ui-in-fade var(--ms) ease-out } [data-enter=\"zoom\"] { animation: ui-in-zoom var(--ms) ease-out }\n[data-enter=\"up\"] { animation: ui-in-up var(--ms) cubic-bezier(.2, .8, .3, 1) } [data-enter=\"down\"] { animation: ui-in-down var(--ms) cubic-bezier(.2, .8, .3, 1) }\n[data-enter=\"left\"] { animation: ui-in-left var(--ms) cubic-bezier(.2, .8, .3, 1) } [data-enter=\"right\"] { animation: ui-in-right var(--ms) cubic-bezier(.2, .8, .3, 1) }\n@keyframes ui-in-fade { from { opacity: 0 } } @keyframes ui-in-zoom { from { opacity: 0; transform: scale(.94) } }\n@keyframes ui-in-up { from { transform: translateY(100%) } } @keyframes ui-in-down { from { transform: translateY(-100%) } }\n@keyframes ui-in-left { from { transform: translateX(100%) } } @keyframes ui-in-right { from { transform: translateX(-100%) } }\n@keyframes ui-out-fade { to { opacity: 0 } } @keyframes ui-out-zoom { to { opacity: 0; transform: scale(.94) } }\n@keyframes ui-out-up { to { transform: translateY(100%) } } @keyframes ui-out-down { to { transform: translateY(-100%) } }\n@keyframes ui-out-left { to { transform: translateX(100%) } } @keyframes ui-out-right { to { transform: translateX(-100%) } }\n:is(.ui-leaves, .ui-leaves [data-enter]) { pointer-events: none; animation-fill-mode: forwards; animation-timing-function: ease-in }\n:is(.ui-leaves, .ui-leaves *)[data-enter=\"fade\"] { animation-name: ui-out-fade } :is(.ui-leaves, .ui-leaves *)[data-enter=\"zoom\"] { animation-name: ui-out-zoom }\n:is(.ui-leaves, .ui-leaves *)[data-enter=\"up\"] { animation-name: ui-out-up } :is(.ui-leaves, .ui-leaves *)[data-enter=\"down\"] { animation-name: ui-out-down }\n:is(.ui-leaves, .ui-leaves *)[data-enter=\"left\"] { animation-name: ui-out-left } :is(.ui-leaves, .ui-leaves *)[data-enter=\"right\"] { animation-name: ui-out-right }\n\n.ui-window .ui[tabindex=\"-1\"] { outline: none } .ui-box.drags { touch-action: none }\n.ui-box.taps { cursor: pointer }\n.ui-box.taps:hover { background-image: linear-gradient(var(--veil), var(--veil)) }\n.ui-box.taps:active { background-image: linear-gradient(var(--veil-more), var(--veil-more)) }\n\n.ui-text { white-space: pre-wrap; overflow-wrap: break-word; overflow: hidden; pointer-events: none }\n/* the names of a code inside of a text that goes from right to left stay in one piece */\n.ui-text.right { direction: rtl } .ui-text.right > * { unicode-bidi: isolate } .ui-text.right > .from-left { direction: ltr }\n.ui-text.one-line { white-space: nowrap; text-overflow: ellipsis } .ui-text.italic { font-style: italic } .ui-text.mono { font-family: ui-monospace, \"Noto Sans Mono\", monospace }\n.ui-text.underline { text-decoration: underline } .ui-text.strike { text-decoration: line-through } .ui-text.underline.strike { text-decoration: underline line-through }\n.ui-window .ui-text.picks { user-select: text; -webkit-user-select: text; pointer-events: auto; cursor: text }\n\n.ui-button { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0; border: 0; border-radius: 20px; background: none; color: var(--primary); font: inherit; white-space: nowrap; cursor: pointer; overflow: hidden }\n.ui-button.filled { background: var(--primary); color: var(--on-primary) }\n.ui-button.danger { background: var(--danger); color: #fff }\n.ui-button.tonal { background: color-mix(in srgb, var(--primary) 20%, var(--surface)) }\n.ui-button.outlined { box-shadow: inset 0 0 0 1px var(--outline) }\n.ui-button.flat.only-icon { color: var(--ink) }\n.ui-button:hover { background-image: linear-gradient(color-mix(in srgb, currentColor 10%, transparent) 0 100%) }\n.ui-button:active { background-image: linear-gradient(color-mix(in srgb, currentColor 20%, transparent) 0 100%) }\n.ui-button.ui-button:disabled:disabled { color: color-mix(in srgb, var(--ink) 40%, var(--surface)); cursor: default; background-image: none }\n.ui-button:disabled:is(.filled, .danger, .tonal) { background: color-mix(in srgb, var(--ink) 12%, var(--surface)) }\n\n.ui-field { padding: 0 11px; border: 1px solid var(--outline); border-radius: 8px; background: var(--raised); color: var(--ink); font: inherit; outline: none; color-scheme: var(--scheme) }\n.ui-window .ui-field { user-select: text; -webkit-user-select: text }\n.ui-field.ui:focus { outline: 2px solid var(--primary); outline-offset: -1px }\n.ui-field::placeholder { color: var(--faint); opacity: 1 }\ntextarea.ui-field { padding: 8px 11px; resize: none }\nselect.ui-field { cursor: pointer; padding-right: 6px }\n.ui-field:disabled { opacity: .5 }\n\n.ui-toggle { display: flex; align-items: center; gap: 12px; cursor: pointer; overflow-wrap: break-word }\n.ui-toggle input { position: absolute; opacity: 0; width: 20px; height: 20px; margin: 0; pointer-events: none }\n.ui-toggle i { flex: none; width: 18px; height: 18px; margin-left: 2px; border: 2px solid var(--faint); border-radius: 4px; background: center/14px no-repeat }\n.ui-toggle.radio i { border-radius: 9px }\n.ui-toggle.check input:checked + i { border-color: var(--primary); background-color: var(--primary); background-image: var(--check) }\n.ui-toggle.radio input:checked + i { border-color: var(--primary); box-shadow: inset 0 0 0 2.5px var(--surface); background: var(--primary) }\n.ui-toggle.switch i { position: relative; width: 44px; height: 26px; margin-left: 1px; border: 1.5px solid var(--outline); border-radius: 13px; background: var(--raised); transition: background .15s }\n.ui-toggle.switch i::after { content: \"\"; position: absolute; left: 4.5px; top: 4.5px; width: 14px; height: 14px; border-radius: 9px; background: var(--faint); transition: transform .15s }\n.ui-toggle.switch input:checked + i { background: var(--primary); border-color: var(--primary) }\n.ui-toggle.switch input:checked + i::after { transform: translateX(18px) scale(1.28); background: var(--on-primary) }\n.ui-toggle:has(:focus-visible) { outline: 2px solid var(--primary); outline-offset: 1px; border-radius: 6px }\n.ui-toggle.off { opacity: .45; cursor: default }\n\n.ui-slider { accent-color: var(--primary); cursor: pointer; color-scheme: var(--scheme) }\n\n.ui-progress { overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--primary) 25%, var(--surface)) }\n.ui-progress i { display: block; height: 100%; border-radius: inherit; background: var(--primary) }\n.ui-progress.waits i { width: 40% !important; animation: ui-waits 1.2s linear infinite }\n@keyframes ui-waits { from { transform: translateX(-100%) } to { transform: translateX(250%) } }\n\n.ui-spinner { border-radius: 50%; border: max(2px, 3px) solid color-mix(in srgb, var(--primary) 25%, var(--surface)); border-top-color: var(--primary); animation: ui-turns 1s linear infinite }\n@keyframes ui-turns { to { transform: rotate(1turn) } }\n\n.ui-ring { display: grid; place-items: center; container-type: size; font-weight: 600 }\n.ui-ring::before { content: \"\"; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--primary) var(--part, 0%), color-mix(in srgb, var(--primary) 20%, var(--surface)) 0); mask: radial-gradient(closest-side, transparent 77%, #000 79%) }\n.ui-ring span { font-size: 25cqh } @container (max-height: 39px) { .ui-ring span { display: none } }\n.ui-skeleton { border-radius: 8px; background: color-mix(in srgb, var(--ink) 12%, var(--surface)); animation: ui-waits-for 1.5s ease-in-out infinite alternate }\n@keyframes ui-waits-for { to { opacity: .5 } }\n.ui-image { object-fit: contain; pointer-events: none }\n.ui-icon { display: flex; align-items: center; justify-content: center; pointer-events: none }\n.ui-glyph { flex: none; display: inline-block; width: 100%; height: 100%; font-size: 100cqmin; line-height: 1; font-weight: 400; font-style: normal; letter-spacing: normal; text-transform: none; white-space: nowrap; overflow: hidden; direction: ltr; font-feature-settings: \"liga\"; -webkit-font-smoothing: antialiased; pointer-events: none }\n.ui-icon { container-type: size } .ui-icon > :is(svg, .ui-glyph) { width: 100cqmin; height: 100cqmin }\n.ui-divider { background: color-mix(in srgb, var(--outline) 60%, var(--surface)) }\n.ui-grip { cursor: col-resize; touch-action: none; background: linear-gradient(var(--outline), var(--outline)) center/1px 100% no-repeat }\n.ui-grip:hover { background: linear-gradient(var(--primary), var(--primary)) center/3px 100% no-repeat }\n.ui-grip.flat { cursor: row-resize; background: linear-gradient(var(--outline), var(--outline)) center/100% 1px no-repeat } .ui-grip.flat:hover { background: linear-gradient(var(--primary), var(--primary)) center/100% 3px no-repeat }\n.ui-canvas { touch-action: none }\n.ui-web { border: 0; background: #fff }\n\n.ui-scroll, .ui-list { overflow: hidden auto; scrollbar-width: thin; scrollbar-color: var(--outline) transparent; overscroll-behavior: contain; -webkit-overflow-scrolling: touch }\n.ui-scroll > .ui-inside { position: relative; overflow: hidden }\n.ui-scroll.flat { overflow: auto hidden }\n.ui-list > .ui-inside { position: sticky; top: 0; height: 0 }\n\n.ui-markdown { overflow: hidden; overflow-wrap: break-word }\n.ui-window .ui-markdown { user-select: text; -webkit-user-select: text }\n.ui-markdown > :first-child { margin-top: 0 } .ui-markdown > :last-child { margin-bottom: 0 }\n.ui-markdown :is(p, ul, ol, pre, table, blockquote) { margin: 0 0 10px } .ui-markdown :is(h1, h2, h3, h4, h5, h6) { margin: 14px 0 6px; line-height: 1.25 }\n.ui-markdown :is(ul, ol) { padding-left: 24px }\n.ui-markdown a { color: var(--primary) }\n.ui-markdown :is(code, pre) { font-family: ui-monospace, monospace; font-size: .93em; background: var(--raised); border-radius: 4px; padding: 1px 4px }\n.ui-markdown pre { padding: 8px 10px; white-space: pre-wrap } .ui-markdown pre code { padding: 0 }\n.ui-markdown blockquote { padding-left: 12px; border-left: 3px solid var(--outline); color: var(--faint) }\n.ui-markdown table { border-collapse: collapse } .ui-markdown :is(td, th) { border: 1px solid var(--outline); padding: 4px 9px; text-align: left }\n\n.ui-menu { position: fixed; z-index: 2147483000; max-height: 80vh; overflow: auto; padding: 4px; border-radius: 8px; background: var(--raised); color: var(--ink); box-shadow: 0 6px 24px #0004, 0 0 0 1px var(--outline); font: 14px var(--font, system-ui, sans-serif) }\n.ui-menu button { display: block; width: 100%; padding: 8px 24px 8px 14px; border: 0; border-radius: 4px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; white-space: nowrap }\n.ui-menu :is(button:hover, button:focus) { background: var(--primary); color: var(--on-primary); outline: none }\n.ui-menu hr { height: 1px; margin: 4px 8px; border: 0; background: var(--outline) }\n.ui-notice { position: absolute; z-index: 2147483000; left: 50%; bottom: 24px; transform: translateX(-50%); max-width: 90%; padding: 10px 16px; border-radius: 8px; background: var(--ink); color: var(--surface); pointer-events: none }\n.ui-measure { position: fixed; left: -99999px; top: 0; visibility: hidden; width: max-content; font: 400 14px/1.36 var(--font, system-ui, \"Noto Sans\", \"Segoe UI\", Roboto, sans-serif) }\n@media (prefers-reduced-motion: reduce) { .ui-window *, .ui-frame { transition: none !important } [data-enter], .ui-frame { animation: none !important } }\n.ui-code { font-family: \"JetBrains Mono\", ui-monospace, monospace; font-size: .92em; overflow-wrap: anywhere }\n.ui-link { pointer-events: auto; cursor: pointer; text-decoration: none; border-bottom: 1px solid color-mix(in srgb, currentColor 45%, transparent) } .ui-link:hover { border-bottom-color: currentColor } .ui-link:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 3px }\n"]));
        document.getElementById("carla-lines")?.remove();
        document.body.append(measure);
        matchMedia("(prefers-color-scheme: dark)").addEventListener("change", schedule);
    },
    ui_wake_file: () => -1,
    // Nobody can wait in a page: `main` stops here, with all that it has, and the events go on
    ui_run() { settle(); throw new carla.Unwind(); },
    ui_quit() { for (const w of [...windows]) close_window(w); },
    ui_end: settle,
    ui_settle: settle,
    ui_schedule: schedule,
    ui_call: (make_it, who) => carla.call(make_it, who),
    ui_call_item: (make_it, who, i) => carla.call(make_it, who, i),
    ui_is_dark: () => matchMedia("(prefers-color-scheme: dark)").matches,
    ui_theme(at) {
        const list = [], series = [];
        for (let i = 0; i < 8; i++) series.push(color_of(carla.look().getBigInt64(at + (11 + i) * 8, true)));
        for (let i = 0; i < 8; i++) list.push(color_of(carla.look().getBigInt64(at + i * 8, true)));
        const [primary, on_primary, surface, raised, ink, faint, outline, danger] = list;
        theme = { primary, on_primary, surface, raised, ink, faint, outline, danger };
        const root = document.documentElement.style;
        for (const [name, value] of Object.entries(theme)) root.setProperty("--" + name.replace("_", "-"), value);
        theme.series = series;
        const part = (c, a) => c.replace(/[^,]+\)$/, a + ")");
        root.setProperty("--veil", part(ink, .06)); root.setProperty("--veil-more", part(ink, .13));
        const [r, g, b] = surface.match(/\d+/g).map(Number);
        root.setProperty("--scheme", r + g + b < 384 ? "dark" : "light");
        globalThis.carla_android?.colors(r << 16 | g << 8 | b, r + g + b < 384);        // the bars of the phone (android/App.java)
        root.setProperty("--check", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${SVG}" viewBox="0 0 14 14"><path d="M2.5 7.2 6 10.8 12 3.6" fill="none" stroke="${on_primary}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}")`);
        for (const one of all.values()) if (one.kind === K.CHART || one.kind === K.CANVAS) dirty.add(one);
    },

    ui_window: (node, title, w, h) => open_window(node, text(title), w, h).id,
    ui_show() {},
    ui_close(id) { const one = known(id); if (one) close_window(one); },
    ui_title(id, title) { const one = known(id); if (!one) return; if (one.name) one.name.textContent = text(title); else document.title = text(title); },
    ui_width: id => size_of_window(known(id))[0],
    ui_height: id => size_of_window(known(id))[1],
    ui_resize(id, w, h) { const e = known(id).el; known(id).room = null; Object.assign(e.style, { width: w + "px", height: h + "px", right: "auto", bottom: "auto" }); const one = known(id); if (one.frame) { put_frame(one, one.at[0], one.at[1], w, h + bar_of(one)); if (location.hash !== "#sized") Object.assign(e.style, { width: "", height: "" }); else e.style.flex = "none"; } send(one, EV.LAYOUT); settle(); },
    ui_font: name => font_number(text(name)),
    ui_font_round: () => fonts.round,
    ui_app_font(number) { if (number === fonts.app) return; fonts.app = number; document.documentElement.style.setProperty("--font", font_stack(number)); sizes.clear(); fonts.round++; schedule(); },
    ui_fonts_from(base) { fonts.base = text(base).replace(/\/+$/, ""); if (fonts.base && !/^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(fonts.base + "/")) { console.warn("the fonts only come from https"); fonts.base = ""; } },
    ui_icon_set(set) {
        if (icon_set === set) return;
        icon_set = set;
        for (const one of all.values()) if (one.icon) { if (one.kind === K.ICON) one.el.replaceChildren(icon(one.icon, 0, one.shape)); else face(one); }
    },
    ui_front: () => front()?.node ?? 0,
    ui_windows_like(which) { document.documentElement.classList.toggle("ui-mac", which === 1); },
    ui_window_set(id, what, a, b) {
        const one = known(id), framed = !!one.frame;
        if (what === 0) one.least = [a, b];
        if (what === 1) one.most = [a, b];
        if (what === 2) set_state(one, a);
        if (what === 3 && framed) put_frame(one, a, b, one.at[2], one.at[3]);
        if (what === 4 && framed) put_frame(one, (innerWidth - one.at[2]) / 2, (innerHeight - one.at[3]) / 2, one.at[2], one.at[3]);
        if (what === 5) { one.top = !!a && framed; stack(); }
        if (what === 8 && framed) { if (one.state === 2) set_state(one, 0); to_front(one); }
        if (what === 6) one.asks = !!a;
        one.room = null;
        if (what === 7) { if (a === 4) a = 3; one.kind_ = a; if (framed) { one.frame.classList.add(["", "dialog", "tool", "frameless"][a]); if (a === 3) put_frame(one, one.at[0], one.at[1], one.at[2], one.at[3] - 38); stack(); } }
    },
    ui_window_get: (id, what) => what === 0 ? known(id).state : 0,
    ui_modal(id, panel, layers) {
        const one = known(id), now = panel ? known(panel).el : null, had = document.activeElement;
        one.layers = layers;
        if ((one.panel ?? null) === now) return;
        if (!one.panel) one.before = had;
        one.panel = now;
        if (now) { if (!now.contains(had)) { now.tabIndex = -1; now.focus({ preventScroll: true }); } }
        else { if (one.before?.isConnected && one.before !== document.body) one.before.focus({ preventScroll: true }); one.before = null; }
    },
    ui_origin(id, at) {
        const e = known(id).el, base = e.closest(".ui-window").getBoundingClientRect(), area = e.getBoundingClientRect();
        carla.look().setBigInt64(at, BigInt(Math.round(area.left - base.left)), true); carla.look().setBigInt64(at + 8, BigInt(Math.round(area.top - base.top)), true);
    },
    ui_enter(id, how, ms) { const one = known(id); one.enters = ms; one.el.dataset.enter = ENTER[how]; one.el.style.setProperty("--ms", ms + "ms"); },
    ui_gradient(id, to, down) {
        const one = known(id), s = one.el.style, key = [to, down, one.fill, one.color].join();
        if (one.gradient === key) return;
        one.gradient = key;
        if (one.kind === K.TEXT) { s.backgroundImage = to < 0 ? "" : `linear-gradient(to right, ${color_of(one.color)}, ${color_of(to)})`; s.backgroundClip = to < 0 ? "" : "text"; s.webkitTextFillColor = to < 0 ? "" : "transparent"; return; }
        s.backdropFilter = to >= 0 && down === 20 ? "blur(14px) saturate(1.6)" : ""; s.boxShadow = to >= 0 && down === 20 ? "inset 0 1px 1px #fffb, inset 0 -1px 1px #fff5, 0 4px 18px #0002" : s.boxShadow;
        if (to >= 0 && down === 20) { s.backgroundImage = "linear-gradient(#fff6, #fff1 40%, transparent 80%, #fff3)"; return; }
        if (to >= 0 && down === 21) { s.backgroundImage = `radial-gradient(circle at 0 0, color-mix(in srgb, ${color_of(to)} 45%, transparent), transparent 60%), radial-gradient(circle at 100% 100%, color-mix(in srgb, hue-rotate(${color_of(to)}) 40%, transparent), transparent 60%)`.replace(/hue-rotate\((.*?)\) 40%/, "$1 40%"); return; }
        // the numbers of `Anchor`
        if (to >= 0 && down >= 10) { s.backgroundImage = `radial-gradient(circle 800px at ${["center", "top", "bottom", "left", "right", "top left", "top right", "bottom left", "bottom right"][down - 10]}, ${color_of(to)}, transparent)`; return; }
        one.fade = to; one.el.style.backgroundImage = to < 0 ? "" : `linear-gradient(${down ? "to bottom" : "to right"}, ${color_of(one.fill)}, ${color_of(to)})`; },
    ui_hears(id, what, lines) { const one = known(id); one.hears = what; one.lines = text(lines).split("\n"); },
    ui_shape(id, shape) {
        const one = known(id);
        one.shape = shape;
        one.from_right = shape === 2 && !!one.inside;
        if (one.kind === K.ICON) { if (one.icon) one.el.replaceChildren(icon(one.icon, 0, shape)); }
        else if (one.kind === K.BUTTON || one.kind === K.MENU) { if (one.icon) face(one); }
        else if (one.kind === K.IMAGE) one.el.style.objectFit = ["contain", "cover", "fill"][shape];
        else if (one.kind !== K.FIELD) one.el.classList.toggle("flat", !!shape);
    },
    ui_drag(id) { const one = known(id), window_ = known(one.el.closest(".ui-window").ui.id); one.el.classList.add("drags"); moves(window_, one.el); },
    ui_call_cell: (make_it, who, row, column) => carla.call(make_it, who, row, column),
    ui_freeze(id, on) { if (!on) paint_all(); },
    ui_shortcut(id, keys, call, who) {
        const parts = text(keys).toLowerCase().replace(/\+\+$/, "+plus").split("+"), last = parts.pop();
        known(id).shortcuts.push({ key: last === "plus" ? "+" : KEYS[last] ?? last, ctrl: parts.includes("ctrl"), alt: parts.includes("alt"), shift: parts.includes("shift"), call, who });
    },
    ui_timer(ms, again, call, who) { const go = () => dispatch(EV.CALL, who, 0, null, call); if (again) setInterval(go, ms); else setTimeout(go, ms); },

    ui_make(kind, parent) {
        const one = { kind, node: 0 };
        (make[kind] ?? make[K.DIVIDER])(one);
        register(one);
        one.el.classList.add("ui");
        known(parent).el.append(one.el);
        return one.id;
    },
    ui_drop(id) { const one = known(id); if (!one) return; if (menu && one.el.contains(menu.one.el)) close_menu(); drop(one); },
    ui_inside: id => known(id).inside?.id ?? id,
    ui_bind(id, node) { known(id).node = node; },
    // They come in their order. An element that moves in the page loses the focus and its place, so only who is out of the order moves
    ui_raise(id) {
        const e = known(id).el, parent = e.parentNode, order = parent.ui_order ??= { round: -1, last: null, z: 0 };
        if (order.round !== round) { order.round = round; order.last = null; order.z = 0; }
        e.style.zIndex = ++order.z;
        if (e.previousElementSibling !== order.last && !e.contains(document.activeElement) && !e.querySelector("iframe") && e.tagName !== "IFRAME") { const next = order.last ? order.last.nextSibling : parent.firstChild; if (parent.moveBefore && e.isConnected) parent.moveBefore(e, next); else parent.insertBefore(e, next); }
        order.last = e;
    },
    ui_place(id, x, y, w, h) {
        const one = known(id), s = one.el.style;
        if (one.el.hidden) one.el.hidden = false;
        if (one.x !== x) s.left = (one.x = x) + "px";
        if (one.y !== y) s.top = (one.y = y) + "px";
        if (one.w !== w || one.h !== h) { s.width = Math.max(0, one.w = w) + "px"; s.height = Math.max(0, one.h = h) + "px"; if (one.kind === K.CANVAS || one.kind === K.CHART) dirty.add(one); }
        if (one.ms > 0 && !one.moves) moves_on(one);
    },
    ui_inside_size(id, w, h) {
        const one = known(id);
        if (one.kind === K.LIST) { one.high = h; one.shown = Math.min(h, LONGEST); one.el.lastChild.style.height = one.shown + "px"; }
        else if (one.inside) { one.inside.el.style.width = w + "px"; one.inside.el.style.height = h + "px"; if (one.from_right && one.wide !== w) { one.wide = w; requestAnimationFrame(() => one.el.scrollLeft = w); } }
    },
    ui_hide(id, on) {
        const one = known(id);
        if (one.el.hidden === !!on) return;
        if (on && one.el.contains(document.activeElement)) document.activeElement.blur();
        one.el.hidden = !!on;
    },
    ui_focus(id) { focus(known(id)); },
    ui_focus_on(words) { const one = find(text(words)); if (one) focus(one); return !!one; },
    ui_reveal(id) { known(id).el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); },
    ui_has_keys: id => document.activeElement === known(id).el,
    ui_has_focus: words => { const one = find(text(words)); return !!one && document.activeElement === one.el; },

    ui_text(id, words, size, weight, color, side, look, marks) {
        const one = known(id), now = text(words), other = (one.marks ?? 0) !== marks;
        let changed = false;
        one.marks = marks;
        if (other) { one.el.style.fontFamily = family_of(marks); one.el.style.lineHeight = leading_of(marks); changed = true; }
        changed = text_changed(one, now, size, weight) || changed;
        if (one.kind === K.TEXT || one.kind === K.MARKDOWN) {
            if (changed) { if (one.kind === K.MARKDOWN) one.el.innerHTML = markdown(now); else if (marks & 64) one.el.replaceChildren(...rich(now)); else one.el.textContent = now; }
            if (one.color !== color) { one.color = color; one.el.style.color = color < 0 ? "" : color_of(color); }
            turn(one, side, now); if (one.side !== side) { one.side = side; one.el.style.textAlign = ["left", "center", "right"][side % 3]; }
            if (other) { ["picks", "one-line", "italic", "underline", "strike", "mono"].forEach((name, i) => one.el.classList.toggle(name, !!(marks >> i & 1))); changed = true; }
        } else if (one.input) { if (changed) one.words.textContent = now; one.el.dir = side > 2 ? "rtl" : ""; }
        else {
            if (one.look !== look) { one.el.classList.remove(LOOKS[one.look]); one.el.classList.add(LOOKS[look]); one.look = look; changed = true; }
            if (changed) face(one);
            one.el.dir = side > 2 ? "rtl" : "";
        }
        return changed;
    },
    ui_icon(id, name, color) {
        const one = known(id), now = text(name);
        const other = (one.icon ?? "") !== now;
        one.icon = now;
        if (one.kind === K.ICON) { if (other) one.el.replaceChildren(icon(now, 0, one.shape)); if (one.color !== color) { one.color = color; one.el.style.color = color < 0 ? "" : color_of(color); } return false; }
        if (other) face(one);
        return other;
    },
    ui_box(id, fill, radius, border, line, shadow, taps, ms, slides) {
        const one = known(id), s = one.el.style;
        if (one.kind === K.IMAGE) { s.borderRadius = radius + "px"; return; }
        if (one.fill !== fill) { one.fill = fill; s.backgroundColor = fill < 0 ? "transparent" : hex_of(fill); }
        if (one.radius !== radius) { one.radius = radius; s.borderRadius = radius + "px"; }
        const edge = line <= 0 ? "" : border < 0 ? theme.outline : hex_of(border);
        if (one.edge !== edge || one.line !== line || one.shadow !== shadow) {
            one.edge = edge; one.line = line; one.shadow = shadow;
            const parts = [];
            if (line > 0) parts.push(`inset 0 0 0 ${line}px ${edge}`);
            if (shadow > 0) parts.push(`0 ${shadow}px ${shadow * 3}px rgba(0,0,0,.18)`);
            s.boxShadow = parts.join(",");
        }
        if (one.ms !== ms || one.slides !== slides) { one.ms = ms; one.slides = slides; s.transition = ""; one.moves = false; if (one.w !== undefined) moves_on(one); }
        one.blocks = taps === 2;
        if (one.taps !== (taps === 1)) {
            one.taps = taps === 1;
            one.el.classList.toggle("taps", one.taps);
            if (one.taps) { one.el.tabIndex = 0; one.el.setAttribute("role", "button"); } else { one.el.removeAttribute("tabindex"); one.el.removeAttribute("role"); }
        }
    },
    ui_state(id, enabled, tip) {
        const one = known(id), help = text(tip), off = !enabled;
        if ((one.off ?? false) !== off) {
            one.off = off;
            if (one.input) { one.input.disabled = off; one.el.classList.toggle("off", off); }
            else if ("disabled" in one.el) one.el.disabled = off;
            else one.el.inert = off;
        }
        if ((one.tip ?? "") !== help) { one.tip = help; if (help) one.el.title = help; else one.el.removeAttribute("title"); if (one.kind === K.BUTTON || one.kind === K.MENU) one.el.setAttribute("aria-label", one.words_ || help || label_of(one.icon)); }
    },
    ui_field(id, words, hint, secret) {
        const { el, kind } = known(id), now = text(words), help = text(hint);
        if (el.value !== now && (kind !== K.DATE || /^\d{4,}-\d\d-\d\d$/.test(now)) && (kind !== K.TIME || /^\d\d:\d\d$/.test(now))) {
            const at = document.activeElement === el && kind !== K.DATE && kind !== K.TIME ? el.selectionStart : null;
            el.value = now;
            if (at !== null) el.setSelectionRange(Math.min(at, now.length), Math.min(at, now.length));
        }
        if (kind === K.DATE || kind === K.TIME) return;
        if (kind === K.FIELD || kind === K.AREA) el.dir = RIGHT.test(now || help) ? "rtl" : "";
        if (el.placeholder !== help) { el.placeholder = help; el.setAttribute("aria-label", help); }
        if (kind === K.FIELD) { const type = secret ? "password" : "text"; if (el.type !== type) el.type = type; }
    },
    ui_value(id, value, low, high) {
        const one = known(id);
        if (one.input) one.input.checked = !!value;
        else if (one.kind === K.SLIDER) { one.el.min = low; one.el.max = high; if (one.el.valueAsNumber !== value) one.el.value = value; }
        else if (one.kind === K.NUMBER) {
            const v = Math.min(high, Math.max(low, value));
            if (one.least !== low || one.most !== high) { one.el.min = one.least = low; one.el.max = one.most = high; }
            if (one.value !== v) { one.value = v; if (one.el.valueAsNumber !== v) one.el.value = v; }
        }
        else if (one.kind === K.PROGRESS) { if (one.value === value) return; one.value = value; one.el.classList.toggle("waits", value < 0); one.el.firstChild.style.width = Math.min(100, Math.max(0, value)) + "%"; if (value < 0) one.el.removeAttribute("aria-valuenow"); else one.el.setAttribute("aria-valuenow", value); }
        else if (one.kind === K.RING) { const part = Math.min(100, Math.max(0, value)); if (one.value !== part) { one.value = part; one.el.style.setProperty("--part", part + "%"); one.el.setAttribute("aria-valuenow", part); one.el.firstChild.textContent = part + "%"; } }
        else if (one.kind === K.DROPDOWN && one.el.selectedIndex !== value) one.el.selectedIndex = value;
    },
    ui_options(id, lines) {
        const one = known(id), now = text(lines);
        if (one.lines_ === now) return false;
        one.lines_ = now; one.lines = now.split("\n");
        if (one.kind === K.MENU) return false;
        one.el.replaceChildren(...one.lines.map(l => new Option(l)));
        return true;
    },
    ui_image(id, path) {
        const one = known(id), now = text(path);
        if (one.path !== now) { one.path = now; one.el.src = now; return true; }
        const fresh = !!one.fresh;
        one.fresh = false;
        return fresh;
    },
    ui_chart(id, at, count, bars) {
        const one = known(id), values = [];
        for (let i = 0; i < count; i++) values.push(Number(carla.look().getBigInt64(at + i * 8, true)));
        if (one.bars !== bars || values.join() !== one.values?.join()) { one.values = values; one.bars = bars; dirty.add(one); }
    },
    ui_scrolled(id) { const { el, high, shown } = known(id); if (!high || high === shown) return Math.round(el.scrollTop); const room = shown - el.clientHeight; return Math.round(el.scrollTop / room * (high - el.clientHeight)); },
    ui_scroll_to(id, to) {
        const one = known(id), e = one.el;
        e.scrollTop = one.high && one.high !== one.shown ? to / (one.high - e.clientHeight) * (one.shown - e.clientHeight) : to;
        if (one.kind === K.LIST) schedule();
    },
    ui_repaint(id) { dirty.add(known(id)); },
    ui_measure(id, room, w_at, h_at) {
        const one = known(id);
        let w = 240, h = 160;
        room = Math.min(room, 1000000);
        const line = () => size_of(one, 1000000);
        switch (one.kind) {
            case K.TEXT: case K.MARKDOWN: [w, h] = size_of(one, one.marks & 2 ? 1000000 : room); break;
            case K.RING: w = h = 56; break;
            case K.SKELETON: h = 16; break;
            case K.BUTTON: case K.MENU: if (one.words_) { const [a, b] = line(); w = Math.max(40, a + (one.look === 2 ? 24 : 40) + (one.icon ? 24 : 0)); h = b + 20; } else w = h = 38; break;
            case K.CHECK: case K.RADIO: case K.SWITCH: {
                const mark = one.kind === K.SWITCH ? 46 : 20;
                if (one.words_) { const [a, b] = size_of(one, room - mark - 13); w = a + mark + 13; h = Math.max(28, b + 8); } else { w = mark + 2; h = 28; }
                break;
            }
            case K.FIELD: h = 38; break;
            case K.NUMBER: case K.DATE: case K.TIME: w = 150; h = 38; break;
            case K.AREA: h = 120; break;
            case K.DROPDOWN: w = Math.max(80, ...one.lines.map(l => size_of({ kind: K.TEXT, words_: l }, 1000000)[0] + 46)); h = 40; break;
            case K.SLIDER: h = 32; break;
            case K.PROGRESS: h = 6; break;
            case K.IMAGE: { const e = one.el; w = e.naturalWidth || 48; h = e.naturalHeight || 48; if (w > room) { h = Math.round(h * room / w); w = room; } break; }
            case K.ICON: w = h = 24; break;
            case K.SPINNER: w = h = 32; break;
            case K.CHART: h = 140; break;
            case K.GRIP: [w, h] = one.shape ? [40, 7] : [7, 40]; break;
            case K.DIVIDER: h = 1; break;
            case K.WEB: w = 640; h = 480; break;
        }
        carla.look().setBigInt64(w_at, BigInt(Math.min(w, room)), true);
        carla.look().setBigInt64(h_at, BigInt(h), true);
    },

    ui_notice(words) {
        const w = front();
        if (!w) return;
        document.querySelector(".ui-notice")?.remove();
        const line = element("div", "ui-notice", [text(words)]);
        line.setAttribute("role", "status");
        w.el.append(line);
        setTimeout(() => line.remove(), 3000);
    },
    ui_message(title, words) { alert([text(title), text(words)].filter(Boolean).join("\n\n")); },
    ui_ask: (title, words) => confirm([text(title), text(words)].filter(Boolean).join("\n\n")),
    ui_open_folder: () => carla.lend(""),
    ui_open_file: () => carla.lend(""),         // a page can't wait for somebody to choose, and doesn't have the disk
    ui_save_file: () => carla.lend(""),
    ui_clipboard: () => carla.lend(copied),
    ui_set_clipboard(words) { copied = text(words); navigator.clipboard?.writeText(copied).catch(() => {}); },
    ui_open_out(url) { const to = text(url); if (/^(https?|mailto|tel):/i.test(to)) open(to, "_blank", "noopener"); },
    ui_here: () => carla.lend(place),
    ui_go(to, how) { go(text(to), how); },
    ui_go_back() { if (has_address) history.back(); else if (visited.length) { place = visited.pop(); tell_place(); } },
    ui_on_go(call, who) { told = { call, who }; },
    ui_data_folder: name => carla.lend(text(name)),
    ui_web(id, what, number, words) { known(id).act?.(what, number, text(words)); },
    ui_web_name() {}, ui_web_set() {}, ui_scale() {}, ui_restart() { location.reload(); },
    ui_has_web: () => true,

    ui_draw_box(x, y, w, h, radius, color) { if (!pen) return; pen.fillStyle = color_of(color); pen.beginPath(); pen.roundRect(x, y, w, h, radius); pen.fill(); },
    ui_draw_line(x, y, to_x, to_y, line, color) { if (!pen) return; pen.strokeStyle = color_of(color); pen.lineWidth = line; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(to_x, to_y); pen.stroke(); },
    ui_draw_circle(x, y, radius, line, color) { if (!pen) return; pen.beginPath(); pen.arc(x, y, radius, 0, 2 * Math.PI); if (line) { pen.strokeStyle = color_of(color); pen.lineWidth = line; pen.stroke(); } else { pen.fillStyle = color_of(color); pen.fill(); } },
    ui_draw_text(x, y, words, size, color) { if (!pen) return; pen.fillStyle = color_of(color); pen.font = `${size > 0 ? size : 14}px ${font_stack(fonts.app)}`; pen.textBaseline = "top"; pen.fillText(text(words), x, y); },

    ui_has: words => { const wanted = text(words); return document.querySelector(".ui-notice")?.textContent === wanted || !!find(wanted); },
    ui_tap: words => functions.ui_tap_with(words, 0),
    // 0 a tap, 1 two of them, 2 the other button of the mouse, 3 only over it
    ui_tap_with(words, how) {
        const wanted = text(words);
        if (menu) { const item = [...menu.list.querySelectorAll("button")].find(b => b.textContent === wanted); if (item) { item.click(); settle(); } return !!item; }
        const one = find(wanted);
        if (!one) return false;
        // on what is there for the mouse, that isn't always the one that was found
        const area = (one.input ? one.el.querySelector("i") : one.el).getBoundingClientRect(), x = area.left + area.width / 2, y = area.top + area.height / 2;
        const target = document.elementFromPoint(x, y);
        if (!target) return false;
        if (how === 3) { for (let e = target; e; e = e.parentElement) e.dispatchEvent(new MouseEvent("mouseenter", { clientX: x, clientY: y })); settle(); return true; }
        if (how === 2) { target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y })); settle(); return !!menu; }
        for (const kind of ["pointerdown", "pointerup"]) target.dispatchEvent(new PointerEvent(kind, { bubbles: true, clientX: x, clientY: y, buttons: kind === "pointerdown" ? 1 : 0 }));
        const real = target.closest("svg")?.parentElement ?? target;     // a drawing has no click()
        if (!real.closest("button:disabled")) real.click();
        if (how === 1) { real.click(); real.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: x, clientY: y })); }
        settle();
        return true;
    },
    ui_press(keys) {
        const parts = text(keys).toLowerCase().split("+"), last = parts.pop(), name = { esc: "Escape", enter: "Enter", tab: "Tab" }[last] ?? KEYS[last] ?? last;
        const inside = front()?.el.contains(document.activeElement) ? document.activeElement : front()?.el ?? document.body;
        inside.dispatchEvent(new KeyboardEvent("keydown", { key: name, ctrlKey: parts.includes("ctrl"), altKey: parts.includes("alt"), shiftKey: parts.includes("shift"), bubbles: true, cancelable: true }));
        settle();
        return true;
    },
    ui_type(words, keys) {
        const one = find(text(words));
        if (!one) return false;
        const e = one.el, given = text(keys);
        focus(one);
        let first = true;
        for (const key of given) {
            if (!e.isConnected) return false;
            if (key === "\n" && one.kind !== K.AREA) { e.dispatchEvent(new Event("change", { bubbles: true })); e.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); }
            else { e.value = first ? key : e.value + key; e.dispatchEvent(new Event("input", { bubbles: true })); }
            first = false;
            settle();
        }
        if (one.kind === K.NUMBER) { e.dispatchEvent(new Event("change", { bubbles: true })); settle(); }
        return true;
    },
    ui_where(words, at) {
        const one = find(text(words));
        if (!one) return false;
        const area = one.el.getBoundingClientRect(), base = windows.find(w => w.el.contains(one.el)).el.getBoundingClientRect();
        [area.left - base.left, area.top - base.top, area.width, area.height].forEach((v, i) => carla.look().setBigInt64(at + i * 8, BigInt(Math.round(v)), true));
        return true;
    },
    ui_count: () => [...all.values()].filter(o => !o.part).length,
    ui_picture: () => false,
};
let copied = "", round = 0;
addEventListener("copy", () => { copied = String(getSelection()); });
function focus(one) { one.el.focus({ preventScroll: true }); if (one.shape) schedule(); if (one.el.select && one.kind !== K.DATE) try { one.el.select(); } catch { /* not of this kind */ } }
// The inside of a button
// The letters of Hebrew and Arabic. A text without them, as a code or an address, goes from left to right anywhere
const RIGHT = /[\u0590-\u08ff\ufb1d-\ufefc]/;
function turn(one, side, now) {
    const right = side > 2 && RIGHT.test(now);
    if ((one.right ?? false) !== right) { one.right = right; one.el.classList.toggle("right", right); }
}
function face(one) {
    const { el, words_, icon: name } = one;
    el.replaceChildren(...[name ? icon(name, 18, one.shape) : null, words_ ? words_ : null].filter(Boolean));
    el.classList.toggle("only-icon", !words_);
    el.setAttribute("aria-label", words_ || one.tip || label_of(name));
}
// The first place isn't a movement
function moves_on(one) { if (one.ms > 0) { one.el.getBoundingClientRect(); one.moves = true; one.el.style.transition = [...(one.slides ? ["left", "top"] : []), "width", "height", "background-color", "border-radius"].map(p => `${p} ${one.ms}ms ease`).join(","); } }
// One that appeared little by little goes the same way. Nothing in it is of the app anymore
function drop(one) {
    const e = one.el, ms = one.enters && seen(e) ? one.enters : 0;
    const had = e.contains(document.activeElement);
    forget(e);
    if (had) document.activeElement.blur();
    if (!ms) { e.remove(); return; }
    for (const each of [e, ...e.querySelectorAll(".ui")]) each.ui = null;
    e.inert = true; e.classList.add("ui-leaves"); leaving.add(e);
    setTimeout(() => { e.remove(); leaving.delete(e); }, ms);
}
const freeze = functions.ui_freeze;
functions.ui_freeze = (id, on) => { if (on) round++; freeze(id, on); };

// An `int` comes as a BigInt, and has to go back as one. All the numbers here fit in 53 bits, except the ones that already are a BigInt
const given = {};
const back = r => r === undefined ? 0n : typeof r === "bigint" ? r : BigInt(Math.trunc(Number(r)) || 0);
// without a list for each call: there are some for each widget, in each build
for (const [name, f] of Object.entries(functions)) given[name] =
    f.length === 0 ? () => back(f()) : f.length === 1 ? a => back(f(Number(a))) : f.length === 2 ? (a, b) => back(f(Number(a), Number(b))) : f.length === 3 ? (a, b, c) => back(f(Number(a), Number(b), Number(c)))
    : f.length === 5 ? (a, b, c, d, e) => back(f(Number(a), Number(b), Number(c), Number(d), Number(e))) : (...list) => back(f(...list.map(Number)));
carla.give(given);
})();
