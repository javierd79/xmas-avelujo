'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'

const TARGET_VOLUME = 0.5

/**
 * Piano de fondo. Solo empieza con un gesto del destinatario (romper el sello),
 * entra con un fundido lento y se puede silenciar en cualquier momento.
 */
export function useMusic(src: string) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const fade = useRef(0)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)

  useEffect(
    () => () => {
      cancelAnimationFrame(fade.current)
      audio.current?.pause()
    },
    [],
  )

  const rampTo = useCallback((el: HTMLAudioElement, to: number, ms: number, then?: () => void) => {
    cancelAnimationFrame(fade.current)
    const from = el.volume
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      el.volume = from + (to - from) * k * k * (3 - 2 * k)
      if (k < 1) fade.current = requestAnimationFrame(step)
      else then?.()
    }
    fade.current = requestAnimationFrame(step)
  }, [])

  /** Llamar dentro del gesto (clic/tecla): los navegadores lo exigen. */
  const start = useCallback(() => {
    if (audio.current) return
    const el = new Audio(src)
    el.loop = true
    el.volume = 0
    el.preload = 'auto'
    audio.current = el
    el.play()
      .then(() => {
        setStarted(true)
        rampTo(el, TARGET_VOLUME, 3500)
      })
      .catch(() => {
        // Sin permiso para sonar: el botón queda disponible para intentarlo a mano.
        setStarted(true)
        setMuted(true)
      })
  }, [rampTo, src])

  const toggle = useCallback(() => {
    const el = audio.current
    if (!el) return
    if (muted) {
      setMuted(false)
      el.play().catch(() => setMuted(true))
      rampTo(el, TARGET_VOLUME, 1200)
    } else {
      setMuted(true)
      rampTo(el, 0, 700, () => el.pause())
    }
  }, [muted, rampTo])

  return { started, muted, start, toggle }
}

export function MusicToggle({ muted, onToggle, tone }: { muted: boolean; onToggle: () => void; tone: 'light' | 'dark' }) {
  const color = tone === 'light' ? 'text-[var(--xmas-ivory)]' : 'text-[var(--xmas-red)]'
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      aria-pressed={!muted}
      aria-label={muted ? 'Activar la música' : 'Silenciar la música'}
      className={`fixed bottom-[clamp(1.1rem,3vw,2.2rem)] left-[clamp(1.1rem,3vw,2.2rem)] z-[60] flex items-center gap-2.5 px-2 py-2 font-[family-name:var(--font-cormorant)] text-[0.78rem] uppercase tracking-[0.28em] transition-colors duration-700 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-current ${color}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 0.85, y: 0 }}
      whileHover={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <span aria-hidden className="flex h-3.5 items-end gap-[3px]">
        {[0.55, 1, 0.7, 0.85].map((peak, i) => (
          <motion.span
            key={i}
            className="w-[2px] origin-bottom rounded-full bg-current"
            style={{ height: '100%' }}
            animate={muted ? { scaleY: 0.18 } : { scaleY: [0.25, peak, 0.35, peak * 0.8, 0.25] }}
            transition={
              muted ? { duration: 0.4 } : { duration: 1.6 + i * 0.23, repeat: Infinity, ease: 'easeInOut' }
            }
          />
        ))}
      </span>
      {muted ? 'Música' : 'Piano'}
    </motion.button>
  )
}
