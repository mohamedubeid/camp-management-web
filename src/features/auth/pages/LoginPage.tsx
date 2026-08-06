import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAuthStore } from '@/app/store/auth-store'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { translateMessage } from '@/lib/i18n'

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasToken = useAuthStore((state) => state.hasToken)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const login = useAuthStore((state) => state.login)

  const [nationalId, setNationalId] = useState('1234567890')
  const [password, setPassword] = useState('password')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Already signed in with a valid token — go to the app.
  if (isAuthenticated && hasToken && !needsReauth) {
    return <Navigate to={ROUTES.dashboard} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login(nationalId, password)
      const redirectTo =
        (location.state as { from?: { pathname?: string } } | null)?.from
          ?.pathname ?? ROUTES.dashboard
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'auth.unableToSignIn',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 px-3 py-6 sm:px-4">
      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="border-0 px-4 pb-0 sm:px-5">
          <BrandLogo size="lg" className="mb-3 size-14 sm:size-16" />
          <CardTitle className="text-lg sm:text-xl">{t('auth.title')}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {needsReauth ? t('auth.reauthHint') : t('auth.firstLoginHint')}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-start text-sm">
              <span className="font-medium text-foreground">
                {t('auth.nationalId')}
              </span>
              <Input
                type="text"
                inputMode="numeric"
                required
                autoComplete="username"
                value={nationalId}
                onChange={(event) => setNationalId(event.target.value)}
              />
            </label>

            <label className="block space-y-1.5 text-start text-sm">
              <span className="font-medium text-foreground">
                {t('auth.password')}
              </span>
              <Input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            {error ? (
              <p className="text-start text-sm text-destructive">
                {translateMessage(t, error)}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
