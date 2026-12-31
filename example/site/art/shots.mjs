// One picture, with the double of the pixels: NAME, SIZE and OUT, and what to do before it. For tests/web.mjs
const steps = {
    // the pawn of the king, and what the computer answers
    async chess({ run, tap, wait }) {
        const pawn = JSON.parse(await run(`JSON.stringify([...document.querySelectorAll(".ui")].filter(e => /^\u2659/.test(e.textContent) && !e.children.length).map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }).sort((a, b) => a[0] - b[0]))`));
        const step = pawn[1][0] - pawn[0][0]; await tap(...pawn[4]); await tap(pawn[4][0], pawn[4][1] - 2 * step); await wait(1800);
    },
    async calculator({ key }) { for (const one of "128*2.5") await key(one); await key("Enter"); await key("*"); },
    async studio({ run }) { await run(`document.querySelector(".ui-toggle").click()`); },       // dark
    async studio_phone(t) { await steps.studio(t); },
};
export default async t => {
    const { NAME, SIZE, OUT } = process.env, [width, height] = SIZE.split("x").map(Number);
    await t.size(width, height, true, true);
    await t.run("location.reload()"); await t.wait(600);                         // dark from the start, for who asks the system
    await t.run("document.fonts.ready.then(() => 0)"); await t.wait(1800);         // a font of Google may come
    await steps[NAME]?.(t);
    await t.run(`document.activeElement?.blur(); document.head.insertAdjacentHTML("beforeend", "<style>::-webkit-scrollbar { display: none }</style>")`);
    await t.wait(400); await t.picture(OUT);
    return 0;
};
