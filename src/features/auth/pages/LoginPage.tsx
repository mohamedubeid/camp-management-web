import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAuthStore } from '@/app/store/auth-store'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasToken = useAuthStore((state) => state.hasToken)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const login = useAuthStore((state) => state.login)

  const [email, setEmail] = useState('admin@camp.test')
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
      await login(email, password)
      const redirectTo =
        (location.state as { from?: { pathname?: string } } | null)?.from
          ?.pathname ?? ROUTES.dashboard
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-[radial-gradient(ellipse_at_top,_oklch(0.97_0.02_145),_oklch(0.93_0.03_200))] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-background/95 p-6 shadow-sm backdrop-blur"
      >
        <div className="space-y-1 text-left">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Camp Management
          </h1>
          <p className="text-sm text-muted-foreground">
            {needsReauth
              ? 'Sign in again to resume synchronization. Your local data is safe.'
              : 'Internet is required for the first sign-in. After that, you can work offline.'}
          </p>
        </div>

        <label className="block space-y-1.5 text-left text-sm">
          <span className="font-medium text-foreground">Email</span>
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>

        <label className="block space-y-1.5 text-left text-sm">
          <span className="font-medium text-foreground">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>

        {error ? (
          <p className="text-left text-sm text-destructive">{error}</p>
        ) : null}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  )
}
