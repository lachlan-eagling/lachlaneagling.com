import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";

const privacyPages = ["cuppy", "dewey", "rune"];

for (const app of privacyPages) {
	const html = await readFile(
		new URL(`../dist/apps/${app}/privacy/index.html`, import.meta.url),
		"utf8",
	);

	assert.doesNotMatch(
		html,
		/window\.posthog/,
		`PostHog must not load on /apps/${app}/privacy`,
	);
}

const homepage = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
assert.match(homepage, /window\.posthog/, "PostHog must remain enabled on non-privacy pages");
