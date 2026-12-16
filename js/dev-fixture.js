// Offline data for ?dev=1 so the scene can be previewed without the sheet.
import { teamRows, settingsRows } from '../tests/fixtures.js';

export function devData(params) {
  let rows = teamRows();
  const overrides = {};
  if (params.get('week') === '17') overrides.current_week = '17';
  if (params.get('final') === '1') {
    overrides.final = 'yes';
    rows = rows.map((r) => (r.name === 'Mike' ? { ...r, wk17: '90.5' } : r.name === 'Dave' ? { ...r, wk17: '101.2' } : r));
  }
  if (params.get('kickoff') === '1') rows = rows.map((r) => ({ ...r, wk15: '', wk16: '', wk17: '' }));
  return { teamRows: rows, settingsRows: settingsRows(overrides) };
}
