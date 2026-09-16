import { readFile } from "node:fs/promises";

const page = await readFile("src/pages/apps/dewey.astro", "utf8");
const appStoreUrl =
    "https://apps.apple.com/us/app/dewey-reading-tracker/id6776903434";

if (!page.includes(`href=\"${appStoreUrl}\"`)) {
    throw new Error("Dewey page must link to its App Store listing.");
}

if (!page.includes("Download on the App Store")) {
    throw new Error("Dewey page must use the App Store download call to action.");
}

if (page.includes("Public Beta") || page.includes("View in TestFlight")) {
    throw new Error("Dewey page must not retain beta or TestFlight treatment.");
}
