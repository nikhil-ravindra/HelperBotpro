export type Lang = 'en' | 'kn' | 'hi' | 'ta' | 'te'
export type Role = 'elder' | 'caregiver' | 'doctor'
export type Slot = 'morning' | 'afternoon' | 'evening' | 'night'
export const SLOTS: Slot[] = ['morning', 'afternoon', 'evening', 'night']

export interface Explanation {
  purpose: string
  how: string
  watch: string
}

export interface Medicine {
  id: string
  name: string
  dose: string
  purposePlain: string
  timing: Slot[]
  days: number[] // 0 = Sunday. Empty means every day
  withFood: 'with' | 'without' | 'any'
  shape: 'round' | 'oval' | 'capsule' | 'sachet'
  colour: string // pill colour as shown in the reminder
  colourName: string
  explanation: Partial<Record<Lang, Explanation>>
}

export type DoseStatus = 'pending' | 'taken' | 'snoozed' | 'missed'
export interface DoseEvent {
  id: string
  medicineId: string
  slot: Slot
  scheduledAt: string // ISO
  status: DoseStatus
  snoozes: number
  snoozedUntil?: string
  shownAt?: string
  respondedAt?: string
}

export interface Routine {
  id: string
  title: string
  kind: 'water' | 'walk' | 'meal' | 'call'
  time: string // HH:MM
  days: number[]
}

export interface ChatMessage {
  id: string
  role: 'elder' | 'companion'
  text: string
  lang: Lang
  createdAt: string
  flag?: AlertType
  actions?: ('call_family' | 'call_112' | 'radio' | 'medicines')[]
}

export interface ThreadMessage {
  id: string
  from: 'arun' | 'shanta'
  text: string
  createdAt: string
}

export interface QuestionLog {
  id: string
  text: string
  createdAt: string
}

export type AlertType = 'sos' | 'inactivity' | 'missed_dose' | 'chat_flag' | 'scam' | 'fall'
export interface Alert {
  id: string
  type: AlertType
  summary: string
  createdAt: string
  status: 'open' | 'seen' | 'resolved'
  location?: { lat: number; lng: number }
}

export interface LifeStory {
  id: string
  prompt: string
  rawText: string
  polishedText: string
  createdAt: string
}

export interface FamilyNote {
  id: string
  fromName: string
  fromId: string
  transcript: string
  audioUrl?: string
  photoUrl?: string
  createdAt: string
  deliveredAt?: string
}

export interface Contact {
  id: string
  name: string
  relation: string
  phone: string // with country code, digits only
  isEmergency: boolean
  photoUrl?: string
  portrait: 'son' | 'daughter' | 'doctor' | 'other'
}

export interface SongClip {
  id: string
  audioUrl: string
  answer: string
  options: string[]
}

export interface ElderProfile {
  id: string
  name: string
  shortName: string
  age: number
  city: string
  lang: Lang
  textSize: 1 | 2 | 3
  checkInTime: string // HH:MM
  memoryTracking: boolean
  fallDetection: boolean
  memory: {
    family: string[]
    likes: string[]
    facts: string[]
  }
}

export interface Settings {
  demoMode: boolean
  onboarded: boolean
  lastActivity: string
  storyDayIndex: number
  checkInPromptedOn?: string
  forceCheckIn?: boolean
  routinesShown?: string[] // routine ids shown today, prefixed with the date
}

export interface DoctorShare {
  token: string
  expiresAt: string
  createdAt: string
}

export interface AppState {
  version: number
  profile: ElderProfile
  medicines: Medicine[]
  doses: DoseEvent[]
  routines: Routine[]
  messages: ChatMessage[]
  questions: QuestionLog[]
  alerts: Alert[]
  stories: LifeStory[]
  notes: FamilyNote[]
  thread: ThreadMessage[]
  contacts: Contact[]
  clips: SongClip[]
  shares: DoctorShare[]
  settings: Settings
  mood: { date: string; value: 'good' | 'okay' | 'low' }[]
}
