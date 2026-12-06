import { useTranslation } from 'react-i18next'
import { VideoCamera } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { PhoneIcon } from '../../components/icons'
import { photoSrc } from '../../components/illustrations'
import { ElderTitle } from '../../components/ui'
import { useReadAloud } from './ElderLayout'

/* Big photo tiles. One tap to call, one tap for a WhatsApp video call. */
export default function People() {
  const { t } = useTranslation()
  const { state } = useStore()
  const people = state.contacts.slice(0, 4) // at most four on the elder screen
  useReadAloud(`${t('peopleTitle')}. ${people.map((p) => p.name).join(', ')}`)

  return (
    <div>
      <ElderTitle>{t('peopleTitle')}</ElderTitle>
      <ul className="space-y-6">
        {people.map((p) => (
          <li key={p.id} className="card overflow-hidden">
            <img src={photoSrc(p.photoUrl, p.portrait)} alt={p.name} className="aspect-[4/3] w-full border-b border-line object-cover" />
            <div className="p-5">
              <p className="text-e-h2 font-display text-ink">{p.name}</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <a href={`tel:+${p.phone}`} className="btn-primary min-h-[88px] flex-col gap-1 px-2 text-e-lg" aria-label={`${t('call')} ${p.name}`}>
                  <PhoneIcon />
                  {t('call')}
                </a>
                <a href={`https://wa.me/${p.phone}`} target="_blank" rel="noreferrer" className="btn-quiet min-h-[88px] flex-col gap-1 px-2 text-e-lg" aria-label={`${t('videoCall')} ${p.name}`}>
                  <VideoCamera size={30} className="shrink-0" aria-hidden="true" />
                  {t('videoCall')}
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
