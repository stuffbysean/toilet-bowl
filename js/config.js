// Paste the Publish-to-web CSV links here (File → Share → Publish to web → pick the tab → CSV).
export const TEAMS_CSV_URL = 'PASTE_TEAMS_CSV_URL';
export const SETTINGS_CSV_URL = 'PASTE_SETTINGS_CSV_URL';
export const REFRESH_MS = 120000;

// ?local=1 reads the fixture CSVs in tests/fixtures; ?local=<anything else> points at a missing file (error testing).
export function sources(params) {
  const local = params.get('local');
  if (!local) return { teams: TEAMS_CSV_URL, settings: SETTINGS_CSV_URL };
  const dir = local === '1' ? 'tests/fixtures' : 'tests/missing';
  return { teams: `${dir}/teams.csv`, settings: `${dir}/settings.csv` };
}
