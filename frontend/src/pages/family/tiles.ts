import { Sun, Pill, ChatCircleText, Brain, BookOpen, AddressBook, Stethoscope, FileText } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'

export interface Tile {
  to: string
  title: string
  blurb: string
  from: string
  to2: string
  Icon: Icon
}

export const TILES: Tile[] = [
  { to: '/family/today', title: 'Today', blurb: 'How Amma is doing right now', from: '#F5B83D', to2: '#E8604C', Icon: Sun },
  { to: '/family/medicines', title: 'Medicines', blurb: 'Her tablets and their times', from: '#3FA66B', to2: '#1F7A8C', Icon: Pill },
  { to: '/family/messages', title: 'Messages', blurb: 'Chat with Amma, send voice notes and photos', from: '#3B8FD9', to2: '#8B5CC7', Icon: ChatCircleText },
  { to: '/family/insights', title: 'Memory patterns', blurb: 'Gentle notes on memory and mood', from: '#8B5CC7', to2: '#E0577F', Icon: Brain },
  { to: '/family/memory-book', title: 'Memory Book', blurb: 'Her life stories, ready to print', from: '#E0577F', to2: '#E8604C', Icon: BookOpen },
  { to: '/family/report', title: 'Weekly report', blurb: 'A one page summary of the week', from: '#1F7A8C', to2: '#3B8FD9', Icon: FileText },
  { to: '/family/contacts', title: 'Contacts and settings', blurb: 'Phone numbers, language and text size', from: '#E8604C', to2: '#8B5CC7', Icon: AddressBook },
  { to: '/family/doctor-link', title: 'Doctor link', blurb: 'Share a read only summary with Dr. Meera', from: '#3FA66B', to2: '#F5B83D', Icon: Stethoscope },
]
