// The text marker. A mark is kept as its text and what is around it, and painted without touching the page (CSS Custom Highlight).
(() => {
    if (globalThis.carlaMarks) return;
    const all = {/*MARKS*/};
    const COLORS = { green: "#8df5a2", pink: "#ff9fd0", yellow: "#fff06a" };
    const AROUND = 32, LONGEST = 20000;
    const key = location.href.split("#")[0];
    let list = (all[key] || []).map(m => ({ ...m, from: -1, to: -1 }));

    const sheet = new CSSStyleSheet();
    sheet.replaceSync(Object.entries(COLORS).map(([name, color]) => `::highlight(carla-${name}) { background-color: ${color}; color: #111; }`).join("\n"));
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

    // All the text of the page in one line, and where each part is
    function read() {
        const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
            acceptNode: n => /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
        const parts = []; let text = "";
        for (let n; (n = walker.nextNode());) { parts.push({ node: n, at: text.length }); text += n.data; }
        return { parts, text };
    }
    // The place that has the most of what was around the mark
    function find(mark, text) {
        let best = -1, most = -1;
        for (let at = text.indexOf(mark.text); at >= 0; at = text.indexOf(mark.text, at + 1)) {
            let same = 0;
            while (same < mark.before.length && text[at - 1 - same] === mark.before[mark.before.length - 1 - same]) same++;
            let next = 0; const end = at + mark.text.length;
            while (next < mark.after.length && text[end + next] === mark.after[next]) next++;
            if (same + next > most) { most = same + next; best = at; }
        }
        mark.from = best; mark.to = best < 0 ? -1 : best + mark.text.length;
    }
    function range({ parts }, from, to) {
        const part = at => { let low = 0, high = parts.length - 1; while (low < high) { const mid = (low + high + 1) >> 1; if (parts[mid].at <= at) low = mid; else high = mid - 1; } return parts[low]; };
        const a = part(from), b = part(to - 1), out = new Range();
        out.setStart(a.node, from - a.at); out.setEnd(b.node, to - b.at);
        return out;
    }
    function paint(page = read()) {
        for (const mark of list) if (mark.from < 0 || page.text.slice(mark.from, mark.to) !== mark.text) find(mark, page.text);
        for (const name in COLORS) CSS.highlights.set("carla-" + name, new Highlight(...list.filter(m => m.color === name && m.from >= 0).map(m => range(page, m.from, m.to))));
        return list.filter(m => m.from < 0).length;
    }
    // Where the selection is in the text of `read`
    function selected(page) {
        const chosen = getSelection();
        if (!chosen.rangeCount) return null;
        const r = chosen.getRangeAt(0); let from = -1, to = -1;
        for (const { node, at } of page.parts) {
            if (!r.intersectsNode(node)) continue;
            const start = node === r.startContainer ? r.startOffset : 0, end = node === r.endContainer ? r.endOffset : node.length;
            if (start === end && !r.collapsed) continue;
            if (from < 0) from = at + start;
            to = at + end;
        }
        return from < 0 ? null : { from, to };
    }
    const mark_of = (page, color, from, to) => ({ color, from, to, text: page.text.slice(from, to), before: page.text.slice(Math.max(0, from - AROUND), from), after: page.text.slice(to, to + AROUND) });
    const save = () => JSON.stringify(key) + "\t" + JSON.stringify(list.map(({ color, text, before, after }) => ({ color, text, before, after })));

    globalThis.carlaMarks = {
        // A color, or "eraser". It gives what has to be kept, or nothing when nothing changed
        use(color) {
            const page = read(), at = selected(page);
            if (!at || at.to - at.from > LONGEST) return "";
            paint(page);
            if (at.from === at.to) {            // only a click: the eraser takes the whole mark
                const left = list.filter(m => !(m.from >= 0 && m.from <= at.from && at.from < m.to));
                if (color !== "eraser" || left.length === list.length) return "";
                list = left;
            } else {
                if (!page.text.slice(at.from, at.to).trim()) return "";
                const before = JSON.stringify(list), next = [];
                for (const m of list) {
                    if (m.from < 0 || m.to <= at.from || m.from >= at.to) { next.push(m); continue; }
                    if (m.from < at.from) next.push(mark_of(page, m.color, m.from, at.from));
                    if (m.to > at.to) next.push(mark_of(page, m.color, at.to, m.to));
                }
                if (color !== "eraser") next.push(mark_of(page, color, at.from, at.to));
                list = next;
                getSelection().removeAllRanges();
                if (JSON.stringify(list) === before) return "";
            }
            paint(page);
            return save();
        },
        clear() { if (!list.length) return ""; list = []; paint(); return save(); },
        count: () => list.filter(m => m.from >= 0).length,
    };
    // What a page writes later is looked for some more times
    if (list.length && paint()) for (const ms of [700, 2000, 5000]) setTimeout(() => { if (list.some(m => m.from < 0)) paint(); }, ms);
})();
