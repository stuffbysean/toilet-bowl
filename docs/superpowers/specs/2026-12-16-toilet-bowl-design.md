# Toilet Bowl Tracker — design spec

Date: 2026-12-16
Status: draft for review

## 1. What this is

A mobile-only web page that shows the live standings of the league's toilet bowl. Six playoff teams stand on marble pillars at the back of the scene. In front of them is a porcelain toilet: the four safe bowl teams are listed on the raised lid, the gold seat is the rim, and the two teams currently below the rim swirl in the water.

The commissioner updates scores by editing a Google Sheet. The page reads the sheet on load, so no code changes are needed during the season.

## 2. League rules the page implements

- 12 teams: 6 `playoff`, 6 `bowl`.
- Bowl teams are ranked by total points for over the first two playoff weeks: `wk15 + wk16`. A blank cell counts as 0.
- Places 7–12 are the bowl teams, highest total first.
- The rim sits between 10th and 11th place. 11th and 12th play head to head in week 17; the loser of that game is the league loser.

### Rim gap (the +/- number)

- 7th–10th: `total − total(11th)`, shown with a `+` sign. How far they can fall before they go under.
- 11th–12th: `total − total(10th)`, shown with a `−` sign. How far they must climb to get out.
- 10th and 11th always show the same number with opposite signs.
- Shown to one decimal place.

### Ties

Sort by total descending, then by `wk16` descending, then by name A–Z. If 10th and 11th have equal totals, the rim gap shows `±0.0` for both and the rim label reads "tied at the rim".

## 3. Data source

The Google Sheet "Toilet Bowl Tracker" (Drive id `17mjqcH2WmOrH2g_sVtuaUZeQUm6tuhfgFpIR3SZ7nRc`), published to the web.

### `teams` tab

| column | type | meaning |
|---|---|---|
| name | text | Display name, ~10 characters |
| initials | text | 2–3 letters for the pillar busts |
| group | `playoff` or `bowl` | Where the team appears |
| wk15, wk16 | number | Weekly points; running scores are fine |
| wk17 | number | Head-to-head score, needed only for the bottom two |
| bowl_total | formula | For the commissioner's checking only. The page ignores it. |

### `settings` tab (key / value / notes)

| key | values | effect |
|---|---|---|
| season | text | Header subtitle |
| current_week | 15, 16, 17 | Week tracker and page mode |
| updated | free text | Footer "Updated …" |
| final | yes / no | **New row to add.** Set to `yes` when week 17 is over to crown the loser. Missing means `no`. |

### How the page reads it

Each tab is published to the web as CSV (File → Share → Publish to web → choose the tab → CSV). The two resulting URLs go in `js/config.js`:

```js
export const TEAMS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/…/pub?gid=0&single=true&output=csv";
export const SETTINGS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/…/pub?gid=…&single=true&output=csv";
```

The page matches columns by their header names, not by position, so adding a column to the sheet doesn't break it. Published CSVs are cached by Google for about 5 minutes. The footer says so.

## 4. Page modes

### Weeks 15 and 16: the race

The full scene from the approved mockup:

1. **Temple:** a pediment reading "THE TOILET BOWL" with the season beneath it. Six fluted pillars, each topped with a bust showing the team's initials and the team name carved down the shaft. Pillars appear in sheet order.
2. **Toilet:** the tank (with gold flush handle) sits behind the raised lid. The lid lists 7th–10th as rank, name, and green `+gap`. 10th place is tinted amber as a warning.
3. **The rim:** the gold seat, with a "the rim" tag on the bowl front.
4. **The water:** 11th and 12th, rank, name, and red `−gap`, slowly swirling.
5. **Footer:** a week tracker (Wk 15 → Wk 16 → Flush) with the current week filled, plus "Updated …".

Tapping a team row opens a small card with its wk15, wk16 and total.

### Week 17: the flush

When `current_week` is 17, the lid closes and the scene changes to a head-to-head. The two teams in the water are 11th and 12th by `wk15 + wk16`, and the matchup is fixed from then on. They face off, each showing its wk17 score, with the leader floating higher. The four bowl teams that escaped are listed in a small row on the closed lid.

When `final` is `yes`, a flush animation plays once and the loser's name is shown on a plaque at the base of the toilet: "League loser, 2026".

### Before any scores are in

If every bowl total is 0, the scene shows the bowl teams in sheet order with no gaps, and the rim tag reads "kickoff pending".

## 5. Motion

- Water swirl: a slow, continuous CSS rotation of the water ripples.
- Splash: when a team has crossed the rim since the visitor's last visit, it gets a splash (falling in) or a hop (climbing out). The last-seen standings are stored in `localStorage`.
- Flush: plays once per visitor when `final` turns `yes`.
- All motion is turned off under `prefers-reduced-motion`.

## 6. Layout and visual style

- Marble temple palette: ivory `#FFFDF6`, parchment `#F3ECDD`, stone `#C9BFA8`, gold `#C9A34E`, ink `#3A2F1E`, water `#A9D6E5`. Serif display type (Georgia or a Google Font such as Cinzel for the pediment).
- The scene is a single inline SVG with a fixed `viewBox`. It scales to fill the phone's width, and team text is drawn into it.
- Designed for widths of 360–430px. On wider screens the page stays in a centered 430px column with a parchment surround.
- Each team row is a tap target at least 44px tall in rendered size.

## 7. Errors

- **Fetch fails, cached data exists:** render the last good data from `localStorage` and show a banner: "Couldn't refresh. Showing scores from <updated>."
- **Fetch fails, no cache:** show the empty temple with the message "The plumbing's clogged. Try again in a minute." and a retry button.
- **Unexpected data** (not exactly 6 bowl teams, or a missing column): render what's there and log a warning to the console. Never show a broken page.
- **Non-numeric score:** treated as 0.

## 8. Refresh

The page fetches data on load and again every 2 minutes while the tab is visible. Refreshing also happens when the page becomes visible again.

## 9. Code structure

Plain HTML, CSS and JavaScript ES modules with no build step and no dependencies.

```
index.html
styles.css
CNAME                 toilet.stuffbysean.com
js/config.js          the two CSV URLs
js/csv.js             CSV text → array of objects keyed by header
js/standings.js       pure: teams + settings → ranked view model (ranks, totals, gaps, rim state, mode)
js/scene.js           view model → SVG scene; no data logic
js/storage.js         last-good data and last-seen standings in localStorage
js/app.js             fetch, refresh timer, error handling, wiring
tests/standings.test.js
tests/csv.test.js
```

`standings.js` and `csv.js` have no browser dependencies and are tested with `node --test`. Test cases: normal ranking, rim gaps, ties at the rim, blank and non-numeric cells, all-zero kickoff state, week 17 mode, final state, and the wrong number of bowl teams.

## 10. Hosting

Same pattern as countdown.stuffbysean.com: a GitHub repo under `stuffbysean` served by GitHub Pages from `main` / root, with a `CNAME` file and a DNS CNAME record pointing `toilet` at `stuffbysean.github.io`. The subdomain name `toilet` is a placeholder until confirmed.

## 11. Out of scope

- A custom admin panel (the sheet is the admin panel)
- Automatic score import from the fantasy platform
- Playoff bracket results for the six pillar teams
- Past seasons and history
- A desktop layout
