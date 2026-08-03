import { Navigate, createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '@/app/router/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { ROUTES } from '@/constants/routes'
import { AidDistributionCreatePage } from '@/features/aid/pages/AidDistributionCreatePage'
import { AidDistributionDetailPage } from '@/features/aid/pages/AidDistributionDetailPage'
import { AidDistributionsPage } from '@/features/aid/pages/AidDistributionsPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { ArchiveFamiliesPage } from '@/features/families/pages/ArchiveFamiliesPage'
import { FamiliesPage } from '@/features/families/pages/FamiliesPage'
import { FamilyCreatePage } from '@/features/families/pages/FamilyCreatePage'
import { FamilyDetailPage } from '@/features/families/pages/FamilyDetailPage'
import { PeoplePage } from '@/features/people/pages/PeoplePage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { DEFAULT_SETTINGS_TAB } from '@/features/settings/constants'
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
            path: ROUTES.camps,
            element: (
              <Navigate to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)} replace />
            ),
          },
          {
            path: '/camps/:campId',
            element: (
              <Navigate to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)} replace />
            ),
          },
          {
            path: ROUTES.sections,
            element: (
              <Navigate to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)} replace />
            ),
          },
          {
            path: 'families',
            children: [
              {
                index: true,
                element: <FamiliesPage />,
              },
              {
                path: 'new',
                element: <FamilyCreatePage />,
              },
              {
                path: ':familyId',
                element: <FamilyDetailPage />,
              },
            ],
          },
          {
            path: ROUTES.archive,
            element: <ArchiveFamiliesPage />,
          },
          {
            path: ROUTES.people,
            element: <PeoplePage />,
          },
          {
            path: ROUTES.reports,
            element: <ReportsPage />,
          },
          {
            path: 'aid',
            children: [
              {
                index: true,
                element: <AidDistributionsPage />,
              },
              {
                path: 'new',
                element: <AidDistributionCreatePage />,
              },
              {
                path: ':distributionId',
                element: <AidDistributionDetailPage />,
              },
            ],
          },
          {
            path: 'settings',
            children: [
              {
                index: true,
                element: (
                  <Navigate
                    to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)}
                    replace
                  />
                ),
              },
              {
                path: ':tab',
                element: <SettingsPage />,
              },
            ],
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
