import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { AppError, supabase, toAppError, unwrap } from '@/lib/supabase'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'employee'
  is_active: boolean
}

interface AuthState {
  /** undefined while the saved session is being read. */
  session: Session | null | undefined
  /** True after opening a password reset link. */
  isRecovering: boolean
  finishRecovery: () => void
}

const AuthContext = createContext<AuthState>({ session: undefined, isRecovering: false, finishRecovery: () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>()
  const [isRecovering, setRecovering] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') {
        setRecovering(false)
        queryClient.clear()
      }
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  return (
    <AuthContext.Provider value={{ session, isRecovering, finishRecovery: () => setRecovering(false) }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

export function useProfileQuery() {
  const { session } = useAuth()
  const id = session?.user.id
  return useQuery({
    queryKey: ['profile', id],
    enabled: Boolean(id),
    queryFn: () => unwrap<Profile>(supabase.from('profiles').select('*').eq('id', id!).single()),
  })
}

/** For screens inside the app layout, where the profile is always loaded. */
export function useProfile(): Profile {
  const { data } = useProfileQuery()
  if (!data) throw new Error('useProfile was used outside the signed-in area')
  return data
}
export const useIsAdmin = () => useProfile().role === 'admin'

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (!error) return
  if (error.status === 400) throw new AppError('The email or password is not correct.')
  throw toAppError(error)
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error?.status === 429) throw new AppError('Too many requests. Please wait a few minutes and try again.')
  if (error) throw toAppError(error)
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error.code === 'same_password' || error.code === 'weak_password' ? new AppError(error.message) : toAppError(error)
}
