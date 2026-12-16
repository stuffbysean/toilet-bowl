// localStorage wrapper that never throws (private mode, quota, disabled storage).

export function createStore(storage = globalThis.localStorage) {
  const get = (key) => {
    try {
      const raw = storage?.getItem(`tb:${key}`);
      return raw == null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  };
  const set = (key, value) => {
    try {
      storage?.setItem(`tb:${key}`, JSON.stringify(value));
    } catch {
      /* storage unavailable: the page still works, it just forgets */
    }
  };

  return {
    saveLastGood: ({ teamsCsv, settingsCsv }) => set('lastGood', { teamsCsv, settingsCsv }),
    loadLastGood: () => {
      const v = get('lastGood');
      return v && typeof v.teamsCsv === 'string' && typeof v.settingsCsv === 'string' ? v : null;
    },
    saveSeenZones: (map) => set('seenZones', map),
    loadSeenZones: () => {
      const v = get('seenZones');
      return v && typeof v === 'object' ? v : null;
    },
    hasSeenFlush: (season) => get(`flushSeen:${season}`) === true,
    markFlushSeen: (season) => set(`flushSeen:${season}`, true),
  };
}

// An unpublished sheet returns an HTML sign-in page, not CSV.
function headerHas(text, required) {
  const firstLine = String(text ?? '').replace(/^﻿/, '').split(/\r?\n/, 1)[0];
  if (!firstLine || firstLine.trimStart().startsWith('<')) return false;
  const cells = firstLine.split(',').map((c) => c.trim().replace(/^"|"$/g, '').toLowerCase());
  return required.every((h) => cells.includes(h));
}

export const looksLikeTeamsCsv = (text) => headerHas(text, ['name', 'group']);
export const looksLikeSettingsCsv = (text) => headerHas(text, ['key', 'value']);
