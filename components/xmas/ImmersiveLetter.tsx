'use client'

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { motion, useScroll, useTransform, type Transition, type Variants } from 'motion/react'
import { LETTER, MUSIC } from '@/lib/xmas/letter'
import Ambient from './Ambient'
import { EmbossedSprig, FoilOrnament } from './Ornaments'
import ReplySection, { type ReplyMode } from './ReplySection'

const EASE_OUT: Transition['ease'] = [0.16, 1, 0.3, 1]
const EASE_PEN: Transition['ease'] = [0.45, 0.05, 0.2, 1]

const SECTIONS = [
  { id: 'portada', label: 'Portada' },
  { id: 'versiculo', label: 'Versículo' },
  { id: 'saludo', label: 'Saludo' },
  { id: 'mensaje', label: 'Mensaje' },
  { id: 'deseo', label: 'Deseo' },
  { id: 'firma', label: 'Firma' },
  { id: 'respuesta', label: 'Tu respuesta' },
] as const

/** Cada pantalla revela sus piezas en cascada cuando entra en vista. */
const cascade: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.16, delayChildren: 0.15 } },
}
/** La tinta se asienta: sube un poco y gana nitidez. */
const ink: Variants = {
  hidden: { opacity: 0, y: 22, filter: 'blur(6px)' },
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transitionEnd: { filter: 'none' },
    transition: { duration: 1.3, ease: EASE_OUT },
  },
}
/** Palabras que emergen desde una línea, como un titular grabado. */
const word: Variants = {
  hidden: { y: '108%', rotate: 2 },
  shown: { y: '0%', rotate: 0, transition: { duration: 1.25, ease: EASE_OUT } },
}

interface ImmersiveLetterProps {
  salutation: string | null
  recipient: string | null
  animated: boolean
  leaving: boolean
  onClose: () => void
  guestId: string | null
  initialReply: string | null
  replyMode: ReplyMode
}

export default function ImmersiveLetter({
  salutation,
  recipient,
  animated,
  leaving,
  onClose,
  guestId,
  initialReply,
  replyMode,
}: ImmersiveLetterProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  // Mientras escribe, el scroll por imanes se suspende (el teclado del móvil cambia el alto).
  const [typing, setTyping] = useState(false)
  const [active, setActive] = useState<string>('portada')

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id.replace('xmas-', ''))
      },
      { root, threshold: 0.55 },
    )
    root.querySelectorAll('.xmas-snap').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const go = (id: string) =>
    document.getElementById(`xmas-${id}`)?.scrollIntoView({ behavior: animated ? 'smooth' : 'auto', block: 'start' })

  const reveal = animated
    ? { initial: 'hidden' as const, whileInView: 'shown' as const, viewport: { root: scrollRef, amount: 0.4, once: true } }
    : { initial: false as const, animate: 'shown' as const }

  return (
    <motion.div
      className="xmas-world fixed inset-0 z-40"
      initial={{ opacity: 0, scale: animated ? 1.06 : 1 }}
      animate={leaving ? { opacity: 0, scale: animated ? 0.97 : 1 } : { opacity: 1, scale: 1 }}
      transition={{ duration: leaving ? 0.6 : animated ? 1.1 : 0.3, ease: EASE_OUT }}
    >
      <div aria-hidden className="xmas-world-paper absolute inset-0" />
      <div aria-hidden className="xmas-world-light absolute inset-0" />
      {animated && <Ambient kind="gold" className="absolute inset-0" />}
      {/* Marco hundido por la plancha de impresión, con filete rojo y filete de oro */}
      <div aria-hidden className="xmas-plate pointer-events-none absolute inset-[clamp(10px,2.2vw,24px)] z-[1]" />

      <nav className="xmas-indicator" aria-label="Partes de la carta">
        <span className="xmas-indicator-line" aria-hidden />
        {SECTIONS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Ir a ${s.label}`}
            aria-current={active === s.id ? 'true' : undefined}
            className={`xmas-dot ${active === s.id ? 'is-active' : ''}`}
            onClick={() => go(s.id)}
          >
            <span className="xmas-dot-core" aria-hidden />
            <span className="xmas-dot-label">
              {String(i + 1).padStart(2, '0')} {s.label}
            </span>
          </button>
        ))}
      </nav>

      <div ref={scrollRef} className={`xmas-scroll relative z-[2] snap-y ${typing ? 'snap-none' : 'snap-mandatory'}`}>
        {/* 1 · Portada */}
        <Screen id="portada">
          <motion.div variants={cascade} {...reveal} className="flex flex-col items-center">
            <ParallaxSeal scrollRef={scrollRef} animated={animated} />
            <motion.p variants={ink} className="xmas-foil mt-8 text-[0.8rem] font-medium uppercase tracking-[0.5em]">
              Navidad · 2026
            </motion.p>
            <h1 className="xmas-press mt-7 font-[family-name:var(--font-cormorant)] text-[clamp(3rem,11vw,7rem)] font-light leading-[0.98] tracking-[-0.015em]">
              <Words text="Luz, Gratitud" />
              <br />
              <Words text="y Esperanza." italicLast />
            </h1>
            <motion.div variants={ink}>
              <FoilOrnament className="mt-10" />
            </motion.div>
            <motion.p variants={ink} className="mt-6 text-[clamp(1.05rem,2.6vw,1.3rem)] italic text-[var(--xmas-world-soft)]">
              Una carta de {LETTER.author}
            </motion.p>
          </motion.div>
          <ScrollCue animated={animated} />
        </Screen>

        {/* 2 · Versículo */}
        <Screen id="versiculo">
          <motion.div variants={cascade} {...reveal} className="flex max-w-[44rem] flex-col items-center">
            <motion.div variants={ink}>
              <EmbossedSprig className="w-[min(46vw,13rem)]" />
            </motion.div>
            <motion.blockquote
              variants={ink}
              className="xmas-press-ink mt-10 font-[family-name:var(--font-cormorant)] text-[clamp(1.85rem,5.4vw,3.3rem)] font-light italic leading-[1.2]"
            >
              {LETTER.verse}
            </motion.blockquote>
            <motion.div variants={ink}>
              <FoilOrnament className="mt-10" width={120} />
            </motion.div>
            <motion.p variants={ink} className="xmas-foil mt-5 text-[0.85rem] font-semibold uppercase tracking-[0.42em]">
              {LETTER.verseSource}
            </motion.p>
          </motion.div>
        </Screen>

        {/* 3 · Saludo y primer párrafo */}
        <Screen id="saludo">
          <motion.div variants={cascade} {...reveal} className="flex max-w-[38rem] flex-col items-center">
            <motion.p variants={ink} className="xmas-foil text-[0.78rem] font-medium uppercase tracking-[0.46em]">
              Una carta para ti
            </motion.p>
            {recipient && salutation ? (
              <h2 className="mt-7 flex flex-col items-center">
                <motion.span variants={ink} className="text-[clamp(1.5rem,4vw,2.1rem)] font-light italic text-[var(--xmas-world-soft)]">
                  {salutation}
                </motion.span>
                <motion.span
                  className="xmas-press -mt-1 px-[0.15em] py-[0.12em] font-[family-name:var(--font-pinyon)] leading-[1.1]"
                  style={{ fontSize: recipient.length > 20 ? 'clamp(2.4rem,8vw,4.4rem)' : 'clamp(3rem,10vw,5.6rem)' }}
                  variants={{
                    hidden: { clipPath: 'inset(-25% 100% -25% 0%)' },
                    shown: { clipPath: 'inset(-25% 0% -25% 0%)', transition: { duration: 1.9, ease: EASE_PEN } },
                  }}
                >
                  {recipient}
                </motion.span>
              </h2>
            ) : (
              <motion.h2 variants={ink} className="xmas-press mt-7 text-[clamp(1.9rem,5.4vw,3rem)] font-light italic leading-tight">
                {LETTER.genericGreeting}
              </motion.h2>
            )}
            <motion.p variants={ink} className="xmas-body mt-9">
              {LETTER.firstParagraph}
            </motion.p>
          </motion.div>
        </Screen>

        {/* 4 · Mensaje: la frase en negrita del PDF se vuelve el centro de la pantalla */}
        <Screen id="mensaje">
          <motion.div variants={cascade} {...reveal} className="flex max-w-[40rem] flex-col items-center">
            <motion.p variants={ink} className="xmas-body">
              {LETTER.secondParagraph.before}
            </motion.p>
            <motion.p
              variants={ink}
              className="xmas-press my-9 font-[family-name:var(--font-cormorant)] text-[clamp(2rem,6vw,3.6rem)] font-normal italic leading-[1.12]"
            >
              <strong className="font-medium">{LETTER.secondParagraph.emphasis}</strong>
              {/* El punto y coma del PDF cierra la frase destacada */}
              {LETTER.secondParagraph.after.startsWith(';') ? ';' : ''}
            </motion.p>
            <motion.p variants={ink} className="xmas-body">
              {LETTER.secondParagraph.after.replace(/^;\s*/, '')}
            </motion.p>
          </motion.div>
        </Screen>

        {/* 5 · Deseo */}
        <Screen id="deseo">
          <motion.div variants={cascade} {...reveal} className="flex max-w-[46rem] flex-col items-center">
            <motion.div variants={ink} className="flex items-center gap-4">
              <EmbossedSprig className="w-[min(30vw,9rem)]" />
              <EmbossedSprig className="w-[min(30vw,9rem)]" flip />
            </motion.div>
            <motion.p
              variants={ink}
              className="xmas-press mt-10 font-[family-name:var(--font-cormorant)] text-[clamp(2.3rem,7.4vw,5rem)] font-light leading-[1.06] tracking-[-0.01em]"
            >
              {LETTER.wish}
            </motion.p>
            <motion.div variants={ink}>
              <FoilOrnament className="mt-12" />
            </motion.div>
          </motion.div>
        </Screen>

        {/* 6 · Firma */}
        <Screen id="firma">
          <Signature reveal={reveal} animated={animated} />
        </Screen>

        {/* 7 · Respuesta: lo que el destinatario quiere decirle a Luis José */}
        <Screen id="respuesta">
          <motion.div variants={cascade} {...reveal} className="flex w-full flex-col items-center">
            <motion.p variants={ink} className="xmas-foil text-[0.78rem] font-medium uppercase tracking-[0.46em]">
              Tu respuesta
            </motion.p>
            <motion.h2
              variants={ink}
              className="xmas-press mt-6 font-[family-name:var(--font-cormorant)] text-[clamp(2.1rem,6.4vw,3.6rem)] font-light italic leading-[1.08]"
            >
              Comparte lo que sientes
            </motion.h2>
            <motion.p variants={ink} className="mt-4 max-w-[30rem] text-[clamp(1.05rem,2.6vw,1.25rem)] italic text-[var(--xmas-world-soft)]">
              Escríbele unas líneas a Luis José; él las leerá esta Navidad.
            </motion.p>
            <motion.div variants={ink} className="mt-10 flex w-full justify-center">
              <ReplySection
                guestId={guestId}
                initialMessage={initialReply}
                mode={replyMode}
                animated={animated}
                onTypingChange={setTyping}
              />
            </motion.div>
          </motion.div>
          <motion.div
            className="mt-20 flex flex-col items-center gap-5"
            initial={animated ? { opacity: 0 } : false}
            whileInView={{ opacity: 1 }}
            viewport={{ root: scrollRef, amount: 0.6, once: true }}
            transition={{ duration: 0.9, delay: animated ? 0.6 : 0 }}
          >
            <button
              type="button"
              onClick={onClose}
              className="group relative whitespace-nowrap px-1 py-2 text-[0.8rem] font-semibold uppercase tracking-[0.2em] text-[var(--xmas-red)] sm:text-[0.86rem] sm:tracking-[0.32em] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[var(--xmas-red)]"
            >
              Guardar la carta en el sobre
              <span className="absolute inset-x-0 bottom-0 h-px origin-center scale-x-[0.35] bg-[var(--xmas-gold)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100" />
            </button>
            <p className="max-w-[22rem] text-[0.72rem] italic leading-snug text-[var(--xmas-world-soft)]/80">{MUSIC.credit}</p>
          </motion.div>
        </Screen>
      </div>
    </motion.div>
  )
}

function Screen({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section
      id={`xmas-${id}`}
      className="xmas-snap relative flex min-h-svh flex-col items-center justify-center px-[clamp(2.4rem,9vw,7rem)] py-[clamp(5rem,12vh,8rem)] text-center"
    >
      {children}
    </section>
  )
}

function Words({ text, italicLast = false }: { text: string; italicLast?: boolean }) {
  const parts = text.split(' ')
  return (
    <>
      {parts.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden px-[0.04em] pb-[0.12em] align-bottom">
          <motion.span variants={word} className={`inline-block ${italicLast && i === parts.length - 1 ? 'italic' : ''}`}>
            {w}
          </motion.span>
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

/** Sello de Avelujo en relieve seco; flota más lento que el texto al desplazarse. */
function ParallaxSeal({ scrollRef, animated }: { scrollRef: RefObject<HTMLDivElement | null>; animated: boolean }) {
  const { scrollY } = useScroll({ container: scrollRef })
  const y = useTransform(scrollY, [0, 800], [0, animated ? 160 : 0])
  const opacity = useTransform(scrollY, [0, 500], [1, animated ? 0.2 : 1])
  return (
    <motion.div style={{ y, opacity }}>
      <motion.div variants={ink} className="w-[clamp(5.5rem,16vw,8rem)]">
        {/* Relieve seco: papel con la forma del sello; el detalle se marca apenas */}
        <div className="xmas-raised-seal aspect-square w-full">
          <div className="xmas-raised-seal-face h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/xmas/seal.png" alt="" className="h-full w-full object-contain" draggable={false} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ScrollCue({ animated }: { animated: boolean }) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-[clamp(2.2rem,6vh,3.5rem)] flex flex-col items-center gap-2 text-[var(--xmas-world-soft)]"
      initial={animated ? { opacity: 0 } : false}
      animate={{ opacity: 0.85 }}
      transition={{ delay: animated ? 2.4 : 0, duration: 1 }}
    >
      <span className="text-[0.66rem] uppercase tracking-[0.36em]">Desliza hacia abajo</span>
      <motion.svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={animated ? { y: [0, 6, 0] } : undefined}
        transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
      >
        <path d="M6 9l6 6 6-6" />
      </motion.svg>
    </motion.div>
  )
}

type Reveal =
  | { initial: 'hidden'; whileInView: 'shown'; viewport: object }
  | { initial: false; animate: 'shown' }

function Signature({ reveal, animated }: { reveal: Reveal; animated: boolean }) {
  return (
    <motion.div variants={cascade} {...reveal} className="flex flex-col items-center">
      <motion.p variants={ink} className="text-[clamp(1.4rem,3.6vw,1.9rem)] font-light italic text-[var(--xmas-world-soft)]">
        {LETTER.closing}
      </motion.p>
      <motion.div
        className="mt-4"
        variants={{
          hidden: { clipPath: 'inset(-15% 100% -15% 0%)' },
          shown: { clipPath: 'inset(-15% 0% -15% 0%)', transition: { duration: 2, delay: 0.2, ease: EASE_PEN } },
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/xmas/signature.png"
          alt="Firma de Luis José Avendaño"
          className="xmas-signature h-auto w-[min(70vw,20rem)]"
          draggable={false}
        />
      </motion.div>
      <motion.p variants={ink} className="mt-3 text-[0.86rem] font-medium uppercase tracking-[0.32em] text-[var(--xmas-world-ink)]">
        {LETTER.author}
      </motion.p>
      <motion.div
        className="mt-10 w-[clamp(5.5rem,18vw,7.5rem)]"
        // El lacre baja y se estampa: llega grande y difuso, se asienta firme.
        variants={{
          hidden: { scale: 1.5, opacity: 0, rotate: -18, filter: 'blur(3px)' },
          shown: {
            scale: 1,
            opacity: 1,
            rotate: -8,
            filter: 'blur(0px)',
            transitionEnd: { filter: 'none' },
            transition: { duration: 0.6, delay: animated ? 1.4 : 0, ease: [0.2, 0.9, 0.3, 1.05] },
          },
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/xmas/seal.png" alt="Sello de Avelujo" className="xmas-seal w-full" draggable={false} />
      </motion.div>
    </motion.div>
  )
}
