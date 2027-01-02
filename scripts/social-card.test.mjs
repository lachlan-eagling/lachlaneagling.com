import assert from "node:assert/strict";
import { access, chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { cardHtml, render } from "./social-card.mjs";

const apps = JSON.parse(await readFile(new URL("../src/social.json", import.meta.url), "utf8"));
const tmp = await mkdtemp(join(tmpdir(), "social-card-"));
after(() => rm(tmp, { recursive: true, force: true }));

test("unknown app is named", () => assert.rejects(render("nope", apps, tmp), /Unknown app "nope"/));
test("missing key is named", () => assert.rejects(render("dewey", { dewey: { ...apps.dewey, headline: undefined } }, tmp), /headline/));
test("copy is escaped", async () => assert.match(await cardHtml({ ...apps.dewey, headline: 'Read "A & B" <now>' }), /Read &quot;A &amp; B&quot; &lt;now&gt;/));
test("overflow fails and saves nothing", async () => {
    await assert.rejects(render("dewey", { dewey: { ...apps.dewey, headline: "very long words ".repeat(30) } }, tmp), /does not fit/);
    await assert.rejects(access(join(tmp, "dewey.png")));
});
test("renders 1200x630", async () => {
    await render("dewey", apps, tmp);
    const png = await readFile(join(tmp, "dewey.png"));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
test("a save that fails is reported and leaves the hash alone", async () => {
    const image = join(tmp, "dewey.png");
    await writeFile(join(tmp, "dewey.hash"), "old\n");
    await chmod(image, 0o444);
    try {
        await assert.rejects(render("dewey", apps, tmp), /EACCES|EPERM/);
        assert.equal(await readFile(join(tmp, "dewey.hash"), "utf8"), "old\n");
    } finally {
        await chmod(image, 0o644);
    }
});
const phones = (html) => html.match(/<div class="phone/g)?.length;
const shot = "src/assets/social/dewey/library.png";
test("draws one phone per screenshot", async () => {
    assert.equal(phones(await cardHtml({ ...apps.dewey, screenshots: [shot] })), 1);
    assert.equal(phones(await cardHtml({ ...apps.dewey, screenshots: [shot, shot] })), 2);
});
test("only one or two screenshots are accepted", async () => {
    for (const screenshots of [[], [shot, shot, shot], shot]) {
        await assert.rejects(cardHtml({ ...apps.dewey, screenshots }), /one or two screenshots|screenshots/);
    }
});
