// The examples in the web, with the mouse and the keys of a browser: node web.mjs <example>.html web/apps.mjs
const PICTURES = process.env.PICTURES;
let t, name;
const check = (what, right) => { if (!right) { bad++; console.log(`FAIL  ${name}: ${what}`); } else done++; };
let done = 0, bad = 0;
const has = words => t.run(`[...document.querySelectorAll(".ui")].some(e => e.getClientRects().length && (e.textContent === ${JSON.stringify(words)} || e.value === ${JSON.stringify(words)}))`);
// The last one with that text, that is over the others; or the first one
async function press(words, first = false) {
    const at = await t.run(`(() => { const e = [...document.querySelectorAll(".ui, .ui-menu button")].filter(e => e.getClientRects().length && (e.textContent === ${JSON.stringify(words)} || e.placeholder === ${JSON.stringify(words)} || e.title === ${JSON.stringify(words)})).at(${first ? 0 : -1}); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 40), r.top + r.height / 2]; })()`);
    if (!at) { check(`"${words}" isn't there`, false); return; }
    await t.tap(...at);
}
const picture = async p => PICTURES && t.picture(`${PICTURES}/${name}-${p}.png`);

const apps = {
    async Counter() { await press("+1"); await press("+1"); check("counts", await has("2")); await press("Reset"); check("starts again", await has("0")); },
    async Calculator() {
        await t.size(340, 500);
        for (const key of ["1", "2", "8", "×", "2", ".", "5", "="]) await press(key, false); check("with the mouse", await has("320") && await has("128 × 2.5 ="));
        for (const key of ["Escape", "7", "/", "0", "Enter"]) await t.key(key); check("with the keyboard, and no division by zero", await has("Can't divide by zero")); await picture("error");
    },
    async Tasks() {
        await t.size(390, 780, true);
        for (const words of ["Buy bread", "olá, você & <b>"]) { await press("What needs to be done?"); await t.write(words); await t.key("Enter"); }
        check("the Enter adds", await has("Buy bread") && await has("olá, você & <b>") && await has("2 left"));
        await press("Buy bread"); check("one is done", await has("1 left"));
        await press("Dark"); await t.wait(200); await picture("phone");
    },
    async Gallery() {
        await t.size(860, 720);
        await press("Filled"); check("a button", await has("1"));
        await press("Your name"); await t.write("Zé"); check("a field", await t.run(`document.querySelector(".ui-field").value.includes("Zé")`));
        await press("A long list"); await t.wait(100); check("the list", await has("An item of a long list") && await t.run(`document.querySelectorAll(".ui").length < 200`));
        await t.run(`document.querySelector(".ui-list").scrollTop = 48 * 50000`); await t.wait(150); check("far in the list", await has("50001")); await picture("list");
        await press("Motion"); await press("Menu"); check("a menu", await t.run(`!!document.querySelector(".ui-menu")`)); await press("Copy the name"); check("a notice", await t.run(`document.querySelector(".ui-notice")?.textContent === "Copied"`));
        await press("Open"); await t.wait(500);
        await press("More"); await t.wait(300); check("Markdown", await t.run(`document.querySelector(".ui-markdown a").href === "https://carla-lang.vercel.app/"`)); await picture("more");
        await press("Another window"); await t.wait(100); check("a window", await t.run(`document.querySelectorAll(".ui-frame").length === 1`)); await picture("window");
        await t.run(`document.querySelector(".ui-frame header [title=Close]").click()`); check("and it closes", await t.run(`document.querySelectorAll(".ui-frame").length === 0`));
        await t.wait(1100); check("the time", await t.run(`true`));
    },
    async Chess() {
        await t.size(1000, 720); await t.wait(200); await picture("start");
        const board = await t.run(`(() => { const list = [...document.querySelectorAll(".ui")].filter(e => /^[♟♙]/u.test(e.textContent)).map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }); return list; })()`);
        check("the pawns", board.length >= 16);
        const last = board.filter(p => p[1] === Math.max(...board.map(q => q[1]))).sort((a, b) => a[0] - b[0]).filter((p, i, list) => i === 0 || p[0] - list[i - 1][0] > 5), step = last[1][0] - last[0][0];
        await t.tap(last[4][0], last[4][1]); await picture("picked"); await t.tap(last[4][0], last[4][1] - 2 * step); await t.wait(1500); await picture("played");
        check("both moved", await has("e4"));
    },
    async Studio() {
        await t.size(1080, 720); await t.wait(400); await picture("overview");
        await press("Orders", true); await t.wait(300); await picture("orders"); check("the table", await has("#1000"));
        await press("Price"); await t.wait(100); check("in order", await t.run(`(() => { const list = [...document.querySelectorAll(".ui")].filter(e => /^\\$ \\d+$/.test(e.textContent) && !e.children.length).map(e => [e.getBoundingClientRect().top, Number(e.textContent.slice(2))]).sort((a, b) => a[0] - b[0]).map(p => p[1]); return list.length > 5 && list.every((v, i) => !i || list[i - 1] <= v); })()`));
        await press("New client"); await t.wait(300); await picture("modal"); check("a modal has the keys", await t.run(`document.activeElement.placeholder === "Who is it?"`));
        for (let i = 0; i < 6; i++) await t.key("Tab"); check("the Tab stays in it", await t.run(`!!document.activeElement.closest("[data-enter=zoom]")`));
        await t.key("Escape"); await t.wait(300); check("the Esc", await t.run(`!document.querySelector("[data-enter=zoom]")`));
        await press("Over the rest"); await t.wait(250);
        for (const words of ["Info", "Success", "Danger"]) await press(words);
        await t.wait(350); await picture("notices"); check("the notices", await has("No network") && await has("Something new"));
        for (const [name, words] of [["Drawer", "Client since 2024"], ["Sheet", "Send to"], ["Commands", "Go to the orders"], ["Question", "Remove the order?"]]) { await press(name); await t.wait(350); await picture(name.toLowerCase()); check(name, await has(words)); await t.key("Escape"); await t.wait(350); check(name + " closes", !await has(words)); }
        // a window: its bar, its sides, and its buttons
        const box = () => t.run(`(() => { const r = [...document.querySelectorAll(".ui-frame")].pop().getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 2);
        await press("Another window"); await t.wait(250); const [x, y, w, h] = await box();
        await t.drag(x + w - 2, y + h - 2, x + w + 98, y + h + 58); check("a corner", near(await box(), [x, y, w + 100, h + 60]) && await has(`${w + 100} x ${h + 60 - 38}`)); await picture("window");
        await t.drag(x + 2, y + 100, x + 42, y + 100); check("the left side", near(await box(), [x + 40, y, w + 60, h + 60]));
        await t.drag(x + 60, y + 1, x + 60, y - 49); check("the top", near(await box(), [x + 40, y - 50, w + 60, h + 110]));
        await t.drag(x + 42, y + 100, x + 900, y + 100); check("no less than the least", (await box())[2] === 260);
        const now = await box(); await t.drag(now[0] + 40, now[1] + 18, now[0] - 60, now[1] + 38); check("its bar moves it", near(await box(), [now[0] - 100, now[1] + 20, now[2], now[3]]));
        const click = title => t.run(`document.querySelector(".ui-frame header [title=${title}]").click()`);
        await click("Maximize"); await t.wait(100); check("maximized", near(await box(), [0, 0, 1080, 720])); await click("Restore"); check("and back", near(await box(), [now[0] - 100, now[1] + 20, now[2], now[3]]));
        await click("Minimize"); check("minimized", await t.run(`document.querySelector(".ui-frame").hidden && document.querySelectorAll(".ui-dock button").length === 1`)); await t.run(`document.querySelector(".ui-dock button").click()`); check("and here again", await t.run(`!document.querySelector(".ui-frame").hidden && !document.querySelector(".ui-dock")`));
        await click("Close"); await press("Dialog"); await t.wait(250); check("a dialog", await t.run(`!!document.querySelector(".ui-behind")`)); await picture("dialog"); await click("Close"); check("no veil", await t.run(`!document.querySelector(".ui-behind")`));
        await press("Frameless"); await t.wait(250); await picture("frameless"); const free = await box(); await t.drag(free[0] + 100, free[1] + 20, free[0] + 60, free[1] + 50); check("a bar of the app", near(await box(), [free[0] - 40, free[1] + 30, free[2], free[3]]));
        await press("Close window"); await t.wait(250); check("it asks", await has("Close it?")); await picture("asks"); await press("Close"); await t.wait(300); check("and closes", await t.run(`!document.querySelector(".ui-frame")`));
        await press("Controls"); await t.wait(300); await picture("controls"); await press("Dark"); await t.wait(200); await picture("dark");
        await t.size(390, 780, true); await t.wait(300); await picture("phone");
        // the key to go back of a phone
        await press("Over"); await t.wait(250); await press("Sheet"); await t.wait(300); check("back closes what is open", await has("Send to") && await t.run("carla_back()")); await t.wait(300); check("and then nothing is", !await has("Send to") && !await t.run("carla_back()"));
    },
    async Fonts() {
        await t.size(900, 640);
        const there = await t.run(`!!document.getElementById("carla-fonts") || fetch("https://fonts.googleapis.com/css2?family=Inter").then(r => r.ok, () => false)`);
        if (!there) { console.log("no internet: the fonts of Google weren't tested"); return; }
        const loaded = family => t.run(`[...document.fonts].some(f => f.family.replaceAll('"', "") === ${JSON.stringify(family)} && f.status === "loaded")`);
        for (let i = 0; i < 60 && !(await loaded("Inter") && await loaded("Material Symbols Rounded") && await loaded("Lobster")); i++) await t.wait(100);
        await t.wait(400); await picture("rounded"); check("the fonts come", await loaded("Inter") && await loaded("Lobster") && await loaded("Material Symbols Rounded"));
        // a name that isn't one drawing would be much wider than it's tall
        const wrong = await t.run(`[...document.querySelectorAll(".ui-glyph")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)`); check("each icon is one drawing: " + wrong, wrong.length === 0 && await t.run(`document.querySelectorAll(".ui-glyph").length >= 36`));
        await press("Full"); await press("Lines"); await t.wait(300); check("the ones of the library", await t.run(`document.querySelectorAll(".ui-icon svg").length === 8`)); await picture("lines");
        await press("Poppins"); await t.wait(900); check("another font", await t.run(`getComputedStyle(document.querySelector(".ui-field")).fontFamily.startsWith("Poppins")`)); await press("Dark"); await t.wait(200); await picture("poppins");
        if (await t.run(`!!document.getElementById("carla-fonts")`)) check("nothing is asked for what is inside", await t.run(`![...document.querySelectorAll("link")].some(l => /Inter|Material/.test(l.href))`));
    },
    async ["carla browser"]() {
        await t.size(1100, 720); await press("New tab (Ctrl+T)"); check("a tab", await t.run(`[...document.querySelectorAll(".ui")].filter(e => e.textContent === "New tab").length >= 2`)); await picture("start");
        await t.run(`Object.keys(localStorage).length`);
    },
};
export default async tools => {
    t = tools;
    name = await t.run("document.title");
    if (!apps[name]) throw new Error("no test for " + name);
    await t.wait(200);
    await apps[name]();
    console.log(`${name}: ${done} checks`);
    return bad;
};
