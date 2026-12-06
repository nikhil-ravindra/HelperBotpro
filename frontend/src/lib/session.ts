/* Who is using the app right now. Chosen on the login page, kept for the browser tab. */
export const USER_KEY = 'hb-user'
export const CHAT_SINCE_KEY = 'hb-chat-since'

export const TEAM = ['Nikhil Ravindra', 'Yuvraj Rai', 'Vansh', 'Nischal', 'Neel Gupta'] as const

export function currentUser(): string | null {
  return sessionStorage.getItem(USER_KEY)
}
export function setUser(name: string) {
  sessionStorage.setItem(USER_KEY, name)
}
export function clearUser() {
  sessionStorage.removeItem(USER_KEY)
}
/** Time this sitting started: Shanta's Talk screen only shows chat from after it. */
export function chatSince(): number {
  const v = sessionStorage.getItem(CHAT_SINCE_KEY)
  if (v) return Number(v)
  const now = Date.now()
  sessionStorage.setItem(CHAT_SINCE_KEY, String(now))
  return now
}

/** Back to the start page: forget the family sign-in and this sitting's chat. */
export function logout() {
  sessionStorage.removeItem('hb-family-session')
  sessionStorage.removeItem(USER_KEY)
  sessionStorage.removeItem(CHAT_SINCE_KEY)
}
