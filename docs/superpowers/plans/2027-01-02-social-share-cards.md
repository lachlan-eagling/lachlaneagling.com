# Social Share Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A shared link to `lachlaneagling.com/apps/dewey/` shows a designed large card and hook, by a method that other apps reuse with one settings entry.

**Architecture:** `src/social.json` holds each app's copy. A local script renders it to a committed PNG with headless Chrome. `Layout.astro` emits the large-card tags for pages that pass `social="<slug>"`.

**Tech Stack:** Astro 5 static site, Node 22+ (`node:test`), installed Google Chrome. No new packages.

**Spec:** [2027-01-02-social-share-cards-design.md](../specs/2027-01-02-social-share-cards-design.md)

## Global Constraints

- Repo: `lachlaneagling.com`. Work in a new worktree `~/dev/lachlaneagling.com-social-cards`, branch `claude/social-cards`, from `origin/main`. Do not touch the main checkout's uncommitted work.
- Stage by explicit path. No push or deploy without the user's yes.
- No new npm packages, no client-side JavaScript on the site, no gradients.
- Card is 1200 x 630 PNG. Nothing but background in the bottom 100 px.
- Headline: "Finally get through that pile of books."
- Social title: "Dewey: get through that pile of books"
- Hook: "Dewey helps you read a little each day, with timers, streaks and goals. No account, no feed."
- Subtitle: "Private book tracker for iPhone and iPad"
- Price line: "Subscription app. 7-day free trial for eligible new subscribers."
- The browser `<title>`, meta description and JSON-LD stay as they are.

## Review Focus

1. A longer headline on another app spills off the card: the command must fail, not save a clipped image (Task 1).
2. Settings or artwork edited without re-rendering: the check must fail (Task 2).
3. A re-rendered card keeps the old address and X shows the cached one: the image URL must change with the image (Task 2).
4. A misspelt app name or missing settings key: a clear error naming it (Task 1).
5. A quote or `&` in copy breaks the card or tags: it must render as typed (Task 1).

---

### Task 1: Card settings and renderer

**Files:**
- Create: `src/social.json`, `scripts/social-card.mjs`, `scripts/social-card.test.mjs`, `src/assets/social/dewey.png` (copy of Dewey's `AppStore/Screenshots/Source/iphone/library-light.png`), `public/social/dewey.png`, `public/social/dewey.hash`
- Modify: `package.json`
- Move in from the Dewey worktree: the spec and this plan, into `docs/superpowers/`

**Interfaces:**
- `src/social.json`: `{ "<slug>": { name, headline, subtitle, priceLine, title, description, alt, icon, screenshot, colors: { paper, ink, accent } } }`; `icon` and `screenshot` are repo-relative paths. Take Dewey's colours from `docs/campaigns/new-year-2027/pins/source/pin-01.html` and `base.css` in the Dewey repo.
- `scripts/social-card.mjs` exports:
  - `cardHtml(app: object): Promise<string>`, self-contained HTML with images as data URLs and copy HTML-escaped
  - `cardHash(app: object): Promise<string>`, SHA-256 of `cardHtml(app)`
  - `render(slug: string, apps: object, outDir: string): Promise<void>`, writes `<slug>.png` and `<slug>.hash`
- `CHROME_PATH` overrides the default macOS Chrome path.

- [ ] **Step 1: Write the failing tests** in `scripts/social-card.test.mjs`

```js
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
```

- [ ] **Step 2:** Add `"social-card": "node scripts/social-card.mjs"` and `"test:social": "node --test scripts/social-card.test.mjs && npm run build && node scripts/check-social-cards.mjs"` to `package.json`. Run `node --test scripts/social-card.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `scripts/social-card.mjs` with the layout in the spec. For the fit check, a script inside the card marks `<body data-overflow>` when text passes the column or the bottom 100 px; read it with Chrome `--dump-dom` before `--screenshot`.
- [ ] **Step 4:** Run the tests. Expected: 5 pass.
- [ ] **Step 5:** Run `npm run social-card -- dewey`, open the PNG, check it by eye at full size and at 400 px wide, and send it to the user.
- [ ] **Step 6:** Commit the files above: `Add social card renderer and Dewey card`.

### Task 2: Page tags and build check

**Files:**
- Create: `scripts/check-social-cards.mjs`, `docs/social-cards.md` (how to add an app, re-render, and test a pasted link)
- Modify: `src/layouts/Layout.astro`, `src/pages/apps/dewey.astro`, `README.md`

**Interfaces:**
- Consumes: `src/social.json`, `cardHash`, `public/social/<slug>.png|.hash`.
- Produces: `Layout` prop `social?: string`. When set: `og:title`/`twitter:title` = `title`; `og:description`/`twitter:description` = `description`; `og:image`/`twitter:image` = `<site>/social/<slug>.png?v=<first 8 of the PNG's SHA-256>`; `og:image:width` 1200; `og:image:height` 630; `og:image:alt` and `twitter:image:alt` = `alt`; `twitter:card` = `summary_large_image`. An unknown slug fails the build.

- [ ] **Step 1: Write the failing check.** For every slug in `social.json`, on `dist/apps/<slug>/index.html`: assert each tag above exactly once with those values (HTML-unescaped); `?v=` matches the built PNG; the PNG is 1200 x 630; `public/social/<slug>.hash` equals `cardHash(app)`, with message `run npm run social-card -- <slug>`. On `dist/index.html`: assert `content="summary"` remains.
- [ ] **Step 2:** Run `npm run test:social`. Expected: FAIL on `twitter:card`.
- [ ] **Step 3:** Add the `social` prop. In `dewey.astro`, pass `social="dewey"` and drop its `ogImage` and `og:image:alt` meta.
- [ ] **Step 4:** Run `npm run test:social`, `npm run test:dewey` and `npm run test:privacy`. Expected: all pass.
- [ ] **Step 5:** Write the doc, link it from `README.md`, commit: `Show a large social card for Dewey`.

## After the tasks

Review the card with the user and refine it. Push only on their yes, then test a pasted link on X. The handoff prompt for other apps follows once they are happy with the result.
