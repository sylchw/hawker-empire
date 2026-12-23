import type { KeyValueStore } from '../../platform';

export const FX_SETTINGS_KEY = 'hawker-empire.effects';

export interface FxSettings {
  readonly effects: boolean;
  readonly sound: boolean;
}

export const DEFAULT_FX_SETTINGS: FxSettings = { effects: true, sound: true };

export function loadFxSettings(store: KeyValueStore): FxSettings {
  const read = store.get(FX_SETTINGS_KEY);
  if (!read.ok || read.value === null) return DEFAULT_FX_SETTINGS;
  try {
    const v = JSON.parse(read.value) as Partial<Record<keyof FxSettings, unknown>>;
    return {
      effects: typeof v.effects === 'boolean' ? v.effects : DEFAULT_FX_SETTINGS.effects,
      sound: typeof v.sound === 'boolean' ? v.sound : DEFAULT_FX_SETTINGS.sound,
    };
  } catch {
    return DEFAULT_FX_SETTINGS;
  }
}

export function saveFxSettings(store: KeyValueStore, settings: FxSettings): void {
  store.set(FX_SETTINGS_KEY, JSON.stringify(settings));
}
