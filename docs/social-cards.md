# Social share cards

A shared link to `lachlaneagling.com/apps/<slug>/` shows a large card, a title and a short hook. Copy lives in [src/social.json](../src/social.json). The card is a committed image at `public/social/<slug>.png`.

## Change a card

1. Edit the app's entry in `src/social.json`, or replace its screenshot.
2. Run `npm run social-card -- <slug>` and look at the image.
3. Run `npm run test:social`. It fails if you edited without re-rendering.
4. Commit the settings, the PNG and the `.hash` file together.

Rendering needs Google Chrome on a Mac (or set `CHROME_PATH`) and uses the Mac's system font.

## Add an app

1. Save one or two plain iPhone screenshots, without their own headline or frame, to `src/assets/social/<slug>/`. The command draws the iPhone around them.
2. Add an entry to `src/social.json`. Every field is required:

| Field | What it is |
|---|---|
| `name` | App name, next to the icon |
| `headline` | The large line on the card. Keep it under about 45 characters |
| `subtitle` | What the app is and where it runs |
| `priceLine` | Price or trial terms. Say if it is a subscription |
| `title` | Title under or over the card |
| `description` | One or two sentence hook |
| `alt` | What the image shows and says |
| `icon` | Path from the repo root, PNG |
| `screenshots` | One or two paths. With two, the first sits behind and the second in front |
| `colors` | `paper` (background), `ink` (text), `accent` (price line) |

3. On `src/pages/apps/<slug>.astro`, pass `social="<slug>"` to `Layout`.
4. Render and test as above.

## Check a live link

After deploying, paste the page address into a new post on X, and into Messages or Slack, without sending. X reportedly lays the title over the bottom of the image, so the text stops short of the bottom; only the phones run off it. Sites keep old previews for a while. If an old one shows, add `?1` to the end of the link you paste.
