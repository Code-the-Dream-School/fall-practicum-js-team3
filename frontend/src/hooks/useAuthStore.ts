/*
  Auth store: remembers who is logged in, so any component can read it.

  What it holds:
  - user: the logged-in user, or null when nobody is logged in
  - token: the key the server gave us at login, sent with later requests
  - isLoading: true until the app has checked at startup whether the saved token is still valid
  - sessionError: a message when the saved login could not be checked because of a connection
    or server problem, otherwise null
  - sessionExpired: indicates whether a token has gone stale and a new login is required. With
    sessionExpired, design state is kept so work isn't lost when the session expires.

  What it does:
  - login(): sends the credentials, then saves the user and the token
  - logout(): tells the server, then forgets the user and the token
  - loadUser(): at startup (and when the user presses "Try again"), asks the server who the saved
    token belongs to. If the server says the token is not valid (401), the token is forgotten.
    If the check fails for another reason (no connection, server error), the token is kept and
    sessionError explains why.
  - expireSession(): clears the expired token and user while preserving the current design,
    so the user can sign in again without losing unsaved work

  The token is also saved in the browser (localStorage), so a page reload keeps you logged in.
*/
import { create } from 'zustand'
import { fetchCurrentUser, loginUser, logoutUser } from '../services/authApi'
import { ApiError, setUnauthorizedHandler } from '../services/apiClient'
import { useDesignStore } from './useDesignStore'
import type { LoginPayload, User } from '../types/auth'

// The name under which the token is saved in the browser
const TOKEN_STORAGE_KEY = 'blockcad_token'

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  sessionError: string | null
  sessionExpired: boolean
  expiredUserId: string | null

  login: (credentials: LoginPayload) => Promise<void>
  logout: () => Promise<void>
  loadUser: (signal?: AbortSignal) => Promise<void>
  expireSession: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem(TOKEN_STORAGE_KEY), // a token saved from an earlier visit, if any
  isLoading: true,
  sessionError: null, // a message when the saved login could not be checked (no connection or server problem)
  sessionExpired: false,
  expiredUserId: null,

  async login(credentials) {
    // If the server refuses, this throws, and the login form shows the error
    const { token, user } = await loginUser(credentials)
    const { sessionExpired, expiredUserId } = get()

    if (sessionExpired && expiredUserId && user.id !== expiredUserId) {
      useDesignStore.getState().reset()
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, token)

    set({
      token,
      user,
      sessionError: null,
      sessionExpired: false,
      expiredUserId: null,
    })
  },

  async logout() {
    const { token } = get()
    try {
      if (token) await logoutUser(token)
    } catch {
      // Even if the server call fails, the user must still be logged out here
    } finally {
      useDesignStore.getState().reset()
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      set({
        token: null,
        user: null,
        sessionError: null,
        sessionExpired: false,
        expiredUserId: null,
      })
    }
  },

  async loadUser(signal) {
    const { token } = get()
    if (!token) {
      // Nobody was logged in, so there is nothing to check
      set({ isLoading: false, sessionError: null })
      return
    }
    set({ isLoading: true, sessionError: null }) // a new check starts: show "loading" and clear an old message
    try {
      const user = await fetchCurrentUser(token, signal)
      set({ user, isLoading: false })
    } catch (error) {
      // The request was cancelled because the component went away
      // isLoading stays true on purpose: the startup effect in AppRoutes runs loadUser
      // again (for example in React StrictMode), and that new call sets isLoading to false.
      if (signal?.aborted) return
      // The server says the token is not valid or has expired: forget it
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
        set({ token: null, user: null, isLoading: false })
        return
      }
      // Any other problem (no connection, server error) says nothing about the token.
      // Keep the token, but do not treat the user as logged in: the Header offers a retry.
      set({
        isLoading: false,
        sessionError:
          error instanceof Error
            ? error.message
            : 'Could not check your saved login.',
      })
    }
  },

  expireSession() {
    const { user } = get()

    localStorage.removeItem(TOKEN_STORAGE_KEY)
    set({
      token: null,
      user: null,
      isLoading: false,
      sessionError: null,
      sessionExpired: true,
      expiredUserId: user?.id ?? null,
    })
  },
}))

setUnauthorizedHandler(() => {
  useAuthStore.getState().expireSession()
})
