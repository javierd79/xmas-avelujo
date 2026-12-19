'use client'

import { useId, useState } from 'react'
import { AnimatePresence, motion, type Transition } from 'motion/react'
import { REPLY_MAX_LENGTH, REPLY_NAME_MAX_LENGTH } from '@/lib/data/types'

const EASE_OUT: Transition['ease'] = [0.16, 1, 0.3, 1]

export type ReplyMode = 'live' | 'preview'

interface ReplySectionProps {
  guestId: string | null
  /** Lo que ya escribió antes (solo con destinatario). */
  initialMessage: string | null
  mode: ReplyMode
  animated: boolean
  onTypingChange: (typing: boolean) => void
}

type Phase = 'writing' | 'sending' | 'sent'

/**
 * Una tarjetita pautada dentro de la carta: el destinatario escribe lo que siente
 * y la "sella" para enviársela a Luis José.
 */
export default function ReplySection({ guestId, initialMessage, mode, animated, onTypingChange }: ReplySectionProps) {
  const [phase, setPhase] = useState<Phase>(initialMessage ? 'sent' : 'writing')
  const [message, setMessage] = useState(initialMessage ?? '')
  const [name, setName] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [stamped, setStamped] = useState(!initialMessage)
  const ids = { message: useId(), name: useId(), status: useId() }
  const needsName = guestId === null

  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (phase === 'sending') return
    const text = message.trim()
    if (text.length < 2) return setError('Escribe tu mensaje antes de enviarlo.')
    if (needsName && name.trim().length < 2) return setError('Escribe tu nombre para que Luis José sepa quién le escribe.')

    setError(null)
    setPhase('sending')
    try {
      if (mode === 'preview') {
        await new Promise((r) => setTimeout(r, 700))
      } else {
        const response = await fetch('/api/letter/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guestId, name, message: text, website }),
        })
        const payload = (await response.json().catch(() => ({}))) as { error?: string }
        if (!response.ok) throw new Error(payload.error ?? 'No pudimos enviar tu mensaje.')
      }
      setMessage(text)
      setStamped(true)
      setPhase('sent')
      onTypingChange(false)
    } catch (err) {
      setPhase('writing')
      setError(err instanceof Error ? err.message : 'No pudimos enviar tu mensaje. Inténtalo de nuevo.')
    }
  }

  const sent = phase === 'sent'

  return (
    <form onSubmit={send} className="flex w-full max-w-[34rem] flex-col items-center" noValidate>
      <div className="xmas-note relative w-full px-[clamp(1.3rem,5vw,2.4rem)] pb-[clamp(1.4rem,4vw,2rem)] pt-[clamp(1.6rem,5vw,2.3rem)] text-left">
        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            >
              <p className="xmas-note-lines min-h-[8.4rem] whitespace-pre-line font-[family-name:var(--font-cormorant)] text-[clamp(1.2rem,3.4vw,1.4rem)] italic text-[var(--xmas-world-ink)]">
                {message}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="writing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
            >
              {needsName && (
                <label htmlFor={ids.name} className="mb-5 block">
                  <span className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-[var(--xmas-world-soft)]">Tu nombre</span>
                  <input
                    id={ids.name}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={REPLY_NAME_MAX_LENGTH}
                    autoComplete="name"
                    onFocus={() => onTypingChange(true)}
                    onBlur={() => onTypingChange(false)}
                    className="mt-1 w-full border-b border-[var(--xmas-red)]/30 bg-transparent pb-1 font-[family-name:var(--font-cormorant)] text-[1.3rem] text-[var(--xmas-world-ink)] placeholder:text-[var(--xmas-world-soft)]/50 focus:border-[var(--xmas-red)] focus:outline-none"
                    placeholder="Como te conoce Luis José"
                  />
                </label>
              )}
              <label htmlFor={ids.message} className="sr-only">
                Tu mensaje para Luis José
              </label>
              <textarea
                id={ids.message}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, REPLY_MAX_LENGTH))}
                onFocus={() => onTypingChange(true)}
                onBlur={() => onTypingChange(false)}
                rows={5}
                maxLength={REPLY_MAX_LENGTH}
                aria-describedby={ids.status}
                placeholder="Querido Luis José…"
                disabled={phase === 'sending'}
                className="xmas-note-lines block w-full resize-none bg-transparent font-[family-name:var(--font-cormorant)] text-[clamp(1.2rem,3.4vw,1.4rem)] italic text-[var(--xmas-world-ink)] placeholder:text-[var(--xmas-world-soft)]/55 focus:outline-none disabled:opacity-60"
              />
              <p className="mt-2 text-right text-[0.72rem] tabular-nums text-[var(--xmas-world-soft)]/80" aria-hidden>
                {message.length} / {REPLY_MAX_LENGTH}
              </p>
              {/* Campo trampa para bots: fuera de la vista y del teclado */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="absolute -left-[9999px] h-px w-px opacity-0"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* El lacre sella la nota al enviarla */}
        <AnimatePresence>
          {sent && stamped && (
            <motion.img
              src="/xmas/seal.png"
              alt=""
              aria-hidden
              draggable={false}
              className="xmas-seal pointer-events-none absolute -bottom-6 right-2 w-[clamp(3.6rem,13vw,4.8rem)] sm:-right-4"
              initial={animated ? { scale: 1.6, opacity: 0, rotate: -20, filter: 'blur(3px)' } : false}
              animate={{ scale: 1, opacity: 1, rotate: -9, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.25 } }}
              transition={{ duration: 0.55, delay: animated ? 0.35 : 0, ease: [0.2, 0.9, 0.3, 1.05] }}
            />
          )}
        </AnimatePresence>
      </div>

      <div id={ids.status} aria-live="polite" className="mt-9 flex min-h-[3.5rem] flex-col items-center gap-3 text-center">
        {sent ? (
          <>
            <p className="text-[clamp(1.1rem,2.8vw,1.3rem)] italic text-[var(--xmas-world-soft)]">
              {mode === 'preview'
                ? 'Así se verá cuando lo envíen. En la vista previa no se guarda nada.'
                : 'Tus palabras ya están con Luis José. Gracias por abrirle tu corazón.'}
            </p>
            {(guestId !== null || mode === 'preview') && (
              <button
                type="button"
                onClick={() => {
                  setStamped(false)
                  setPhase('writing')
                }}
                className="text-[0.78rem] font-semibold uppercase tracking-[0.24em] text-[var(--xmas-red)] underline decoration-[var(--xmas-gold)] underline-offset-[6px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--xmas-red)]"
              >
                Editar mi mensaje
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="submit"
              disabled={phase === 'sending'}
              className="xmas-send group relative inline-flex items-center gap-3 px-7 py-3.5 text-[0.82rem] font-semibold uppercase tracking-[0.26em] text-[#fbf3e4] transition-[filter,transform] duration-500 hover:-translate-y-px disabled:cursor-wait focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--xmas-red)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/xmas/seal.png" alt="" aria-hidden className="h-6 w-6 object-contain" draggable={false} />
              {phase === 'sending' ? 'Sellando…' : 'Sellar y enviar'}
            </button>
            {error && <p className="max-w-[26rem] text-[1rem] italic text-[var(--xmas-red)]">{error}</p>}
          </>
        )}
      </div>
    </form>
  )
}
