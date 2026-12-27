import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const html = await readFile(new URL("apps/dewey/index.html", dist), "utf8");
const canonical = "https://lachlaneagling.com/apps/dewey/";
const store = "https://apps.apple.com/app/id6776903434";

assert.match(html, /<title>Dewey.*Reading Tracker/);
assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
assert.ok(html.includes('name="apple-itunes-app" content="app-id=6776903434"'));
assert.doesNotMatch(html, /\b(preview|beta|TestFlight)\b|awaiting App Store review/i);

const links = [...html.matchAll(/<a href="([^"]+)"[^>]*>Download on the App Store<\/a>/g)];
assert.deepEqual(links.map(([, href]) => href), [store, store]);

const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(schema["@type"], "MobileApplication");
assert.equal(schema.url, canonical);
assert.equal(schema.downloadUrl, store);
assert.equal(schema.offers.url, store);
for (const asset of [schema.image, schema.screenshot]) {
    await access(new URL(new URL(asset).pathname.slice(1), dist));
}

for (const [device, count] of [["iPhone", 10], ["iPad", 8]]) {
    const screenshots = [...html.matchAll(/<img [^>]*alt="([^"]+)"[^>]*>/g)]
        .filter(([, alt]) => alt.endsWith(`in Dewey on ${device}`));
    assert.equal(screenshots.length, count, device);
    for (const [tag] of screenshots) {
        assert.match(tag, /srcset="[^"]+\.webp /);
    }
}
const sitemap = await readFile(new URL("sitemap.xml", dist), "utf8");
assert.ok(sitemap.includes(`<loc>${canonical}</loc>`));
