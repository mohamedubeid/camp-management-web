export const ROUTES = {
  root: '/',
  login: '/login',
  dashboard: '/dashboard',
  camps: '/camps',
  campDetail: (campId: string) => `/camps/${campId}`,
  families: '/families',
  familyNew: '/families/new',
  familyDetail: (familyId: string) => `/families/${familyId}`,
  people: '/people',
  sections: '/sections',
  settings: '/settings',
  reports: '/reports',
} as const

export type AppRoute =
  | (typeof ROUTES)[Exclude<
      keyof typeof ROUTES,
      'campDetail' | 'familyDetail'
    >]
  | ReturnType<typeof ROUTES.campDetail>
  | ReturnType<typeof ROUTES.familyDetail>
