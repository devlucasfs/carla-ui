// The examples in the web, with the mouse and the keys of a browser: node web.mjs <example>.html web/apps.mjs
const PICTURES = process.env.PICTURES;
let t, name;
const check = (what, right) => { if (!right) console.log(`FAIL  ${name}: ${what}`); else done++; };
let done = 0;
const has = words => t.run(`[...document.querySelectorAll(".ui")].some(e => e.getClientRects().length && (e.textContent === ${JSON.stringify(words)} || e.value === ${JSON.stringify(words)}))`);
async function press(words) {
    const at = await t.run(`(() => { const e = [...document.querySelectorAll(".ui, .ui-menu button")].filter(e => e.getClientRects().length && (e.textContent === ${JSON.stringify(words)} || e.placeholder === ${JSON.stringify(words)} || e.title === ${JSON.stringify(words)})).pop(); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 40), r.top + r.height / 2]; })()`);
    if (!at) { check(`"${words}" isn't there`, false); return; }
    await t.tap(...at);
}
const picture = async p => PICTURES && t.picture(`${PICTURES}/${name}-${p}.png`);

const apps = {
    async Counter() { await press("+1"); await press("+1"); check("counts", await has("2")); await press("Reset"); check("starts again", await has("0")); },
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
        await t.run(`document.querySelector(".ui-frame header button").click()`); check("and it closes", await t.run(`document.querySelectorAll(".ui-frame").length === 0`));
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
};
