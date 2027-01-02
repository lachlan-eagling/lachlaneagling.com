import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { cardHash } from "./social-card.mjs";

const root = new URL("../", import.meta.url);
const read = (path, encoding) => readFile(new URL(path, root), encoding);
const apps = JSON.parse(await read("src/social.json", "utf8"));
const entities = { "&amp;": "&", "&#38;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#34;": '"', "&#39;": "'" };
const unescape = (text) => text.replace(/&(amp|#38|lt|gt|quot|#34|#39);/g, (entity) => entities[entity]);
const meta = (html, name) => [...html.matchAll(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`, "g"))].map(([, value]) => unescape(value));

for (const [slug, app] of Object.entries(apps)) {
    // Fails first, and names the app, if its settings are incomplete.
    const current = await cardHash(app).catch((error) => { throw new Error(`${slug}: ${error.message}`); });
    const html = await read(`dist/apps/${slug}/index.html`, "utf8");
    const png = await read(`dist/social/${slug}.png`);
    const version = createHash("sha256").update(png).digest("hex").slice(0, 8);
    const image = `https://lachlaneagling.com/social/${slug}.png?v=${version}`;
    const expected = {
        "og:title": app.title, "twitter:title": app.title,
        "og:description": app.description, "twitter:description": app.description,
        "og:image": image, "twitter:image": image,
        "og:image:width": "1200", "og:image:height": "630",
        "og:image:alt": app.alt, "twitter:image:alt": app.alt,
        "twitter:card": "summary_large_image",
    };
    for (const [name, value] of Object.entries(expected)) {
        assert.deepEqual(meta(html, name), [value], `${slug}: ${name}`);
    }
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], `${slug}: image size`);
    const rendered = (await read(`public/social/${slug}.hash`, "utf8")).trim();
    assert.equal(rendered, current, `${slug} card is out of date: run npm run social-card -- ${slug}`);
}
assert.deepEqual(meta(await read("dist/index.html", "utf8"), "twitter:card"), ["summary"]);
console.log(`Social cards OK: ${Object.keys(apps).join(", ")}`);
