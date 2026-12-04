# Hilora — Animation handoff

All motion is plain JavaScript using **GSAP 3** (`npm i gsap`). It works with any
framework or none. ScrollTrigger and SplitText ship with GSAP and are free.

```
src/animations/
  index.js       entry: registers plugins, handles reduced motion + touch devices
  header.js      header / promo bar entrance, mobile menu
  hero.js        hero entrance timeline + scroll parallax
  hero-search.js hero search demo: typing, search press, results reel (QUERIES data)
  hero-backdrop.js hero dot grid that ripples when the demo searches
  dot-grid.js    reusable canvas dot grid with ripples (hero + How it works)
  creds.js       "Credentials checked with" band: seamless marquee, hover slow-down
  verify.js      "How we verify" heading, step cards, mini UI stories, panel loops
  featured.js    Featured profiles: photo-card carousel with a detail panel
  save.js        reusable Save ⇄ Saved toggle
  different.js   "What makes us different" cards: scroll-in, hover corners and gestures
  fields.js      "Browse by field" expanding photo panels
  cta.js         "Hiring or getting hired?" CTA (results mock) + footer entrance
  magnetic.js    reusable magnetic button         (add data-magnetic)
  utils.js       shared helpers (sheen sweep, count-up, confetti burst)

src/sound.js     interface click sound + haptics, off by default (sound toggle)
```

Each file has a `CONFIG` object at the top for durations, easing and distances.
Change values there rather than inside the code.

## Page loader (`src/loader.js`)

A white screen with the logo and a thin lilac line holds the page, with
scrolling locked (`html.is-loading`), until what the hero needs is ready: the
hero/header fonts (Bitter 400, Figtree 400/600, DM Sans 400) and the woman photo
and background pattern. The line fills as each finishes. Then the
animations are set up, the loader fades and lifts (0.35s) and the hero intro plays
underneath. Scrolling stays locked until the search demo starts typing (the
`hero:typing` event from `hero-search.js`, ~0.5s later; 1.5s at most), so nobody
scrolls past the hero before it comes alive.

- Shows for at least 0.25s (no flash) and at most 2.5s (a slow asset never traps
  anyone).
- The markup and its styles are inline in `index.html` so it paints before the
  main CSS/JS. Without JS it never shows.
- On load the page starts at the top (`history.scrollRestoration = "manual"`),
  unless the URL has a `#section`.

**Loading budget:** images below the hero are `loading="lazy" decoding="async"`;
photos and the background pattern are WebP (the pattern went 123KB → 20KB);
Google Fonts only requests weights in use.

## Global rules

- **Reduced motion:** if the OS setting "Reduce motion" is on, everything shows
  instantly with no movement (`gsap.matchMedia` in `index.js`).
- **Touch devices:** tilt and magnetic effects only run on devices that can hover.
- **No flash on load:** `<html>` gets a `js` class inline in `<head>`, and
  `.js [data-anim] { visibility: hidden }` hides animated sections until GSAP
  shows them. Without JS, the page renders normally.
- Only `transform`, `opacity` and `clip-path` are animated, so it stays smooth.
- Entrance tweens on elements that also have a CSS hover transform use
  `clearProps: "transform"`, otherwise GSAP's leftover inline transform would
  override the hover.

## Header + promo bar (`header.js`)

| Element | Trigger | Motion |
|---|---|---|
| `.site-header` | page load | slides down from -100%, 0.8s `power3.out` |
| logo, nav links, buttons | page load | fade + drop 12px, 0.05s stagger |
| `.promo-bar` | page load | clip-path reveal top→bottom, 0.7s |
| `#mobile-menu` | menu toggle | height 0→auto, links slide in from left (0.04s stagger) |
| nav link hover | hover | lilac underline draws in L→R (CSS) |
| `More` chevron | hover | rotates 180° (CSS) |
| header shadow | scroll > 8px | `.is-scrolled` adds a soft shadow (`src/header.js`) |

## Hero (`hero.js` + `hero-search.js`)

> Built from the shared screenshot of the new design (Figma API limit). The woman
> is the transparent export from Figma (`public/assets/hero-v2/woman.webp`).

Intro timeline (starts 0.1s after the loader lifts):

| t (s) | Element | Motion |
|---|---|---|
| 0 | headline words | rise out of a mask, 0.08s stagger |
| 0.3 | woman | rises 60px + fades in, `expo.out` |
| 0.45–0.7 | subtitle, search bar, Popular chips | fade up in turn |
| 0.15 | search demo | starts: the pill fades in (0.25s) and typing begins straight away, so the first letter shows ~0.5s after the loader lifts and results arrive at ~3.75s |

**Search demo** (`hero-search.js`), one run per query, looping through `QUERIES`:

| Step | What happens |
|---|---|
| 1. Type | Grey frosted pill (thin light border) fades in with a soft aurora glow under it, and types the query (14–32ms per character) with a glowing caret. Long queries scroll, with the left edge fading. |
| 2. Search | The pill stretches (493 → 600px) and a gradient **Search** button slides in, holds, then is pressed: squeeze, ripple, low click. |
| 3. Searching | A glowing progress line runs along the pill's bottom edge (0.9s) while a status chip steps through the query's `status` lines, e.g. "Searching 2,431 verified profiles… → Checking ICAN records… → 14 matches" (dot turns green), with a sheen across the pill. |
| 4. Results | Pill, status and glow dissolve; the results **deal out of the pill** into the reel, centre card first. |
| 5. Reel | Every 2.4s the list steps up (0.8s `power3.inOut`). The card in the middle becomes the **focus card**: grows, turns white, lavender-to-pink gradient ring + glow, Verified/Boosted badges, a **"% match"** chip, and a scan line sweeps across it. ±2 cards blur (3px) and fade to 45%. Each landing bumps the card and clicks (if sound is on). **Layers:** only the focus card sits in front of the woman (z-index 10); the rest of the list passes behind her (1–4), and cards swap layers halfway through each step. The search pill, its glow and status stay in front of her (6–7). |
| 6. Next | After 4 steps the cards fold back into the pill, the text erases, and the next query runs. |

**Interactive:**
- **Popular chips** (`data-demo-query="0|1|2"`) run that query immediately.
- **The hero search bar**: type anything and press SEARCH; the pill types *your*
  words and shows the closest result set (keyword match via each query's `keywords`).
  In production, point these at real search instead.
- **Click any card** in the reel to bring it into focus.
- Hovering the demo pauses it; it also pauses off-screen.

The focus morph is one CSS variable, `--f` (0 = list card, 1 = focus card).
Reduced motion: no typing; the first query's results show in place.

**Sound** (`src/sound.js`): **off by default**, toggle at the hero's bottom-right
(icon-only on small screens). A small synthesised "tech UI" set (Web Audio, no files):

| Sound | When | How it's made |
|---|---|---|
| `key()` | each typed character | 12ms band-passed noise tick, randomised 3.8–5.6kHz, throttled |
| `press()` | Search button pressed | noise transient + FM "thunk" (300 → 120Hz) + short resonant square blip |
| `success()` | "N matches" | rising three-note triangle chime (E6 → A6 → D7) with a faint overtone |
| `lock()` | a card locks into focus | high-pass transient + two-step resonant square chirp + soft sub drop |

Everything runs through a gentle compressor; overall level is `MASTER_VOLUME`.
Nothing plays until the visitor has interacted with the page (browser rule).
Haptics (`navigator.vibrate`) only fire on touch devices. Turning sound on plays the
success chime as confirmation. The choice is remembered in localStorage.

**Data:** `QUERIES` holds three placeholder searches (ICAN accountants, software
engineers, COREN civil engineers), each with `text`, `keywords`, `status` and
`results` (name, role, img, match, boosted). Replace with real data.

**Background texture** (behind the content, all decorative):

- **Light pools (static, CSS):** a soft lavender-pink glow behind the demo and a
  faint cool-blue glow behind the headline (`.hero__glow--warm/--cool`).
- **Grain (static, CSS):** an SVG fractal-noise tile at 24% opacity, `overlay`
  blend (`.hero__grain`), to take the flatness off the navy.
- **Dot grid (`hero-backdrop.js`, built on `dot-grid.js`):** a 26px grid of tiny dots on a canvas, drawn
  once, fading to nothing at the edges and slightly stronger around the demo. It
  only animates when the demo fires `hero:search`: on **press** a lavender ripple
  expands from the search pill (760px/s), and on **found** a softer second ripple
  follows. The canvas goes idle again when the ripple has passed. Skipped while the
  tab is hidden; static with reduced motion.

Scroll: the background pattern moves down 120px and the text block fades to 0.25
as the hero scrolls away.

## Credentials band (`creds.js`)

Replaces the old stats strip, directly under the hero. A navy band with a lilac
**CREDENTIALS CHECKED WITH** label and a slow marquee of the 12 bodies Hilora checks
with. Each item shows the verified badge, the **acronym** and the **full name**
(COREN, ICAN, MDCN, NMCN, NBA, CIPM, PCN, CITN, QSRBN, ARCON, ANAN, MLSCN).

- **Loop:** the list is cloned once and moved left at **38px/s** (`CONFIG.speed`),
  so it reads the same at any width and never shows a gap. Edges fade out with a CSS
  mask.
- **Hover:** the loop eases to a stop (`timeScale → 0` over 0.6s); the item under
  the cursor brightens while the others dim to 45%. Leaving eases it back up.
- **Entrance:** label and strip fade up when the band reaches 92% of the viewport.
- Pauses off-screen. Reduced motion: no loop, the strip scrolls sideways by hand.
- Phones: the label sits above the strip.

## How verification works (`verify.js`)

Illustrated timeline. The four hand illustrations (`public/assets/how/`) are the
Figma exports: 140×140 with a white circle, shown as white badges with a faint
lilac edge. They're 1x exports; swap in 2x/3x versions (same names) for retina.

Layout: intro pinned on the left (`position: sticky; top: 140px`) with a soft lilac
circle behind it; four numbered steps (illustration, title, text) down a lilac rail
on the right. The section uses `overflow: clip` (not `hidden`) so the sticky intro
keeps working.

| Trigger | Motion |
|---|---|
| section reaches 75% of the viewport (once) | eyebrow, title lines (masked), lead and "Get verified →" reveal |
| scrolling | the rail (sized in JS from the first dot's centre to the last) fills, scrubbed to the scrollbar |
| a step's top crosses 55% of the viewport | that step comes **into focus**; the other three are **greyed out** (`.is-dim`: 32% opacity + grayscale, 0.5s CSS transition). Exactly one step is in focus at a time (step 1 until the next one crosses). |
| a step comes into focus | its illustration **eases up into place**: from 14px lower and -4° to rest, 0.8s `back.out(1.6)` |

**Background** (decorative, behind the content), same recipe as the hero for a
light section: the lilac circle top-left, a soft lilac-pink light pool lower right,
fine grain (`multiply`, 6%), and a faint lilac dot grid (`dot-grid.js`). Each time a
new step comes into focus, a soft lilac ripple runs through the grid from that
step's dot (650px/s); otherwise the grid is still.

Hover: the "Get verified" arrow nudges right.
Reduced motion / no JS: nothing is greyed out; all steps show in colour.
Phones: the intro stops being sticky and sits above the steps; smaller dots.

## Featured profiles (`featured.js`)

Client-requested style: photo cards on navy (hero pattern + a warm glow), with the
lilac corner brackets fixed in the middle like a viewfinder.

**Cards:** full-bleed portrait photo, navy fade, name (Fira Sans Extra Condensed),
role, Verified/Boosted badges. The card in the frame is the **featured card**:
bigger (236×289 → 351×300 photo, 351×458 with the panel), deep violet fade,
and a **white detail panel** below the photo with the full profile details:
location · experience, a privacy note ("Name shared once they accept your
request"), credential chips, **View profile** and **Save**.

**Names are blurred** (`.fp__name-text`, `filter: blur(6–7px)`) behind a small
lock icon, because names are only shared once the professional accepts. The
blurred text is `aria-hidden`; screen readers hear "Name hidden until they accept
your request" instead. Swap in real initials or drop the blur once a request is
accepted.

The morph is one CSS variable per card, `--f` (0 = side card, 1 = featured):
width, photo height, corner radius, shadow, fades, type size and the panel height
(0 → 158px) all follow it. Only the featured card's panel is focusable (`inert` on
the others).

| Trigger | Motion |
|---|---|
| section reaches 72% of the viewport (once) | heading reveals; the featured card rises in, the side cards **deal out** from behind it (rotated ±7°), the brackets snap in |
| every 4.2s (`CONFIG.interval`) | the row slides one card left (1.15s `expo.inOut`). The incoming card grows and its panel opens; the outgoing card's panel folds away. Brackets let go (scale 1.06, 35%) and snap back (`back.out`). The new card's details fade up in turn. |
| click a side card | it slides into the frame (two steps away = one longer slide) |
| pointer over the row | autoplay pauses; it also pauses off-screen |

The five cards are cloned once so the loop can wrap off-screen. People: Bola A.
(Medical Doctor), Olumide K. (Barrister), Ngozi O. (Structural Engineer), Kunle B.
(Clinical Pharmacist), Daniel E. (Graduate Civil Engineer). Ngozi and Daniel also
appear in the hero's search results with the same roles. Placeholder data.

Save (`save.js`): Save ⇄ Saved with the bookmark fill and a tiny burst; hook it up
to the real save endpoint. Reduced motion / no JS: a static row with the middle
card featured and its panel open. Phones: the row scales down (zoom) with the
featured card centred and the outer cards cropped.

## What makes us different (`different.js`)

Background: a cool off-white (`#f6f5fb`) with a lilac light pool top-left, a
faint coral one bottom-right, a still lilac dot grid fading out from the top
right, and fine grain. All CSS, nothing moves.

Six feature cards in a 3×2 grid (2 columns on tablets, 1 on phones). The heading
sits left; a short lead and a "How Hilora works" link sit right.

Each card is outlined (1px, 16px radius): an **illustration panel** on top
(neutral grey with a still dot grid that fades out towards the edges), then the
**title** and one line of copy.

| Trigger | Motion |
|---|---|
| section reaches 72% of the viewport (once) | eyebrow, title lines, lead and link reveal; then the cards rise in, in reading order (0.08s apart). In each, the illustration settles, then title and copy rise |
| mouse enters a card | the outline darkens and the **lilac corner brackets** (the same pieces as the Featured frame) snap in around the card, 10px out, with a slight overshoot. Both are pure CSS. The illustration makes one short, damped gesture (`data-gesture`): **slide** (bounty note slides out), **press** (escrow lock clicks shut), **toss** (cap lifts and settles), **tilt** (she adjusts the mask), **lift** (dossier held up), **pass** (ID card passes across). A gesture always finishes before it can replay. |

Gestures use one move out (`power2.out`) and one precise return (`power3.inOut`),
with no bounce or wobble, to keep the section calm and corporate. No shadows.

**Illustrations:** `public/assets/different/ill-*.webp`, trimmed from the 1150px
Figma exports and sized so they carry the same visual weight (by inked area, max
176×120), saved at 2x. They're flat, so each gesture moves the whole picture. With
layered SVG exports, the gestures can move single parts instead (the mask
dropping over the eyes, the check popping): swap the `<img>` for the inline SVG
and target its groups in `GESTURES`.

Reduced motion / no JS: everything shows, no movement. Touch screens: scroll-in
only; no corners or gestures.

## Browse by field (`fields.js`)

Expanding photo panels (the pattern from skillex.webflow.io's hero): twelve tall
panels in one row, 440px high. **One field is open**: wide, its photo settled,
with the field name, "N verified sample profiles" as a subtext and a Browse
pill. The others are strips (up to 76px wide) with the name running up a navy tab.
The head is title left, lead + "See all fields" right.

The width change is pure CSS: every panel is `flex: 1 1 0` and the open one gets
`flex-grow: var(--open-grow)` with a 0.75s transition. JS sets `--open-grow` from
the row width so closed strips stay ~56px (48px ≤1180px) at any width.

| Trigger | Motion |
|---|---|
| section reaches 75% of the viewport (once) | eyebrow, title lines, lead and link reveal; the panels rise in from the left (0.05s apart), then the open panel's details fade up |
| mouse over a strip (90ms hover intent) | that panel opens, the previous one closes; the last one hovered stays open. As it opens: the photo settles from 1.1 zoom and full colour returns (CSS), the navy tab drops away, then name, subtext and Browse rise in |
| click / tap / Enter on a panel | opens it. The panel is a `<button>` and **never navigates**: only the **Browse** link inside the open panel does. Closed panels' details are `inert`, so Tab reaches each panel's button and then the open panel's Browse. |

**Phones / tablets (≤900px):** the same panels stacked as 64px rows; the open one
is 320px tall, the name reads horizontally.

**Photos:** `public/assets/fields/*.webp` (max 1100px, lazy-loaded). **FMCG & Food** and
**Supply Chain & Logistics** don't have photos yet: they use a navy stand-in with
the hero pattern (`.field__img--stand-in`, marked `TODO: photo needed` in the
HTML). Swap in an `<img class="field__img">` when the photos arrive.

Reduced motion: panels still open and close (instantly); no scroll-in or count.

## Get started CTA + footer (`cta.js`)

Get started uses the footer's navy (`#09095a`) so the two read as one closing
block; the footer's hero pattern fades in from its top edge (CSS mask), and the
footer paints a 2px navy edge upwards so no hairline shows between them.

> Built from the full-page screenshot because the Figma API limit was reached;
> spacing and sizes are measured from it and may be a few px off the Figma file.

CTA scroll-in (once at 75% of the viewport):

| t (s) | Element | Motion |
|---|---|---|
| 0 | eyebrow | fade + rise 16px |
| 0.1 | title | line rises out of a mask |
| 0.3 | the two cards | rise 50px + fade, 0.12s apart (`clearProps` so CSS hovers keep working) |
| 0.75 | browser mock | slides in from the bottom-right (x 60, y 50) |
| 1.0 | "86 verified" | counts up from 0 |
| 1.1 | result rows | load in one by one (0.12s apart) |
| 2.2 | result list | starts stepping |

**Result list:** every 2.2s the list moves up one row (0.7s `power3.inOut`), like
new verified profiles arriving. The four rows are duplicated once so it loops
seamlessly. It pauses while the employer card is hovered and while the section is
off-screen.

Hover (CSS): buttons lighten; press scales to 0.98.

**Footer** (once at 90% of the viewport): brand block, the three link columns and
the copyright fade up 24px, 0.1s apart. Link hover: a lilac underline draws in
left to right (same as the header nav). The logo is the header SVG rendered white
with a CSS filter.

---

# Marketplace: customer side (`contractors/`)

Built from the Figma page "Customer" (file GXTYqmOtOTaSpffO9wdeVC, node 307:530).
Snapshots of all 46 screens, the layer map and each screen's text are in
`figma-exports/customer/` (not committed).

**Pages** (Vite multi-page, see `vite.config.js`):

| Page | Figma | File |
|---|---|---|
| Contractors directory | J12-00 | `contractors/index.html` |
| Find contractors / Results | J12-01 | `contractors/results.html` (`?trade=&area=&page=`, `?add=<id>`) |
| Contractor profile | J12-02 | `contractors/profile.html` (`?id=<contractor>`, Chinedu by default) |
| Compare quotes | J12-04 | `contractors/quotes.html` (`?quotes=1|2|3` jumps to a state) |
| Book and pay | J12-05 | `contractors/checkout.html` (`?q=chinedu|emmanuel|tunde`) |
| Booking (12 states) | J12-06a–k, H4, I2 | `contractors/booking.html` (`?state=<name>`) |
| My job bookings | J12-13 | `contractors/jobs.html` (`?tab=past`) |
| Messages | J12-07, J12-07b | `contractors/messages.html` (`?thread=chinedu|emmanuel|tunde|support`) |

**Shared parts:** `partials/market-head.html`, `market-header.html` and
`market-footer.html` are dropped into each page by a small include step in
`vite.config.js` (`<!-- @include partials/… -->`). Styles: `src/styles/market.css`
(on top of `tokens.css`, `base.css`, `header.css`). Script: `src/market/main.js`.

**Sample data:** `src/market/contractors.js` holds 36 contractors across seven
trades (electrician, plumber, AC repair, painter, carpenter, generator mechanic,
tiler). Each has a point on a rough map of Lagos and a travel radius, so distances
are real and "covers your area" works; plus call-out fee, rating, reviews, jobs,
years, badges, checks, availability and reply time. Profiles are built from
per-trade templates (services and prices scaled to the person's fee, skills,
certificates, six reviews with neutral wording). People without a photo get a
soft initials avatar. Names line up with the other sample data (the three quotes
in `data.js`; AquaFix, CoolBreeze, PowerFix, TileWorks, VoltPro in My jobs).

**Behaviour** (`src/market/main.js`, `results.js`, `profile.js`):
- **Filters and sort:** each `[data-menu]` opens a small list (fades down 0.22s).
  Single-choice lists update the field's value; multi-choice chips (`data-multi`)
  show a count badge. Arrow keys / Enter / Esc work. The × on Call-out fee resets it.
  Every change fires `menu:change`, and the results re-filter: trade (work types
  change with it), call-out range, area (inside the contractor's radius),
  availability, work type (any), badges and checks (all), rating, then sort.
  6 per page; the title, breadcrumb, counts and "N verified … cover your area"
  follow. Cards rise in 40ms apart. "Clear filters" on the empty state.
- **Arriving:** with no query the design's preset filters show (₦5,000–₦15,000,
  Rewiring + Repairs, Licence checked). A directory search (`?service=&area=&when=`,
  e.g. "solar installer" → electricians, solar work) or a profile link starts clean.
- **Quote tray (results):** "Request a quote" adds that contractor (max 3). The row
  slides into the tray, the lilac bar fills to the new count, and the button reads
  "Added to quote request ✓"; × folds the row away. At 3, the other buttons are
  disabled. The send button reads "Send quote request to all N". The tray is kept
  for the tab (sessionStorage); `results.html?add=<id>` adds someone on arrival,
  which the profile's "Request a Quote" uses. Mixed trades read "contractors";
  otherwise the request dialog says "2 plumbers" and its job-title examples
  switch to that trade.
- **Save:** the bookmark fills in with a small pop; on the profile the label turns
  to "Saved". Saved people are remembered for the tab.
- **Profile:** fills from `?id=`; the rating bars (which add up to the review
  count) grow in when they come into view; "Read all reviews" adds the next four.
- **Load-in:** content eases up 14px once (0.6s, tiny stagger).
- Reduced motion: same states, no movement.

**Content rules from the product owner:**
- The contractor's **business name** (e.g. Bright Spark Electrical) stays hidden
  until a booking; before that the profile shows the person, with the business
  name blurred behind a lock.
- Ratings, review counts and job counts are dummy data, kept consistent per person.
- Accent colour is lilac (the designs' coral Search button and quote bar are lilac).

**Readability (a11y), deliberately bigger than the Figma file:** labels and meta
text are at least 13px and anything that reads as a sentence at least 14px (the
designs had 11–13px badges, review dates, stat labels and escrow notes). Faint
text is darkened to at least 4.5:1 contrast (e.g. the search placeholder), and
page numbers are 36px tap targets instead of 24px. Worth carrying back into Figma.
On the profile, a page people actually read, body text is 17px (about, services,
reviews, facts, credential note) and secondary text is 15–16px (review dates,
replies, rating breakdown, certificates).

**Request a quote (J12-03, 03a, 03b, 03c)** — `src/market/quote-request.js`.
The tray's send button opens one native `<dialog>` that walks through four steps:
describe the job → sign in (only if signed out) → confirm phone (only if not yet
confirmed) → request sent.
- **Describe:** short job title (Figma 368:49511), what needs doing (at least
  10 characters), when (as soon as possible / pick dates, which reveals two date
  fields), area, street (all required),
  up to 6 photos with previews and remove buttons. Errors show under the field
  and focus jumps to the first one. The button shows the faces of who it goes to.
- **Sign in:** email + password, show/hide password, error message. Any email
  and password work in this prototype.
- **Confirm phone:** six boxes; typing moves to the next box, Backspace moves
  back, pasting a code fills them all. The button enables at 6 digits. A live
  resend countdown (0:42 → "Resend code"). "Use a different number" opens an
  inline number field and restarts the code.
- **Sent:** the tick draws itself, each contractor slides in with "Usually
  replies in …" and "Waiting for quote". Closing it empties the tray.
- Between steps the dialog resizes smoothly (it narrows to 480px for sign-in)
  and the new step's content rises in. Fades use opacity only, so keyboard focus
  can land on the first field straight away. Esc and the backdrop close it.
- Prototype state lives in sessionStorage (`hilora:signed-in`, `hilora:phone-ok`),
  so the second request in a tab skips straight to "sent".

**Typing example placeholders** (`src/market/placeholders.js`): fields with
`data-examples="a|b|c"` type an example answer into their placeholder, hold it,
erase it and move to the next ("e.g. Fix sockets that keep tripping"). Used only
for the short job title in the request form; every other placeholder is as
designed. It keeps going while the field is empty (even when focused),
stops as soon as something is typed, and runs only while the dialog is open.
Reduced motion: a still first example.

**Area: never prefilled** (`src/market/locate.js`). A locate button in the Area
box asks the browser for location (the browser's own permission prompt) and
fills in the nearest Lagos area from a built-in list of area centre points; the
coordinates never leave the page. If the site already has permission, it fills
in silently. Denied, unavailable or outside Lagos: a short note, type it instead.
Used in the request form and the directory search.

**More menu** (`src/header.js`, `header.css`, both headers): a disclosure button
showing six links with one-line descriptions. Click / Enter / Space opens it,
ArrowDown opens and focuses the first link, arrows move between links, Esc closes
and returns focus, a click outside or tabbing away closes it. Fades in (0.2s);
reduced motion: instant. On phones the same links are listed in the mobile menu.

**Signed-in header** (`partials/market-header-user.html`): bell and the account
chip ("FA Funke"), whose menu (Contractor jobs / Account / Sign out) uses the same
disclosure code as More (`[data-pop]` in `header.js`).

**Compare quotes (J12-04)** — `src/market/booking.js`, data in `src/market/data.js`
(one source for names, prices and dates on both pages).
- Quotes arrive over time (`data-arrive` seconds on each card: 0, 5, 11): the
  dashed "Waiting for a quote" card fades out, the quote rises in and the price
  counts up. The heading and subline follow ("1 of 3 quotes in" → "Your quotes
  are in"). The waiting dot pulses gently (CSS; still with reduced motion).
- Tags are computed from the quotes that are in, once there are 2+ to compare:
  Lowest price, Earliest start, Highest rated (a card can hold several); each
  pops in.
- "Learn how payment works" opens the three-step explainer in place.

**Book and pay (J12-05)**
- The booking summary fills from `?q=`; total = quote + ₦1,500 fee.
- Card / Bank transfer / USSD is a radio group (click or arrow keys); the panel
  below swaps icon and wording (icons are one file each, coloured with a CSS mask).
- Continue to pay: spinner on the button (stands in for Paystack's window), then
  "Payment received": tick draws, money held by Hilora, next step "Waiting for
  <name> to confirm" pulses.

**Booking page (J12-06a–k)** — `src/market/job.js` renders one of twelve states;
all their wording, tracker positions and right-hand cards live in
`src/market/job-states.js` (one place to edit copy). State names: waiting,
booked, working, working-empty, check, problem, done-review, done-reviewed,
done-auto, resolved, cancelled, not-confirmed.
- Left column: status card with the Booked → Working → Check → Done tracker
  (done = navy tick; the current step is **orange** with a soft ring and keeps
  its own icon (calendar, wrench, checklist, task); a step only becomes a tick
  once it's completed; problem = red; cancelled = faded), job, contractor (call / message once confirmed), payment, and
  "Cancel booking" or "Need help".
- **Business name rule:** hidden while waiting (and if cancelled or never
  confirmed): "Licensed electrician, Yaba". Once confirmed the business leads
  (Bright Spark Electrical) with the person's name as the subline.
- It moves on by itself where the product would: after paying you land on
  "waiting"; ~8s later the contractor confirms → "booked" and the business name
  sharpens in from a blur.
- Actions: Confirm job is done → done-review; Report a problem → problem;
  Cancel booking → the H4 reason dialog (Cancel stays disabled until a reason is
  picked) → cancelled; the inline review (I2a/b): pick stars, the text box and
  "Shown as Funke, Yaba" appear, Post review → done-reviewed.
- On each change the tracker steps pop in turn, the status text and right
  cards rise in, a toast confirms the action, and focus moves to the new heading.
- "Preview state" picker (bottom right): jumps between all twelve; shows in
  development, or with `?preview` in the URL.

**My job bookings (J12-13)** — `src/market/jobs.js`, sample jobs in
`src/market/jobs-data.js` (one per card state on the spec board, frame 342:39086).
- Ongoing / Past tabs (ARIA tabs, arrow keys). Ongoing cards carry the 4-part
  bar: Getting quotes · Booked · Check the work · Done (navy done, orange now,
  red under review). "Needs you" pills, and a line above the list counts them.
- The first card is the live booking: it reads the booking page's state, so the
  two pages always agree (e.g. after "Confirm job is done" it moves to Past).
- Confirm job is done and Cancel request finish in place: the bar fills, the
  card folds out of Ongoing and lands at the top of Past; a toast confirms.
- Sample jobs' "View booking" links open the booking page in the matching state.

**Get help and reports (J12-15, J12-10, J12-14a/b, J1, J3)** — `src/market/report.js`,
markup in `partials/report-dialogs.html` (included on the booking page and profile).
One dialog, three steps: "How can we help?" (job problem / the contractor's
behaviour, or contact Hilora) → Report a problem with the job (what went wrong,
details, photos or PDFs) or Report the contractor (problem, what happened, and on
a booking "Also hold my payment while Hilora reviews").
- Booking page: "Need help" opens the chooser (Back returns to it); "Report a
  problem" buttons open the job form directly (Back becomes Cancel). Sending a
  job report moves the booking to "Problem reported"; a contractor report shows
  a toast, and with "hold" ticked the Payment row reads "on hold while Hilora
  reviews".
- Profile: "Report this contractor" (under the escrow note) opens the profile
  version: no booking details or hold option, a note that messages are attached;
  sending shows "Report sent".
- The details box needs a sentence (10+ characters); the error shows under it.

**Booking page layout change:** the job-details card is gone; Where and When now
sit in the navy banner as the subheader under the job title
("14 Akinola Street, Yaba, Lagos • Thu 19 to Sat 21 Nov, from 8am").

**Messages (J12-07, J12-07b)** — `src/market/messages.js`, page `contractors/messages.html`.
Nine sample conversations that match My jobs (sample "today" is Fri 20 Nov):
Bright Spark and CoolBreeze (booked), PowerFix (paid, waiting to confirm),
TileWorks (under review) plus Hilora support's note about it, and quotes from
two electricians and two plumbers.
Conversations on the left (searchable), the open one on the right. Every
"Message" link (booking page, quotes, account menu) opens `?thread=<id>`.
- Same business-name rule: unbooked contractors show as "Licensed electrician,
  <area>" with "View quote"; the booked one shows Bright Spark Electrical with
  "View booking". Hilora support has no Report button.
- Sending: your bubble rises in (12px, 0.35s); on the booked thread three
  typing dots pulse, then a reply rises in about 2s later. Times read "5:09pm".
- Contact details are blocked (J12-07b): a phone number, email address or link
  isn't sent. A red error ("Message not sent: it includes a phone number")
  rises in above the box, the box turns red, and both clear as soon as the
  details are edited out.
- The paperclip sends a photo as an image bubble. Report opens the
  report-the-contractor dialog (profile version).

**Payment details (J12-16a–e)** — the Payment row on the booking page opens a
dialog (`.pd` in `booking.html`); wording comes from `payment()` in
`src/market/job-states.js`.
- Header: what the money is doing and the amount, with a badge: Held by Hilora,
  On hold (problem reported, or a contractor report with "hold"), Released,
  Partly refunded (resolved: ₦25,000 back), Refunded (cancelled or never
  confirmed: the full ₦186,500).
- A three-step timeline: done = navy tick, now = orange (as the tracker),
  on hold = red. Below it, the breakdown (quote, ₦1,500 fee, total).
- "Download receipt" saves an HTML receipt (`hilora-receipt-HB-2611-0418.html`).
  Close, Esc or a click outside closes it; focus returns to the Payment row.

**Still to build:** nothing on the customer page; next comes the PRD.
