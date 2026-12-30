// Opens a page in a Chromium without a window, and gives what it wrote: node web.mjs page.html [steps.mjs]
// `steps.mjs` exports a function that gets { run, picture, size, wait, key, tap, drag, write }. The code of the end is how many lines have FAIL, or an error.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [page, steps] = process.argv.slice(2);
const own = mkdtempSync(join(tmpdir(), "carla-web-"));
const browser = spawn(process.env.CHROMIUM ?? "chromium", ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + own, "--no-first-run", "--hide-scrollbars", "--window-size=1000,760", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0, ended;
const over = new Promise(r => ended = r);
const limit = setTimeout(() => { console.log("FAIL  it took too long"); bad++; ended(); }, Number(process.env.LIMIT ?? 60) * 1000);
try {
    const address = await new Promise((yes, no) => { let said = ""; browser.stderr.on("data", d => { said += d; const m = /ws:\/\/\S+/.exec(said); if (m) yes(m[0]); }); browser.on("exit", () => no(new Error("chromium didn't open\n" + said))); });
    const port = new URL(address).port, list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const wire = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl);
    await new Promise(r => wire.onopen = r);
    let id = 0; const waiting = new Map();
    const ask = (method, params = {}) => new Promise((yes, no) => { waiting.set(++id, [yes, no]); wire.send(JSON.stringify({ id, method, params })); });
    const say = line => { console.log(line); if (/FAIL|^panic/.test(line)) bad++; if (/passed$/.test(line)) ended(); };
    wire.onmessage = ({ data }) => {
        const m = JSON.parse(data);
        if (m.id) { const [yes, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : yes(m.result); return; }
        if (m.method === "Runtime.consoleAPICalled") say(m.params.args.map(a => a.value ?? a.description).join(" "));
        if (m.method === "Runtime.exceptionThrown") { const e = m.params.exceptionDetails; say("FAIL  " + (e.exception?.description ?? e.text)); if (!steps) ended(); }
        if (m.method === "Page.javascriptDialogOpening") ask("Page.handleJavaScriptDialog", { accept: true });
    };
    await ask("Runtime.enable"); await ask("Page.enable");
    await ask("Page.navigate", { url: pathToFileURL(resolve(page)).href + (steps ? "" : "#sized") });
    if (steps) {
        const run = async code => { const r = await ask("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
        const tools = {
            run, wait,
            size: (width, height, mobile = false, dark = false) => Promise.all([ask("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile }), ask("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] })]),
            picture: async name => writeFileSync(name, Buffer.from((await ask("Page.captureScreenshot")).data, "base64")),
            tap: async (x, y) => { for (const type of ["mousePressed", "mouseReleased"]) await ask("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await wait(60); },
            drag: async (x, y, to_x, to_y) => { const at = (type, x, y, buttons) => ask("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 }); await at("mousePressed", x, y, 1); for (const part of [.3, .7, 1]) await at("mouseMoved", x + (to_x - x) * part, y + (to_y - y) * part, 1); await at("mouseReleased", to_x, to_y, 0); await wait(60); },
            write: words => ask("Input.insertText", { text: words }),
            key: async (key, modifiers = 0) => { const code = { Enter: 13, Escape: 27, Tab: 9 }[key] ?? key.toUpperCase().charCodeAt(0); await ask("Input.dispatchKeyEvent", { type: "keyDown", key, modifiers, windowsVirtualKeyCode: code, text: key === "Enter" ? "\r" : undefined }); await ask("Input.dispatchKeyEvent", { type: "keyUp", key, modifiers, windowsVirtualKeyCode: code }); await wait(60); },
        };
        await wait(500);
        bad += await (await import(pathToFileURL(resolve(steps)).href)).default(tools);
    } else await over;
} catch (e) { console.log("FAIL  " + (e.stack ?? e)); bad++; }
clearTimeout(limit);
const gone = new Promise(r => browser.on("exit", r));
browser.kill(); await Promise.race([gone, wait(3000)]);
rmSync(own, { recursive: true, force: true });
process.exit(Math.min(bad, 100));
