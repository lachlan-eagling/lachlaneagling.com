# Social share cards for app pages

Date: 2 January 2027. Status: approved with new copy.

## Why

Posting an App Store link in a reply on X shows no preview. A link to a page we own should show a designed card and a short hook, and the method should work for every app in the portfolio.

## What gets built (in `lachlaneagling.com`)

- **One card template**, 1200 x 630: app icon and name, headline, one phone screenshot, small price line. The bottom edge stays clear, because X is reported to lay the title over it.
- **One settings file**, `src/social.json`: per app, the headline, hook, price line, colours, and screenshot.
- **One command**, `npm run social-card -- dewey`: renders the template with the installed Chrome and saves `public/social/dewey.png`. No new packages.
- **Page tags**: a page with a card gets `summary_large_image`, the image size and alt text, and its own social title and description. The browser title and search description stay as they are. Other pages are unchanged.
- **A check** that fails the build test if a configured page is missing a tag or its image.

## Dewey copy

- Headline: "Finally get through that pile of books."
- Social title: "Dewey: get through that pile of books"
- Hook: "Dewey helps you read a little each day, with timers, streaks and goals. No account, no feed."
- Price line on the card: "Subscription app. 7-day free trial for eligible new subscribers."

```text
+----------------------------------------------------------+
| [icon] Dewey                              +-----------+  |
|                                           |           |  |
| Finally get through                       |  phone    |  |
| that pile of books.                       |  library  |  |
|                                           |  shot     |  |
| Private book tracker for iPhone and iPad  |           |  |
| Subscription app. 7-day free trial...     |           |  |
|                                           +-----------+  |
+----------------------------------------------------------+
```

Colours follow the App Store images: paper, ink and amber. No gradients.

## Approaches

1. **Card on the product page (chosen).** No redirect, real content behind the link, reusable. One extra tap to the App Store.
2. **Share page that forwards to the App Store.** Fewer taps, but the forward runs in the browser and can flash a blank page.
3. **Both.** Most flexible, more to keep in step.

## Not doing

- Per-post or per-campaign card variants.
- Posting or scheduling anything.
- Cards for Rune and Cuppy here. The handoff prompt covers them.

## Things to know

- The website folder has uncommitted download-tracking work touching `Layout.astro` and `dewey.astro`. This work happens on a separate branch from `origin/main`, so whichever lands second needs a small merge.
- Until that tracking work ships, installs from a product page link are not credited to the `ny27-x` campaign.
- X and other sites keep old previews for a while. The image address includes a fingerprint of the image, so a re-rendered card gets a new one.
- Going live means pushing to the website's `main` branch, which needs a separate yes.

## Done when

The card renders at 1200 x 630, the built Dewey page carries the tags, and after deployment a test paste shows the card.
