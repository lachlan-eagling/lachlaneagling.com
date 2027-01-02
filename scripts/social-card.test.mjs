import assert from "node:assert/strict";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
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
