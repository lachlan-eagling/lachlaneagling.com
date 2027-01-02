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
const keys = ["name", "headline", "subtitle", "priceLine", "title", "description", "alt", "icon", "screenshots", "colors"];
const run = promisify(execFile);

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dataUrl = async (path) => `data:image/png;base64,${(await readFile(new URL(path, root))).toString("base64")}`;

export async function cardHtml(app) {
    const missing = [...keys.filter((key) => !app[key]), ...["paper", "ink", "accent"].filter((key) => !app.colors?.[key])];
    if (missing.length) throw new Error(`Missing in src/social.json: ${missing.join(", ")}`);
    if (!Array.isArray(app.screenshots) || ![1, 2].includes(app.screenshots.length)) {
        throw new Error("Give one or two screenshots in src/social.json");
    }
    const { paper, ink, accent } = app.colors;
    const layout = app.screenshots.length === 1 ? ["solo"] : ["back", "front"];
    const phones = await Promise.all(app.screenshots.map(async (path, i) =>
        `<div class="phone ${layout[i]}"><div class="screen"><img src="${await dataUrl(path)}" alt=""><i class="island"></i></div></div>`));
    return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:${paper};color:${ink};font-family:-apple-system,"SF Pro Display","Helvetica Neue",sans-serif}
main{position:absolute;left:72px;top:56px;width:590px;height:474px;display:flex;flex-direction:column}
main>*{flex-shrink:0}
.brand{display:flex;align-items:center;gap:18px;font-size:36px;font-weight:700}
.brand img{width:72px;height:72px;border-radius:17px}
h1{margin:auto 0;font-size:66px;font-weight:800;letter-spacing:-.03em;line-height:1.04;text-wrap:balance}
.subtitle{font-size:29px;font-weight:600}
.price{margin-top:10px;font-size:22px;color:${accent}}
/* An iPhone drawn in CSS: metal edge, black bezel, side buttons and Dynamic Island. */
.phone{position:absolute;width:272px;padding:9px;background:#08090b;border:3px solid #6d6a66;border-radius:48px;box-shadow:0 22px 44px rgba(10,14,26,.28)}
.phone::before,.phone::after{content:"";position:absolute;width:4px;background:#6d6a66;border-radius:2px}
.phone::before{left:-7px;top:106px;height:48px;box-shadow:0 60px 0 #6d6a66}
.phone::after{right:-7px;top:134px;height:76px}
.screen{position:relative;overflow:hidden;border-radius:37px;aspect-ratio:1320/2868}
.screen img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.island{position:absolute;top:8px;left:50%;width:76px;height:22px;margin-left:-38px;background:#000;border-radius:11px}
.back{left:710px;top:46px;transform:rotate(-8deg)}
.front{left:892px;top:104px;transform:rotate(7deg)}
.solo{left:820px;top:52px;transform:rotate(5deg)}
</style><body>
<main>
<div class="brand"><img src="${await dataUrl(app.icon)}" alt="">${escape(app.name)}</div>
<h1>${escape(app.headline)}</h1>
<p class="subtitle">${escape(app.subtitle)}</p>
<p class="price">${escape(app.priceLine)}</p>
</main>
${phones.join("\n")}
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
