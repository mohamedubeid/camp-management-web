import { Navigate, createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '@/app/router/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { ROUTES } from '@/constants/routes'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { FamiliesPage } from '@/features/families/pages/FamiliesPage'
import { PeoplePage } from '@/features/people/pages/PeoplePage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { SectionsPage } from '@/features/sections/pages/SectionsPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: ROUTES.login,
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: ROUTES.root,
            element: <Navigate to={ROUTES.dashboard} replace />,
          },
          {
            path: ROUTES.dashboard,
            element: <DashboardPage />,
          },
          {
            path: ROUTES.families,
            element: <FamiliesPage />,
          },
          {
            path: ROUTES.people,
            element: <PeoplePage />,
          },
          {
            path: ROUTES.sections,
            element: <SectionsPage />,
          },
          {
            path: ROUTES.reports,
            element: <ReportsPage />,
          },
          {
            path: ROUTES.settings,
            element: <SettingsPage />,
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.dashboard} replace />,
  },
])
