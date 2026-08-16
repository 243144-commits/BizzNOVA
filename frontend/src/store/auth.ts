import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type User = {
  id: number
  email: string
  full_name?: string | null
  role: 'FOUNDER' | 'MENTOR' | 'INVESTOR' | 'ADMIN' | string
  is_active: boolean
  avatar_url?: string | null
}

type AuthState = {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  logout: () => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        localStorage.setItem('bn_token', token)
        set({ token, user })
      },
      logout: () => {
        localStorage.removeItem('bn_token')
        set({ token: null, user: null })
      },
    }),
    { name: 'bn_auth' },
  ),
)
