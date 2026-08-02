export const ROUTES = {
  root: '/',
  login: '/login',
  dashboard: '/dashboard',
  camps: '/camps',
  campDetail: (campId: string) => `/camps/${campId}`,
  families: '/families',
  familyNew: '/families/new',
  familyDetail: (familyId: string) => `/families/${familyId}`,
  archive: '/archive',
  people: '/people',
  sections: '/sections',
  settings: '/settings',
  settingsTab: (tab: string) => `/settings/${tab}`,
  reports: '/reports',
} as const

export type AppRoute =
  | (typeof ROUTES)[Exclude<
      keyof typeof ROUTES,
      'campDetail' | 'familyDetail' | 'settingsTab'
    >]
  | ReturnType<typeof ROUTES.campDetail>
  | ReturnType<typeof ROUTES.familyDetail>
  | ReturnType<typeof ROUTES.settingsTab>
