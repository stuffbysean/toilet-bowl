# Toilet Bowl Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mobile-only static page at a stuffbysean.com subdomain that reads a published Google Sheet and shows the toilet bowl standings as a temple-and-toilet scene.

**Architecture:** Plain ES modules, no build step. Pure logic (`csv.js`, `standings.js`, `storage.js`) is unit-tested with `node --test`. `scene.js` turns a view model into one inline SVG. `app.js` fetches, caches, refreshes and handles errors.

**Tech Stack:** HTML, CSS, vanilla JavaScript (ES modules), Node 20+ built-in test runner, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-16-toilet-bowl-design.md`

## Global Constraints

- No dependencies and no build step. `package.json` exists only for `"type": "module"` and `"test": "node --test tests/"`.
- Rank order: total desc → `wk16` desc → name A–Z.
- Gap: 7th–10th = `total − total(11th)`; 11th–12th = `total − total(10th)`; one decimal; signs `+`, `−` (U+2212), and `±0.0` when 10th and 11th tie.
- Blank or non-numeric score = 0. Columns are matched by header name, not position.
- Palette: ivory `#FFFDF6`, parchment `#F3ECDD`, stone `#C9BFA8`, gold `#C9A34E`, ink `#3A2F1E`, water `#A9D6E5`; 10th place amber, gains green, deficits red.
- Layout for 360–430px; wider screens get a centered 430px column on parchment. Tap targets ≥ 44px tall.
- All motion off under `prefers-reduced-motion: reduce`.
- Refresh every 2 minutes while visible, and on `visibilitychange` to visible.
- Copy: rim tag "the rim" / "tied at the rim" / "kickoff pending"; error "The plumbing's clogged. Try again in a minute."; stale banner "Couldn't refresh. Showing scores from <updated>."; loser plaque "League loser, <season>".
- All sheet text reaches the DOM escaped (`escapeXml`), never as raw markup.

## Review Focus

1. **Team names with commas, quotes, `&` or `<`** (for example `Smith & Sons`, `"Big" Mike`) must parse as one field and render as text. Tests: Task 1 (quoted CSV fields), Task 5 (`escapeXml`).
2. **Blank trailing rows in the published CSV** (Sheets often exports empty rows) must be ignored, not counted as teams. Test: Task 1.
3. **Sheet not published yet:** Google returns an HTML page instead of CSV. That must be treated as a fetch failure (clogged or stale state), not as zero teams. Test: Task 4 (`looksLikeTeamsCsv`).
4. **Week 17 ends in a tie:** the loser is the team that was 12th after wk15 + wk16. Test: Task 3.
5. **Not exactly 6 bowl teams** (a mid-season typo in `group`): no crash, gaps are `null` when 10th or 11th doesn't exist, and a warning is recorded. Test: Task 3.

---

### Task 1: Project scaffold and CSV parser

**Files:**
- Create: `package.json`, `.gitignore`, `js/csv.js`, `tests/csv.test.js`

**Interfaces:**
- Produces: `parseCsv(text: string) -> Array<Record<string, string>>`. Keys are the trimmed header cells. The BOM is stripped. CRLF and LF are both handled. Quoted fields may contain commas, newlines and `""` escapes. Rows whose cells are all blank are dropped.

- [ ] **Step 1:** `git init`, then create `package.json` with `{"name":"toilet-bowl","private":true,"type":"module","scripts":{"test":"node --test tests/"}}` and `.gitignore` containing `.DS_Store` and `node_modules/`.
- [ ] **Step 2: Write failing tests** in `tests/csv.test.js`:

```js
test('parses header-keyed rows', () => {
  assert.deepEqual(parseCsv('name,group\nTyler,bowl\n'), [{ name: 'Tyler', group: 'bowl' }]);
});
test('handles quotes, commas, escaped quotes, CRLF and BOM', () => {
  const rows = parseCsv('﻿name,wk15\r\n"Smith & Sons, LLC",1\r\n"""Big"" Mike",2\r\n');
  assert.equal(rows[0].name, 'Smith & Sons, LLC');
  assert.equal(rows[1].name, '"Big" Mike');
});
test('drops all-blank rows', () => {
  assert.equal(parseCsv('name,group\nA,bowl\n,\n,\n').length, 1);
});
test('missing trailing cells become empty strings', () => {
  assert.deepEqual(parseCsv('name,wk15,wk16\nA,1\n')[0], { name: 'A', wk15: '1', wk16: '' });
});
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `parseCsv` in `js/csv.js` as a single-pass character state machine (in-quotes flag), not `split(',')`.
- [ ] **Step 5:** Run `npm test`. Expected: 4 passing.
- [ ] **Step 6:** Commit with message `feat: scaffold project and CSV parser`.

### Task 2: Standings — settings, ranking, gaps, kickoff

**Files:**
- Create: `js/standings.js`, `tests/standings.test.js`, `tests/fixtures.js`

**Interfaces:**
- Consumes: row objects shaped like `parseCsv` output.
- Produces:
  - `toNumber(v: string | undefined) -> number` (blank or non-numeric → 0)
  - `buildSettings(rows) -> { season: string, currentWeek: 15|16|17, updated: string, final: boolean }`. Rows are `{key, value}`. Missing or invalid `current_week` → 15. `final` is true only for `yes`, case-insensitive.
  - `buildStandings(teamRows, settings) -> ViewModel`:

```js
{
  mode: 'kickoff' | 'race' | 'flush',
  season, currentWeek, updated, final,
  playoff: [{ name, initials }],            // sheet order
  bowl: [{ name, initials, rank, wk15, wk16, wk17, total, gap, zone }],
  // rank 7..12; zone: 'safe' (7-9) | 'warning' (10) | 'water' (11-12); gap: number | null
  rim: 'normal' | 'tied' | 'kickoff',
  matchup: null | { teams: [bowlEntry, bowlEntry], loser: string | null },
  warnings: string[],
}
```

  - `formatGap(gap: number | null, zone) -> string`: `"+3.2"`, `"−3.2"`, `"±0.0"`, or `""` for null.
- `tests/fixtures.js` exports `teamRows()` (6 playoff teams and 6 bowl teams, with the mockup's numbers: Tyler, Nate, Chris, Sean, Mike, Dave, giving gaps +24.6, +12.1, +8.4, +3.2, −3.2, −9.8) and `settingsRows(overrides)`.

- [ ] **Step 1: Write failing tests:**
  - `ranks bowl teams by wk15+wk16`: names in order `Tyler, Nate, Chris, Sean, Mike, Dave`, ranks 7–12, zones `safe×3, warning, water×2`.
  - `computes rim gaps`: `bowl.map(b => formatGap(b.gap, b.zone))` equals `['+24.6','+12.1','+8.4','+3.2','−3.2','−9.8']`.
  - `breaks ties by wk16 then name`: two teams on equal totals with the higher `wk16` placed first; with equal `wk16` too, the alphabetical one first.
  - `flags a tie at the rim`: 10th and 11th on equal totals → `rim === 'tied'`, both `formatGap` give `'±0.0'`.
  - `treats blank and junk scores as 0`: `wk15: ''` and `wk15: 'n/a'` → `toNumber` gives 0.
  - `kickoff when every bowl total is 0`: `mode === 'kickoff'`, `rim === 'kickoff'`, bowl in sheet order, every gap `null`.
  - `buildSettings defaults`: an empty rows array gives `{ currentWeek: 15, final: false }`, and `final: 'YES'` → `true`.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `toNumber`, `buildSettings`, `buildStandings` (race and kickoff only) and `formatGap`. Compare totals after rounding to 2 decimals so float noise doesn't break ties.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit with message `feat: standings ranking and rim gaps`.

### Task 3: Standings — week 17, rim crossings, bad data

**Files:**
- Modify: `js/standings.js`, `tests/standings.test.js`

**Interfaces:**
- Produces:
  - `buildStandings` with `currentWeek === 17` → `mode: 'flush'`. `matchup.teams` = the 11th and 12th by wk15 + wk16, sorted by `wk17` desc. `matchup.loser` = the name with the lower `wk17` when `final`, otherwise `null`. On a `wk17` tie the loser is the team ranked 12th.
  - `rimCrossings(prev: Record<string, 'lid' | 'water'> | null, bowl) -> { fell: string[], climbed: string[] }`. Entries with zone `water` count as `'water'`; all others count as `'lid'`. A null `prev` or a name not in `prev` gives no crossing.
  - `zonesByName(bowl) -> Record<string, 'lid' | 'water'>`, used to store what the visitor saw last.

- [ ] **Step 1: Write failing tests:**
  - `week 17 locks the bottom two`: `currentWeek: 17`, `final: false` → `mode === 'flush'`, matchup names `{Mike, Dave}`, `loser === null`.
  - `final crowns the lower wk17`: Mike `wk17: 90`, Dave `wk17: 101`, `final: true` → `loser === 'Mike'`.
  - `wk17 tie: 12th place loses`: both 95 → `loser === 'Dave'`.
  - `rimCrossings detects falls and climbs`: with `prev = { Sean: 'water', Mike: 'lid' }`, the result is `{ fell: ['Mike'], climbed: ['Sean'] }`.
  - `wrong bowl count does not throw`: with only 4 bowl teams, `warnings.length > 0` and every gap is `null`. With 7 bowl teams, there's a warning, the ranks run 7–13, and the 11th-and-below get zone `water` (the spec allows rendering what's there).
  - `missing group column warns`: rows without `group` → `warnings` mentions `group`, with empty `playoff` and `bowl`.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement flush mode, `rimCrossings`, `zonesByName` and the warnings.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit with message `feat: week 17 matchup, rim crossings, data warnings`.

### Task 4: Storage and response checks

**Files:**
- Create: `js/storage.js`, `tests/storage.test.js`

**Interfaces:**
- Produces: `createStore(storage = globalThis.localStorage)` returning:
  - `saveLastGood({ teamsCsv, settingsCsv })`, `loadLastGood() -> {teamsCsv, settingsCsv} | null`
  - `saveSeenZones(map)`, `loadSeenZones() -> map | null`
  - `hasSeenFlush(season) -> boolean`, `markFlushSeen(season)`
  - Every method swallows storage exceptions (private mode, quota) and returns `null`/`false`.
  - Keys are prefixed `tb:`.
- Also produces: `looksLikeTeamsCsv(text: string) -> boolean`, which is true only when the first line contains the `name` and `group` headers. This is what tells an unpublished sheet's HTML apart from real data.

- [ ] **Step 1: Write failing tests** with an in-memory fake (`{getItem, setItem}` over a `Map`): a round trip of each pair; corrupted JSON → `null`; a `setItem` that throws doesn't throw out of `saveLastGood`; `looksLikeTeamsCsv('<!DOCTYPE html>…') === false`; `looksLikeTeamsCsv('name,initials,group\n…') === true`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `js/storage.js`.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit with message `feat: local storage and CSV sanity check`.

### Task 5: The race scene

**Files:**
- Create: `index.html`, `styles.css`, `js/scene.js`, `js/dev-fixture.js`, `tests/scene.test.js`, `.claude/launch.json`

**Interfaces:**
- Consumes: the `ViewModel` and `formatGap` from Task 2.
- Produces:
  - `escapeXml(s: string) -> string` (escapes `& < > " '`)
  - `sceneSvg(vm: ViewModel) -> string`: the SVG markup with a fixed `viewBox="0 0 320 648"`, using the geometry of the approved mockup (pediment, six fluted pillars with busts and vertical names, tank and gold handle, raised lid with rows 7–10, gold seat ellipse, water ellipse with rows 11–12, rim tag, week tracker, and the footer line "Updated <updated> · changes can take ~5 min"). `scene.js` must not touch `document` at import time, so that `node --test` can import it. Each team row is a `<g class="team" data-name="…">` with a transparent hit rectangle at least 26 viewBox units tall (≥ 44px at a 360px width).
  - `mountScene(container: HTMLElement, vm, { onTeamTap(name) })`: sets the content and wires the tap handlers.
  - `showTeamCard(container, bowlEntry)`: a small in-flow card showing wk15, wk16 and total, dismissed by tapping outside it.
- `js/dev-fixture.js` exports `devData(params: URLSearchParams) -> { teamRows, settingsRows }` using the Task 2 fixture, so `index.html?dev=1` renders without the network. `week=17` sets `current_week`, `final=1` sets `final: yes` and adds wk17 scores, and `kickoff=1` blanks every score.
- `.claude/launch.json`: `npx serve -l 5173 .` named `toilet-bowl`.

- [ ] **Step 1: Write failing tests** in `tests/scene.test.js`: `escapeXml('<b>"&\'')` gives `'&lt;b&gt;&quot;&amp;&#39;'`; `sceneSvg` for the fixture contains `+24.6` and `−9.8`, and contains `the rim`; with a team named `<script>` it contains `&lt;script&gt;` and not `<script>`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `scene.js`. `index.html` loads `styles.css` and `js/app.js` as a module (stub it for now to render the dev fixture), and has `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. In `styles.css`, `body` uses parchment, and `main` uses `max-width: 430px; margin: 0 auto`.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5: Visual check.** Start the `toilet-bowl` preview, open `/?dev=1` at mobile width (375×812), and take a screenshot. Expected: it matches the approved mockup's layout, 10th place is amber, and nothing is clipped. Check again at 430px and at desktop width for the centered column.
- [ ] **Step 6:** Commit with message `feat: temple and toilet race scene`.

### Task 6: Kickoff, flush mode, and motion

**Files:**
- Modify: `js/scene.js`, `styles.css`, `tests/scene.test.js`

**Interfaces:**
- Consumes: `vm.mode`, `vm.rim`, `vm.matchup`, and `rimCrossings` from Task 3.
- Produces:
  - `sceneSvg` handles `rim: 'kickoff'` (tag "kickoff pending", no gaps), `rim: 'tied'` (tag "tied at the rim"), and `mode: 'flush'`: a closed lid listing the four escaped teams, the two matchup teams in the water each with their `wk17`, the leader drawn higher, and, when `matchup.loser` is set, a plaque reading "League loser, <season>" with the loser's name.
  - `playEffects(container, { fell, climbed, flush: boolean })`: adds the CSS classes `splash`, `hop` or `flushing` to the matching team groups or the bowl, then removes them on `animationend`.
  - CSS keyframes: `swirl` (continuous, slow), `splash`, `hop`, `flush`. All are wrapped in `@media (prefers-reduced-motion: no-preference)`.

- [ ] **Step 1: Write failing tests:** the kickoff vm's SVG contains `kickoff pending` and no `+`/`−` gaps; the tied vm's contains `tied at the rim`; the flush vm with `final` contains `League loser, 2026` and the loser's name; the flush vm without `final` has no plaque.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the scene variants, `playEffects` and the CSS.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5: Visual check:** take screenshots of `?dev=1&week=17`, `?dev=1&week=17&final=1` and `?dev=1&kickoff=1` (see `devData` in Task 5). Emulate reduced motion and confirm nothing animates.
- [ ] **Step 6:** Commit with message `feat: kickoff and week 17 flush scenes with motion`.

### Task 7: Data loading, refresh and errors

**Files:**
- Create: `js/config.js`, `js/app.js` (replacing the stub), `tests/fixtures/teams.csv`, `tests/fixtures/settings.csv`

**Interfaces:**
- Consumes: `parseCsv`, `buildSettings`, `buildStandings`, `rimCrossings`, `zonesByName`, `createStore`, `looksLikeTeamsCsv`, `mountScene`, `playEffects`.
- Produces: `js/config.js` exports `TEAMS_CSV_URL`, `SETTINGS_CSV_URL` and `REFRESH_MS = 120000`. With `?local=1` the app uses `tests/fixtures/*.csv` instead.

Behaviour in `app.js`:
1. Fetch both URLs with a `t=<Date.now()>` query param and `cache: 'no-store'`. Treat a non-OK response or `!looksLikeTeamsCsv(teamsCsv)` as a failure.
2. On success: save the last good data, build the vm, `console.warn` each item in `vm.warnings`, mount the scene, compute `rimCrossings(store.loadSeenZones(), vm.bowl)`, play the effects (plus `flush` if `vm.matchup?.loser && !store.hasSeenFlush(season)`, then `markFlushSeen`), and save the seen zones.
3. On failure with cached data: render the cached data and show the banner "Couldn't refresh. Showing scores from <updated>.".
4. On failure with no cache: show the empty temple, "The plumbing's clogged. Try again in a minute." and a "Try again" button that calls the load again.
5. Refresh every `REFRESH_MS` while `document.visibilityState === 'visible'`, and right away on returning to visible.

- [ ] **Step 1:** Create the fixture CSVs (the same data as Task 2) and `config.js` with placeholder URLs plus a `// paste Publish-to-web CSV links here` note.
- [ ] **Step 2:** Implement `app.js`.
- [ ] **Step 3: Browser check** in the preview:
  - `?local=1` renders the race scene, and the console has no errors.
  - Edit `tests/fixtures/teams.csv` to drop Sean below Mike and reload: Sean splashes and Mike hops.
  - Set `local=bad` (point at a missing file): with the cache from the previous load, the stale banner shows.
  - Clear `localStorage` and load `local=bad` again: the clogged message and the Try again button show.
- [ ] **Step 4:** Run `npm test`. Expected: all pass, with no regressions.
- [ ] **Step 5:** Commit with message `feat: load sheet data with cache, refresh and error states`.

### Task 8: Go live (needs Sean)

**Files:**
- Create: `CNAME` (containing `toilet.stuffbysean.com`, or the confirmed subdomain), `README.md` (publish-to-web steps, how to update scores, the 5-minute cache note)
- Modify: `js/config.js` (the real CSV URLs)

- [ ] **Step 1:** Sean adds the `final | no` row to the `settings` tab, publishes the `teams` and `settings` tabs as CSV, and sends the two URLs.
- [ ] **Step 2:** Paste the URLs into `config.js`. Load the page without `?local` in the preview and confirm that the real names render.
- [ ] **Step 3:** With Sean's go-ahead: create the `stuffbysean/toilet-bowl` repo, push `main`, enable Pages (main / root), and set the custom domain. Sean adds the DNS CNAME `toilet → stuffbysean.github.io`.
- [ ] **Step 4:** Open the live URL on mobile emulation, and confirm HTTPS and that the data loads.
