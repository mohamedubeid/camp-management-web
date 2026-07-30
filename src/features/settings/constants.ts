export const SETTINGS_TABS = [
  'camps',
  'locations',
  'diseases',
  'disabilities',
  'conditions',
] as const

export type SettingsTabId = (typeof SETTINGS_TABS)[number]

export const SETTINGS_TAB_LABEL_KEYS: Record<SettingsTabId, string> = {
  camps: 'settings.tabs.camps',
  locations: 'settings.tabs.locations',
  diseases: 'settings.tabs.diseases',
  disabilities: 'settings.tabs.disabilities',
  conditions: 'settings.tabs.conditions',
}

export const DEFAULT_SETTINGS_TAB: SettingsTabId = 'camps'

export function isSettingsTabId(value: string | undefined): value is SettingsTabId {
  return SETTINGS_TABS.includes(value as SettingsTabId)
}
