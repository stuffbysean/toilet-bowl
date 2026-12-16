// Shared fixture: the mockup's league. Bowl rows are deliberately out of order.
const PLAYOFF = [
  ['Jake', 'JK'], ['Matt', 'MT'], ['Alex', 'AL'],
  ['Robbie', 'RB'], ['Daniel', 'DS'], ['Paul', 'PW'],
];
const BOWL = [
  ['Dave', 'DV', '85.4', '88.0'],
  ['Sean', 'SR', '91.1', '92.1'],
  ['Tyler', 'TY', '100.3', '104.3'],
  ['Mike', 'MK', '88.0', '92.0'],
  ['Chris', 'CH', '90.2', '98.2'],
  ['Nate', 'NT', '95.0', '97.1'],
];

export function teamRows() {
  return [
    ...PLAYOFF.map(([name, initials]) => ({ name, initials, group: 'playoff', wk15: '', wk16: '', wk17: '' })),
    ...BOWL.map(([name, initials, wk15, wk16]) => ({ name, initials, group: 'bowl', wk15, wk16, wk17: '' })),
  ];
}

export function settingsRows(overrides = {}) {
  const base = { season: '2026', current_week: '16', updated: 'Tue 9:14 PM', ...overrides };
  return Object.entries(base).map(([key, value]) => ({ key, value: String(value), notes: '' }));
}
