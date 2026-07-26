export const ROUTES = {
  root: '/',
  login: '/login',
  dashboard: '/dashboard',
  families: '/families',
  people: '/people',
  sections: '/sections',
  settings: '/settings',
  reports: '/reports',
} as const

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES]
