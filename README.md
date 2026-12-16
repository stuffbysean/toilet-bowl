# The Toilet Bowl

A mobile-only standings page for the league's toilet bowl. It reads the "Toilet Bowl Tracker" Google Sheet, so updating scores never needs a code change.

## Updating scores

1. Open the **Toilet Bowl Tracker** sheet.
2. On the `teams` tab, type points into `wk15`, `wk16` (and `wk17` for the bottom two in the final week). Running scores mid-game are fine.
3. On the `settings` tab:
   - `current_week`: 15, 16 or 17. 17 switches the page to the head-to-head.
   - `updated`: any text, shown as "Updated …".
   - `final`: set to `yes` when week 17 is over to crown the league loser.
4. The page picks changes up within about 5 minutes (Google's publish cache) and refreshes itself every 2 minutes.

Don't rename the `teams` or `settings` tabs or change their header rows.

## How it works

- Both tabs are published to the web as CSV; the links live in `js/config.js`.
- Plain HTML, CSS and ES modules. No build step, no dependencies.
- Hosted on GitHub Pages from `main` (root), with the custom domain in `CNAME`.

## Deploying a code or design change

GitHub Pages lets phones cache JS and CSS for 4 hours. Before committing a change, run
`sh scripts/bump-version.sh`: it stamps a new `?v=` on every script and stylesheet in
`index.html`, so phones download the new files on their next visit (the page itself is
only cached for 10 minutes). Score updates in the sheet don't need this.

## Developing

- `npm test` runs the unit tests (Node 20+).
- Serve the folder locally (for example `python3 -m http.server 5173`) and open:
  - `/?local=1` for the sample CSVs in `tests/fixtures/`
  - `/?dev=1` for sample data, plus `&week=17`, `&final=1` or `&kickoff=1`
