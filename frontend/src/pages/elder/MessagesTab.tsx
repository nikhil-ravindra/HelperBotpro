import { useStore } from '../../lib/store'
import { uid } from '../../lib/seed'
import { ChatThread, Composer } from '../../components/ChatThread'
import { tx } from '../../lib/elderText'
import { useReadAloud } from './ElderLayout'

/* Shanta's messages. What Arun types shows up here straight away, and she can answer. */
export default function MessagesTab() {
  const { state, update } = useStore()
  const lang = state.profile.lang
  const last = state.thread[state.thread.length - 1]
  useReadAloud(last ? `${last.from === 'arun' ? 'Arun' : ''} ${last.text}` : tx(lang, 'messagesEmpty'))

  return (
    <div className="pt-4">
      <h1 className="text-e-h1 text-ink">{tx(lang, 'messagesTitle')}</h1>
      <div className="mt-4 min-h-[40vh] rounded-[24px] bg-gradient-to-b from-[#E2EFFB] to-[#F1E8FB] p-3">
        <ChatThread me="shanta" big empty={tx(lang, 'messagesEmpty')} />
      </div>
      <div className="sticky bottom-[96px] z-20 -mx-5 mt-4 bg-paper/95 px-5 py-3 backdrop-blur">
        <Composer
          big
          placeholder={tx(lang, 'messagePlaceholder')}
          label={tx(lang, 'sendBtn')}
          onSend={(text) =>
            update((s) => {
              s.thread.push({ id: uid('th'), from: 'shanta', text, createdAt: new Date().toISOString() })
            })
          }
        />
      </div>
    </div>
  )
}
