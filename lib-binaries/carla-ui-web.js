// The bridge between Carla and a page: what lib/ui.cpp is for Qt, with the same functions. Each widget is an element of
// HTML, and ui.css has how they look. The tree, what changed in it and where each one goes are in ../../include.h.crl.
(() => {
"use strict";
const K = { BOX: 10, TEXT: 11, BUTTON: 12, FIELD: 13, AREA: 14, CHECK: 15, SWITCH: 16, RADIO: 17, SLIDER: 18, DROPDOWN: 19, PROGRESS: 20, IMAGE: 21, CANVAS: 22,
    SCROLL: 23, DIVIDER: 24, LIST: 25, MENU: 26, ICON: 27, NUMBER: 28, DATE: 29, MARKDOWN: 30, SPINNER: 31, CHART: 32, GRIP: 33, WEB: 34 };
const EV = { BUILD: 0, LAYOUT: 1, TAP: 2, CHANGE: 3, SUBMIT: 4, CALL: 5, PAINT: 6, CLOSE: 7, SCROLLED: 8 };
const LOOKS = ["filled", "outlined", "flat", "tonal", "danger"];
const LONGEST = 16000000;               // no browser goes much further than this with the height of an element

let dispatcher = 0, context = 0, pending = false, quiet = false, pen = null;
let theme = {};
const text = at => carla.text(BigInt(at));
const css = color => { const c = color >>> 0; return `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${(c >>> 24) / 255})`; };
const color_of = value => css(Number(BigInt.asUintN(32, BigInt(value))));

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

const ICONS = {"back": "M 19 12 L 5 12 M 11 6 L 5 12 L 11 18", "forward": "M 5 12 L 19 12 M 13 6 L 19 12 L 13 18", "up": "M 12 19 L 12 5 M 6 11 L 12 5 L 18 11", "down": "M 12 5 L 12 19 M 6 13 L 12 19 L 18 13", "left": "M 15 5 L 8 12 L 15 19", "right": "M 9 5 L 16 12 L 9 19", "open": "M 5 9 L 12 16 L 19 9", "shut": "M 5 15 L 12 8 L 19 15", "reload": "A 12 12 7.5 40 285 M 18.5 3 L 18.2 7.6 L 13.6 7.3", "close": "M 6 6 L 18 18 M 18 6 L 6 18", "add": "M 12 5 L 12 19 M 5 12 L 19 12", "remove": "M 5 12 L 19 12", "check": "M 5 13 L 10 18 L 19 7", "home": "M 3.5 11 L 12 4 L 20.5 11 M 6 9.5 L 6 20 L 18 20 L 18 9.5", "search": "O 10.5 10.5 6 M 15 15 L 20 20", "star": "M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5", "star_full": "F M 12 3.5 L 14.6 9.2 L 20.8 9.9 L 16.2 14.1 L 17.5 20.2 L 12 17.1 L 6.5 20.2 L 7.8 14.1 L 3.2 9.9 L 9.4 9.2 L 12 3.5", "menu": "M 4 7 L 20 7 M 4 12 L 20 12 M 4 17 L 20 17", "more": "F O 12 5 1.6 O 12 12 1.6 O 12 19 1.6", "lock": "M 6 11 L 18 11 L 18 20 L 6 20 L 6 11 M 8.5 11 L 8.5 8 A 12 8 3.5 180 -180 L 15.5 11", "warning": "M 12 4 L 21 20 L 3 20 L 12 4 M 12 10 L 12 14.5 M 12 17 L 12 17.2", "info": "O 12 12 8.5 M 12 11 L 12 16 M 12 8 L 12 8.2", "download": "M 12 4 L 12 15 M 7 10.5 L 12 15.5 L 17 10.5 M 5 20 L 19 20", "upload": "M 12 16 L 12 4.5 M 7 9 L 12 4 L 17 9 M 5 20 L 19 20", "trash": "M 4 7 L 20 7 M 9 7 L 9 4 L 15 4 L 15 7 M 6 7 L 7 20 L 17 20 L 18 7 M 10 11 L 10 16 M 14 11 L 14 16", "edit": "M 4 20 L 5 15.5 L 16 4.5 L 19.5 8 L 8.5 19 L 4 20", "clock": "O 12 12 8.5 M 12 7 L 12 12 L 15.5 14", "person": "O 12 8 4 M 4.5 20.5 A 12 20.5 7.5 180 -180", "folder": "M 3 6 L 9.5 6 L 11.5 8.5 L 21 8.5 L 21 19 L 3 19 L 3 6", "file": "M 6 3 L 14 3 L 18.5 7.5 L 18.5 21 L 6 21 L 6 3 M 14 3 L 14 7.5 L 18.5 7.5", "copy": "M 9 8 L 20 8 L 20 20 L 9 20 L 9 8 M 15 8 L 15 4 L 4 4 L 4 16 L 9 16", "play": "F M 7 4.5 L 19 12 L 7 19.5 L 7 4.5", "pause": "F M 6.5 5 L 10 5 L 10 19 L 6.5 19 L 6.5 5 M 14 5 L 17.5 5 L 17.5 19 L 14 19 L 14 5", "sun": "O 12 12 4 M 12 2.5 L 12 5 M 12 19 L 12 21.5 M 2.5 12 L 5 12 M 19 12 L 21.5 12 M 5.3 5.3 L 7 7 M 17 17 L 18.7 18.7 M 18.7 5.3 L 17 7 M 7 17 L 5.3 18.7", "settings": "M 4 7 L 12 7 M 18 7 L 20 7 O 15 7 2.5 M 4 17 L 6 17 M 12 17 L 20 17 O 9 17 2.5", "globe": "O 12 12 8.5 M 3.5 12 L 20.5 12 M 12 3.5 L 8.5 8 L 8.5 16 L 12 20.5 L 15.5 16 L 15.5 8 L 12 3.5"};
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
function icon(name, size) {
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
        one.el.addEventListener("pointerdown", p => { one.el.setPointerCapture(p.pointerId); from = p.clientX; });
        one.el.addEventListener("pointermove", p => { const by = Math.round(p.clientX - from); if (p.buttons && by) { from += by; send(one, EV.CHANGE, by); } });
    },
    [K.WEB]: web_page,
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
function open_menu(one) {
    if (menu?.one === one) { close_menu(); return; }
    close_menu();
    const list = element("div", "ui-menu");
    list.setAttribute("role", "menu");
    (one.lines ?? []).forEach((words, i) => {
        if (words === "-") { list.append(element("hr")); return; }
        const item = element("button", "", [words]);
        item.type = "button"; item.setAttribute("role", "menuitem");
        item.addEventListener("click", () => { close_menu(); send(one, EV.CHANGE, i); });
        list.append(item);
    });
    document.body.append(list);
    const at = one.el.getBoundingClientRect(), size = list.getBoundingClientRect();
    list.style.left = Math.max(4, Math.min(at.left, innerWidth - size.width - 4)) + "px";
    list.style.top = (at.bottom + 4 + size.height > innerHeight && at.top > size.height + 4 ? at.top - size.height - 4 : at.bottom + 4) + "px";
    list.addEventListener("keydown", k => {
        const items = [...list.querySelectorAll("button")], now = items.indexOf(document.activeElement);
        if (k.key === "ArrowDown" || k.key === "ArrowUp") { k.preventDefault(); items[(now + (k.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
        if (k.key === "Escape" || k.key === "Tab") { k.preventDefault(); k.stopPropagation(); close_menu(); }
    });
    menu = { list, one };
    list.querySelector("button")?.focus({ preventScroll: true });
}
addEventListener("pointerdown", p => { if (menu && !menu.list.contains(p.target) && !menu.one.el.contains(p.target)) close_menu(); }, true);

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

const measure = element("div", "ui-measure");
const sizes = new Map();
function size_of(one, room) {
    const words = one.words_ ?? "", key = [one.kind === K.MARKDOWN, one.size ?? 14, one.weight ?? 400, room, words].join("|");
    let found = sizes.get(key);
    if (!found) {
        const test = element("div", one.kind === K.MARKDOWN ? "ui-markdown" : "ui-text");
        Object.assign(test.style, { fontSize: (one.size ?? 14) + "px", fontWeight: one.weight ?? 400, maxWidth: Math.max(1, room) + "px", width: "max-content" });
        if (one.kind === K.MARKDOWN) test.innerHTML = markdown(words); else test.textContent = words || " ";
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
    let low = Math.min(0, ...values), high = Math.max(0, ...values);
    if (high === low) high = low + 1;
    c.font = "12px system-ui, sans-serif";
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

// ---------------------------------------------------------------- windows

function open_window(node, title, w, h) {
    const area = element("div", "ui-window");
    const one = register({ el: area, window: true, node, frame: null, shortcuts: [] });
    if (windows.length === 0) {                     // the first one is the page, and only a test wants the size that was asked for
        document.body.append(area); document.title = title;
        if (location.hash === "#sized") Object.assign(area.style, { width: w + "px", height: h + "px", right: "auto", bottom: "auto" });
    }
    else {
        const name = element("span", "", [title]), end = element("button", "", ["\u00d7"]), top = element("header", "", [name, end]), frame = element("div", "ui-frame", [top, area]);
        end.type = "button"; end.title = "Close"; end.addEventListener("click", () => close_window(one));
        const wide = Math.min(w, innerWidth - 16), tall = Math.min(h + 38, innerHeight - 16), step = 18 * windows.length;
        if (location.hash === "#sized") Object.assign(area.style, { flex: "none", width: w + "px", height: h + "px" });
        Object.assign(frame.style, { width: wide + "px", height: tall + "px", left: Math.max(8, Math.min((innerWidth - wide) / 2 + step, innerWidth - wide - 8)) + "px", top: Math.max(8, Math.min((innerHeight - tall) / 2 + step, innerHeight - tall - 8)) + "px", zIndex: 100 + windows.length });
        let from = null;
        top.addEventListener("pointerdown", p => { if (p.target === end) return; top.setPointerCapture(p.pointerId); from = [p.clientX - frame.offsetLeft, p.clientY - frame.offsetTop]; });
        top.addEventListener("pointermove", p => { if (from && p.buttons) { frame.style.left = p.clientX - from[0] + "px"; frame.style.top = Math.max(0, p.clientY - from[1]) + "px"; } });
        document.body.append(frame);
        one.frame = frame; one.name = name;
    }
    windows.push(one);
    let last = "";
    new ResizeObserver(() => { const now = area.clientWidth + "x" + area.clientHeight; if (last && now !== last) send(one, EV.LAYOUT), paint_all(); last = now; }).observe(area);
    return one;
}
function close_window(one) {
    const at = windows.indexOf(one);
    if (at < 0) return;
    windows.splice(at, 1);
    close_menu();
    forget(one.el);
    (one.frame ?? one.el).remove();
    const node = one.node;
    one.node = 0;
    if (node) dispatch(EV.CLOSE, node);
}
function forget(el) { for (const e of [el, ...el.querySelectorAll("*")]) if (e.ui) { if (!e.ui.window) e.ui.node = 0; dirty.delete(e.ui); all.delete(e.ui.id); } }
// The key to go back of a phone: true when there was something open to close
globalThis.carla_back = () => { if (menu) { close_menu(); return true; } if (windows.length > 1) { close_window(front()); return true; } return false; };
const front = () => windows[windows.length - 1];

const KEYS = { esc: "escape", left: "arrowleft", right: "arrowright", up: "arrowup", down: "arrowdown", space: " ", del: "delete", return: "enter" };
addEventListener("keydown", k => {
    const one = windows.find(w => w.el.contains(document.activeElement)) ?? front();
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
    if (one.kind === K.TEXT || one.kind === K.MARKDOWN) return one.words_ ?? "";
    if (one.kind === K.BUTTON || one.kind === K.MENU) return one.words_ || (one.icon ?? "");
    if (one.kind === K.ICON) return one.icon ?? "";
    if (one.input) return one.words.textContent;
    if (one.kind === K.DROPDOWN) return one.el.selectedOptions[0]?.text ?? "";
    if (one.kind === K.FIELD || one.kind === K.AREA) return one.el.value || one.el.placeholder;
    if (one.kind === K.NUMBER || one.kind === K.DATE) return one.el.value;
    return null;
}
function find(words) {
    for (const w of windows) for (const e of w.el.querySelectorAll(".ui")) if (e.ui && seen(e) && (shown(e.ui) === words || e.placeholder && e.placeholder === words)) return e.ui;
    return null;
}
function settle() { for (let i = 0; i < 8; i++) { if (pending) build(); } paint_all(); }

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
        document.head.append(element("style", "", ["/* The look of the widgets in the web. The colors come from `Theme`, as in the desktop. */\nhtml, body { margin: 0; height: 100%; overflow: hidden; background: var(--surface); overscroll-behavior: none }\n.ui-window { position: fixed; inset: 0; overflow: hidden; background: var(--surface); color: var(--ink);\n    font: 400 14px/1.36 system-ui, \"Noto Sans\", \"Segoe UI\", Roboto, sans-serif; -webkit-text-size-adjust: none; -webkit-tap-highlight-color: transparent }\n.ui-window *, .ui-menu *, .ui-measure * { box-sizing: border-box }\n.ui-window .ui { position: absolute; margin: 0; user-select: none; -webkit-user-select: none }\n.ui-window .ui[hidden] { display: none }\n.ui :focus-visible, .ui:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px }\n\n/* a second window, over the page */\n.ui-frame { position: fixed; display: flex; flex-direction: column; border-radius: 12px; overflow: hidden; background: var(--surface); box-shadow: 0 12px 48px #0006, 0 0 0 1px var(--outline) }\n.ui-frame > header { display: flex; align-items: center; height: 38px; padding: 0 6px 0 14px; background: var(--raised); color: var(--ink); font: 600 13px system-ui, sans-serif; cursor: move; touch-action: none; user-select: none }\n.ui-frame > header span { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }\n.ui-frame > header button { width: 28px; height: 28px; border: 0; border-radius: 14px; background: none; color: var(--ink); font-size: 16px; cursor: pointer }\n.ui-frame > header button:hover { background: var(--veil) }\n.ui-frame > .ui-window { position: relative; inset: auto; flex: 1 }\n\n.ui-box.taps { cursor: pointer }\n.ui-box.taps:hover { background-image: linear-gradient(var(--veil), var(--veil)) }\n.ui-box.taps:active { background-image: linear-gradient(var(--veil-more), var(--veil-more)) }\n\n.ui-text { white-space: pre-wrap; overflow-wrap: break-word; overflow: hidden; pointer-events: none }\n.ui-window .ui-text.picks { user-select: text; -webkit-user-select: text; pointer-events: auto; cursor: text }\n\n.ui-button { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 0; border: 0; border-radius: 20px; background: none; color: var(--primary); font: inherit; white-space: nowrap; cursor: pointer; overflow: hidden }\n.ui-button.filled { background: var(--primary); color: var(--on-primary) }\n.ui-button.danger { background: var(--danger); color: #fff }\n.ui-button.tonal { background: color-mix(in srgb, var(--primary) 20%, var(--surface)) }\n.ui-button.outlined { box-shadow: inset 0 0 0 1px var(--outline) }\n.ui-button.flat.only-icon { color: var(--ink) }\n.ui-button:hover { background-image: linear-gradient(color-mix(in srgb, currentColor 10%, transparent) 0 100%) }\n.ui-button:active { background-image: linear-gradient(color-mix(in srgb, currentColor 20%, transparent) 0 100%) }\n.ui-button.ui-button:disabled:disabled { color: color-mix(in srgb, var(--ink) 40%, var(--surface)); cursor: default; background-image: none }\n.ui-button:disabled:is(.filled, .danger, .tonal) { background: color-mix(in srgb, var(--ink) 12%, var(--surface)) }\n\n.ui-field { padding: 0 11px; border: 1px solid var(--outline); border-radius: 8px; background: var(--raised); color: var(--ink); font: inherit; outline: none; color-scheme: var(--scheme) }\n.ui-window .ui-field { user-select: text; -webkit-user-select: text }\n.ui-field.ui:focus { outline: 2px solid var(--primary); outline-offset: -1px }\n.ui-field::placeholder { color: var(--faint); opacity: 1 }\ntextarea.ui-field { padding: 8px 11px; resize: none }\nselect.ui-field { cursor: pointer; padding-right: 6px }\n.ui-field:disabled { opacity: .5 }\n\n.ui-toggle { display: flex; align-items: center; gap: 12px; cursor: pointer; overflow-wrap: break-word }\n.ui-toggle input { position: absolute; opacity: 0; width: 20px; height: 20px; margin: 0; pointer-events: none }\n.ui-toggle i { flex: none; width: 18px; height: 18px; margin-left: 2px; border: 2px solid var(--faint); border-radius: 4px; background: center/14px no-repeat }\n.ui-toggle.radio i { border-radius: 9px }\n.ui-toggle.check input:checked + i { border-color: var(--primary); background-color: var(--primary); background-image: var(--check) }\n.ui-toggle.radio input:checked + i { border-color: var(--primary); box-shadow: inset 0 0 0 2.5px var(--surface); background: var(--primary) }\n.ui-toggle.switch i { position: relative; width: 44px; height: 26px; margin-left: 1px; border: 1.5px solid var(--outline); border-radius: 13px; background: var(--raised); transition: background .15s }\n.ui-toggle.switch i::after { content: \"\"; position: absolute; left: 4.5px; top: 4.5px; width: 14px; height: 14px; border-radius: 9px; background: var(--faint); transition: transform .15s }\n.ui-toggle.switch input:checked + i { background: var(--primary); border-color: var(--primary) }\n.ui-toggle.switch input:checked + i::after { transform: translateX(18px) scale(1.28); background: var(--on-primary) }\n.ui-toggle:has(:focus-visible) { outline: 2px solid var(--primary); outline-offset: 1px; border-radius: 6px }\n.ui-toggle.off { opacity: .45; cursor: default }\n\n.ui-slider { accent-color: var(--primary); cursor: pointer; color-scheme: var(--scheme) }\n\n.ui-progress { overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--primary) 25%, var(--surface)) }\n.ui-progress i { display: block; height: 100%; border-radius: inherit; background: var(--primary) }\n.ui-progress.waits i { width: 40% !important; animation: ui-waits 1.2s linear infinite }\n@keyframes ui-waits { from { transform: translateX(-100%) } to { transform: translateX(250%) } }\n\n.ui-spinner { border-radius: 50%; border: max(2px, 3px) solid color-mix(in srgb, var(--primary) 25%, var(--surface)); border-top-color: var(--primary); animation: ui-turns 1s linear infinite }\n@keyframes ui-turns { to { transform: rotate(1turn) } }\n\n.ui-image { object-fit: contain; pointer-events: none }\n.ui-icon { display: flex; align-items: center; justify-content: center; pointer-events: none }\n.ui-divider { background: color-mix(in srgb, var(--outline) 60%, var(--surface)) }\n.ui-grip { cursor: col-resize; touch-action: none; background: linear-gradient(var(--outline), var(--outline)) center/1px 100% no-repeat }\n.ui-grip:hover { background: linear-gradient(var(--primary), var(--primary)) center/3px 100% no-repeat }\n.ui-canvas { touch-action: none }\n.ui-web { border: 0; background: #fff }\n\n.ui-scroll, .ui-list { overflow: hidden auto; scrollbar-width: thin; scrollbar-color: var(--outline) transparent; overscroll-behavior: contain; -webkit-overflow-scrolling: touch }\n.ui-scroll > .ui-inside { position: relative; overflow: hidden }\n.ui-list > .ui-inside { position: sticky; top: 0; height: 0 }\n\n.ui-markdown { overflow: hidden; overflow-wrap: break-word }\n.ui-window .ui-markdown { user-select: text; -webkit-user-select: text }\n.ui-markdown > :first-child { margin-top: 0 } .ui-markdown > :last-child { margin-bottom: 0 }\n.ui-markdown :is(p, ul, ol, pre, table, blockquote) { margin: 0 0 10px } .ui-markdown :is(h1, h2, h3, h4, h5, h6) { margin: 14px 0 6px; line-height: 1.25 }\n.ui-markdown :is(ul, ol) { padding-left: 24px }\n.ui-markdown a { color: var(--primary) }\n.ui-markdown :is(code, pre) { font-family: ui-monospace, monospace; font-size: .93em; background: var(--raised); border-radius: 4px; padding: 1px 4px }\n.ui-markdown pre { padding: 8px 10px; white-space: pre-wrap } .ui-markdown pre code { padding: 0 }\n.ui-markdown blockquote { padding-left: 12px; border-left: 3px solid var(--outline); color: var(--faint) }\n.ui-markdown table { border-collapse: collapse } .ui-markdown :is(td, th) { border: 1px solid var(--outline); padding: 4px 9px; text-align: left }\n\n.ui-menu { position: fixed; z-index: 2147483000; max-height: 80vh; overflow: auto; padding: 4px; border-radius: 8px; background: var(--raised); color: var(--ink); box-shadow: 0 6px 24px #0004, 0 0 0 1px var(--outline); font: 14px system-ui, sans-serif }\n.ui-menu button { display: block; width: 100%; padding: 8px 24px 8px 14px; border: 0; border-radius: 4px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; white-space: nowrap }\n.ui-menu :is(button:hover, button:focus) { background: var(--primary); color: var(--on-primary); outline: none }\n.ui-menu hr { height: 1px; margin: 4px 8px; border: 0; background: var(--outline) }\n.ui-notice { position: absolute; z-index: 2147483000; left: 50%; bottom: 24px; transform: translateX(-50%); max-width: 90%; padding: 10px 16px; border-radius: 8px; background: var(--ink); color: var(--surface); pointer-events: none }\n.ui-measure { position: fixed; left: -99999px; top: 0; visibility: hidden; width: max-content; font: 400 14px/1.36 system-ui, \"Noto Sans\", \"Segoe UI\", Roboto, sans-serif }\n@media (prefers-reduced-motion: reduce) { .ui-window * { transition: none !important } }\n"]));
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
        const list = [];
        for (let i = 0; i < 8; i++) list.push(color_of(carla.look().getBigInt64(at + i * 8, true)));
        const [primary, on_primary, surface, raised, ink, faint, outline, danger] = list;
        theme = { primary, on_primary, surface, raised, ink, faint, outline, danger };
        const root = document.documentElement.style;
        for (const [name, value] of Object.entries(theme)) root.setProperty("--" + name.replace("_", "-"), value);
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
    ui_width: id => known(id)?.el.clientWidth ?? 0,
    ui_height: id => known(id)?.el.clientHeight ?? 0,
    ui_resize(id, w, h) { const e = known(id).el; Object.assign(e.style, { width: w + "px", height: h + "px", right: "auto", bottom: "auto" }); send(known(id), EV.LAYOUT); settle(); },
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
    ui_drop(id) { const one = known(id); if (!one) return; if (menu && one.el.contains(menu.one.el)) close_menu(); forget(one.el); one.el.remove(); },
    ui_inside: id => known(id).inside?.id ?? id,
    ui_bind(id, node) { known(id).node = node; },
    // They come in their order. An element that moves in the page loses the focus and its place, so only who is out of the order moves
    ui_raise(id) {
        const e = known(id).el, parent = e.parentNode, order = parent.ui_order ??= { round: -1, last: null, z: 0 };
        if (order.round !== round) { order.round = round; order.last = null; order.z = 0; }
        e.style.zIndex = ++order.z;
        if (e.previousElementSibling !== order.last && !e.contains(document.activeElement) && !e.querySelector("iframe") && e.tagName !== "IFRAME") { if (order.last) order.last.after(e); else parent.prepend(e); }
        order.last = e;
    },
    ui_place(id, x, y, w, h) {
        const one = known(id), s = one.el.style;
        if (one.el.hidden) one.el.hidden = false;
        if (one.x !== x) s.left = (one.x = x) + "px";
        if (one.y !== y) s.top = (one.y = y) + "px";
        if (one.w !== w || one.h !== h) { s.width = Math.max(0, one.w = w) + "px"; s.height = Math.max(0, one.h = h) + "px"; if (one.kind === K.CANVAS || one.kind === K.CHART) dirty.add(one); }
        // the first place isn't a movement
        if (one.ms > 0 && !one.moves) { one.el.getBoundingClientRect(); one.moves = true; s.transition = ["left", "top", "width", "height", "background-color", "border-radius"].map(p => `${p} ${one.ms}ms ease`).join(","); }
    },
    ui_inside_size(id, w, h) {
        const one = known(id);
        if (one.kind === K.LIST) { one.high = h; one.shown = Math.min(h, LONGEST); one.el.lastChild.style.height = one.shown + "px"; }
        else if (one.inside) { one.inside.el.style.width = w + "px"; one.inside.el.style.height = h + "px"; }
    },
    ui_hide(id, on) {
        const one = known(id);
        if (one.el.hidden === !!on) return;
        if (on && one.el.contains(document.activeElement)) document.activeElement.blur();
        one.el.hidden = !!on;
    },
    ui_focus(id) { focus(known(id)); },
    ui_focus_on(words) { const one = find(text(words)); if (one) focus(one); return !!one; },
    ui_has_focus: words => { const one = find(text(words)); return !!one && document.activeElement === one.el; },

    ui_text(id, words, size, weight, color, side, look, picks) {
        const one = known(id), now = text(words);
        let changed = text_changed(one, now, size, weight);
        if (one.kind === K.TEXT || one.kind === K.MARKDOWN) {
            if (changed) { if (one.kind === K.MARKDOWN) one.el.innerHTML = markdown(now); else one.el.textContent = now; }
            if (one.color !== color) { one.color = color; one.el.style.color = color < 0 ? "" : color_of(color); }
            if (one.side !== side) { one.side = side; one.el.style.textAlign = ["left", "center", "right"][side]; }
            one.el.classList.toggle("picks", !!picks);
        } else if (one.input) { if (changed) one.words.textContent = now; }
        else {
            if (one.look !== look) { one.el.classList.remove(LOOKS[one.look]); one.el.classList.add(LOOKS[look]); one.look = look; changed = true; }
            if (changed) face(one);
        }
        return changed;
    },
    ui_icon(id, name, color) {
        const one = known(id), now = text(name);
        const other = (one.icon ?? "") !== now;
        one.icon = now;
        if (one.kind === K.ICON) { if (other) one.el.replaceChildren(icon(now)); if (one.color !== color) { one.color = color; one.el.style.color = color < 0 ? "" : color_of(color); } return false; }
        if (other) face(one);
        return other;
    },
    ui_box(id, fill, radius, border, line, shadow, taps, ms) {
        const one = known(id), s = one.el.style;
        if (one.kind === K.IMAGE) { s.borderRadius = radius + "px"; return; }
        const edge = border < 0 ? theme.outline : color_of(border), key = [fill, radius, edge, line, shadow].join();
        if (one.key !== key) {
            one.key = key;
            s.backgroundColor = fill < 0 ? "transparent" : color_of(fill);
            s.borderRadius = radius + "px";
            const parts = [];
            if (line > 0) parts.push(`inset 0 0 0 ${line}px ${edge}`);
            if (shadow > 0) parts.push(`0 ${shadow}px ${shadow * 3}px rgba(0,0,0,.18)`);
            s.boxShadow = parts.join(",");
        }
        if (one.ms !== ms) { one.ms = ms; if (!ms) { s.transition = ""; one.moves = false; } }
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
        if ((one.tip ?? "") !== help) { one.tip = help; if (help) one.el.title = help; else one.el.removeAttribute("title"); if (one.kind === K.BUTTON || one.kind === K.MENU) one.el.setAttribute("aria-label", one.words_ || help || one.icon); }
    },
    ui_field(id, words, hint, secret) {
        const { el, kind } = known(id), now = text(words), help = text(hint);
        if (el.value !== now && (kind !== K.DATE || /^\d{4,}-\d\d-\d\d$/.test(now))) {
            const at = document.activeElement === el && kind !== K.DATE ? el.selectionStart : null;
            el.value = now;
            if (at !== null) el.setSelectionRange(Math.min(at, now.length), Math.min(at, now.length));
        }
        if (kind === K.DATE) return;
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
        if (one.bars !== !!bars || values.join() !== one.values?.join()) { one.values = values; one.bars = !!bars; dirty.add(one); }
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
            case K.TEXT: case K.MARKDOWN: [w, h] = size_of(one, room); break;
            case K.BUTTON: case K.MENU: if (one.words_) { const [a, b] = line(); w = Math.max(40, a + (one.look === 2 ? 24 : 40) + (one.icon ? 24 : 0)); h = b + 20; } else w = h = 38; break;
            case K.CHECK: case K.RADIO: case K.SWITCH: {
                const mark = one.kind === K.SWITCH ? 46 : 20;
                if (one.words_) { const [a, b] = size_of(one, room - mark - 13); w = a + mark + 13; h = Math.max(28, b + 8); } else { w = mark + 2; h = 28; }
                break;
            }
            case K.FIELD: h = 38; break;
            case K.NUMBER: case K.DATE: w = 150; h = 38; break;
            case K.AREA: h = 120; break;
            case K.DROPDOWN: w = Math.max(80, ...one.lines.map(l => size_of({ kind: K.TEXT, words_: l }, 1000000)[0] + 46)); h = 40; break;
            case K.SLIDER: h = 32; break;
            case K.PROGRESS: h = 6; break;
            case K.IMAGE: { const e = one.el; w = e.naturalWidth || 48; h = e.naturalHeight || 48; if (w > room) { h = Math.round(h * room / w); w = room; } break; }
            case K.ICON: w = h = 24; break;
            case K.SPINNER: w = h = 32; break;
            case K.CHART: h = 140; break;
            case K.GRIP: w = 7; h = 40; break;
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
    ui_open_file: () => carla.lend(""),         // a page can't wait for somebody to choose, and doesn't have the disk
    ui_save_file: () => carla.lend(""),
    ui_clipboard: () => carla.lend(copied),
    ui_set_clipboard(words) { copied = text(words); navigator.clipboard?.writeText(copied).catch(() => {}); },
    ui_open_out(url) { const to = text(url); if (/^(https?|mailto|tel):/i.test(to)) open(to, "_blank", "noopener"); },
    ui_data_folder: name => carla.lend(text(name)),
    ui_web(id, what, number, words) { known(id).act?.(what, number, text(words)); },
    ui_web_name() {},
    ui_has_web: () => true,

    ui_draw_box(x, y, w, h, radius, color) { if (!pen) return; pen.fillStyle = color_of(color); pen.beginPath(); pen.roundRect(x, y, w, h, radius); pen.fill(); },
    ui_draw_line(x, y, to_x, to_y, line, color) { if (!pen) return; pen.strokeStyle = color_of(color); pen.lineWidth = line; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(to_x, to_y); pen.stroke(); },
    ui_draw_circle(x, y, radius, line, color) { if (!pen) return; pen.beginPath(); pen.arc(x, y, radius, 0, 2 * Math.PI); if (line) { pen.strokeStyle = color_of(color); pen.lineWidth = line; pen.stroke(); } else { pen.fillStyle = color_of(color); pen.fill(); } },
    ui_draw_text(x, y, words, size, color) { if (!pen) return; pen.fillStyle = color_of(color); pen.font = `${size > 0 ? size : 14}px system-ui, "Noto Sans", sans-serif`; pen.textBaseline = "top"; pen.fillText(text(words), x, y); },

    ui_has: words => { const wanted = text(words); return document.querySelector(".ui-notice")?.textContent === wanted || !!find(wanted); },
    ui_tap(words) {
        const wanted = text(words);
        if (menu) { const item = [...menu.list.querySelectorAll("button")].find(b => b.textContent === wanted); if (item) { item.click(); settle(); } return !!item; }
        const one = find(wanted);
        if (!one) return false;
        // on what is there for the mouse, that isn't always the one that was found
        const area = (one.input ? one.el.querySelector("i") : one.el).getBoundingClientRect(), x = area.left + area.width / 2, y = area.top + area.height / 2;
        const target = document.elementFromPoint(x, y);
        if (!target) return false;
        for (const kind of ["pointerdown", "pointerup"]) target.dispatchEvent(new PointerEvent(kind, { bubbles: true, clientX: x, clientY: y, buttons: kind === "pointerdown" ? 1 : 0 }));
        const real = target.closest("svg")?.parentElement ?? target;     // a drawing has no click()
        if (!real.closest("button:disabled")) real.click();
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
function focus(one) { one.el.focus({ preventScroll: true }); if (one.el.select && one.kind !== K.DATE) try { one.el.select(); } catch { /* not of this kind */ } }
// The inside of a button
function face(one) {
    const { el, words_, icon: name } = one;
    el.replaceChildren(...[name ? icon(name, 18) : null, words_ ? words_ : null].filter(Boolean));
    el.classList.toggle("only-icon", !words_);
    el.setAttribute("aria-label", words_ || one.tip || name || "");
}
const freeze = functions.ui_freeze;
functions.ui_freeze = (id, on) => { if (on) round++; freeze(id, on); };

// An `int` comes as a BigInt, and has to go back as one. All the numbers here fit in 53 bits, except the ones that already are a BigInt
const given = {};
for (const [name, f] of Object.entries(functions)) given[name] = (...list) => { const r = f(...list.map(v => typeof v === "bigint" ? Number(v) : v)); return typeof r === "bigint" ? r : BigInt(Math.trunc(Number(r ?? 0)) || 0); };
carla.give(given);
})();
