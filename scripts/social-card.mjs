// Renders one app's social share card to public/social/<slug>.png with headless Chrome.
// Usage: npm run social-card -- <slug>
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const root = new URL("../", import.meta.url);
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const keys = ["name", "headline", "subtitle", "priceLine", "title", "description", "alt", "icon", "screenshot", "colors"];
const run = promisify(execFile);

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dataUrl = async (path) => `data:image/png;base64,${(await readFile(new URL(path, root))).toString("base64")}`;

export async function cardHtml(app) {
    const missing = [...keys.filter((key) => !app[key]), ...["paper", "ink", "accent"].filter((key) => !app.colors?.[key])];
    if (missing.length) throw new Error(`Missing in src/social.json: ${missing.join(", ")}`);
    const { paper, ink, accent } = app.colors;
    return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:${paper};color:${ink};font-family:-apple-system,"SF Pro Display","Helvetica Neue",sans-serif}
main{position:absolute;left:72px;top:56px;width:660px;height:474px;display:flex;flex-direction:column}
main>*{flex-shrink:0}
.brand{display:flex;align-items:center;gap:18px;font-size:36px;font-weight:700}
.brand img{width:72px;height:72px;border-radius:17px}
h1{margin:auto 0;font-size:72px;font-weight:800;letter-spacing:-.03em;line-height:1.04;text-wrap:balance}
.subtitle{font-size:29px;font-weight:600}
.price{margin-top:10px;font-size:22px;color:${accent}}
.phone{position:absolute;right:72px;top:48px;width:336px;height:482px;overflow:hidden;border:10px solid ${ink};border-radius:48px}
.phone img{display:block;width:100%}
</style><body>
<main>
<div class="brand"><img src="${await dataUrl(app.icon)}" alt="">${escape(app.name)}</div>
<h1>${escape(app.headline)}</h1>
<p class="subtitle">${escape(app.subtitle)}</p>
<p class="price">${escape(app.priceLine)}</p>
</main>
<div class="phone"><img src="${await dataUrl(app.screenshot)}" alt=""></div>
<script>
const column = document.querySelector("main");
if (column.scrollHeight > column.clientHeight || column.scrollWidth > column.clientWidth) document.body.setAttribute("data-overflow", "");
</script>`;
}

export const cardHash = async (app) => createHash("sha256").update(await cardHtml(app)).digest("hex");

export async function render(slug, apps, outDir) {
    if (!Object.hasOwn(apps, slug)) throw new Error(`Unknown app "${slug}". Known apps: ${Object.keys(apps).join(", ")}`);
    const html = await cardHtml(apps[slug]);
    const work = await mkdtemp(join(tmpdir(), "social-card-render-"));
    try {
        const page = join(work, "card.html");
        await writeFile(page, html);
        const browse = (...args) => run(chrome, [
            "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
            "--window-size=1200,630", `--user-data-dir=${join(work, "profile")}`, ...args, pathToFileURL(page).href,
        ], { timeout: 60_000, maxBuffer: 32 * 1024 * 1024 });
        const { stdout } = await browse("--dump-dom");
        if (/<body[^>]*\sdata-overflow/.test(stdout)) {
            throw new Error(`The copy for "${slug}" does not fit on the card. Shorten the headline, subtitle or price line.`);
        }
        // Chrome exits 0 even when it cannot write, so save to our own folder first and copy from there.
        const shot = join(work, "card.png");
        await browse(`--screenshot=${shot}`);
        await mkdir(outDir, { recursive: true });
        await copyFile(shot, join(outDir, `${slug}.png`));
        await writeFile(join(outDir, `${slug}.hash`), `${await cardHash(apps[slug])}\n`);
    } finally {
        await rm(work, { recursive: true, force: true, maxRetries: 5 });
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const apps = JSON.parse(await readFile(new URL("src/social.json", root), "utf8"));
    try {
        await render(process.argv[2], apps, fileURLToPath(new URL("public/social/", root)));
        console.log(`Saved public/social/${process.argv[2]}.png`);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
