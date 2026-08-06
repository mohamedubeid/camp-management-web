/** Wire shapes from Laravel Sanctum auth (snake_case). */

export interface ApiAuthUser {
  id: string
  name: string
  email: string
  national_id: string
  last_login_at: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ApiLoginResponse {
  token: string
  user: ApiAuthUser
}

export interface ApiMeResponse {
  user: ApiAuthUser
}

export interface ApiLogoutResponse {
  message: string
}
