const PREFS_KEY = 'scriptify:preferences:v1';

export interface UserPreferences {
  selectedFontId: string;
  favouriteFontIds: string[];
}

const DEFAULT_PREFERENCES: UserPreferences = {
  selectedFontId: 'caveat',
  favouriteFontIds: ['caveat', 'patrick-hand'],
};

export function loadUserPreferences(): UserPreferences {
  try {
    if (typeof localStorage === 'undefined') {
      return DEFAULT_PREFERENCES;
    }
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      selectedFontId:
        typeof parsed.selectedFontId === 'string' && parsed.selectedFontId.trim()
          ? parsed.selectedFontId
          : DEFAULT_PREFERENCES.selectedFontId,
      favouriteFontIds: Array.isArray(parsed.favouriteFontIds)
        ? parsed.favouriteFontIds.filter((id): id is string => typeof id === 'string')
        : DEFAULT_PREFERENCES.favouriteFontIds,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}
