'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion, type Transition } from 'motion/react'
import type { Gender } from '@/lib/data/types'
import { LETTER, MUSIC, salutationFor } from '@/lib/xmas/letter'
import Ambient from './Ambient'
import ImmersiveLetter from './ImmersiveLetter'
import { MusicToggle, useMusic } from './useMusic'
import type { ReplyMode } from './ReplySection'

/** Apertura filmada (como la invitación de boda): foto fija + video del lacre rompiéndose. */
export interface EnvelopeFilm {
  video: string
  poster: string
}

interface ChristmasCardProps {
  name: string | null
  gender: Gender | null
  /** Destinatario real: se registra la lectura y se guarda su respuesta. */
  guestId?: string | null
  /** Lo que ya respondió antes, para que lo vea y lo pueda editar. */
  initialReply?: string | null
  /** En la vista previa la respuesta no se envía. */
  replyMode?: ReplyMode
  /** Si existe, reemplaza el sobre dibujado por la apertura filmada. */
  film?: EnvelopeFilm | null
}

/**
 * sealed → press (el dedo hunde el lacre) → crack (se parte y cae)
 *        → flap (la solapa gira con la luz) → rise (la carta sale)
 *        → dolly (la cámara se acerca hasta entrar en el papel)
 *        → letter (el mundo de la carta, pantalla a pantalla)
 */
type Step = 'sealed' | 'press' | 'crack' | 'flap' | 'rise' | 'dolly' | 'letter'

const ORDER: Step[] = ['sealed', 'press', 'crack', 'flap', 'rise', 'dolly', 'letter']
/** Toma de cámara: arranca suave, acelera y frena al llegar al papel. */
const EASE_DOLLY: Transition['ease'] = [0.7, 0, 0.18, 1]
const reached = (step: Step, target: Step) => ORDER.indexOf(step) >= ORDER.indexOf(target)

const EASE_OUT: Transition['ease'] = [0.16, 1, 0.3, 1]
const EASE_IN_OUT: Transition['ease'] = [0.65, 0, 0.35, 1]
/** Trazo de pluma: decidido al inicio, suave al levantar. */
const EASE_PEN: Transition['ease'] = [0.45, 0.05, 0.2, 1]

// Grieta del lacre: una línea quebrada casi horizontal por el centro de la cera.
const CRACK_POINTS = '0 51%, 14% 47%, 27% 53%, 41% 48%, 55% 54%, 69% 49%, 83% 53%, 100% 49%'
const SEAL_TOP = `polygon(0 0, 100% 0, ${CRACK_POINTS.split(', ').reverse().join(', ')})`
const SEAL_BOTTOM = `polygon(${CRACK_POINTS}, 100% 100%, 0 100%)`
const CRACK_PATH = 'M10 50 L14 47 L27 53 L41 48 L55 54 L69 49 L83 53 L90 50'
/** Motas de cera que saltan al partirse (posición y vuelo en % del lacre). */
const FLECKS = [
  { x: 18, y: 47, s: 4, dx: -38, up: 14, drop: 70, r: -120 },
  { x: 40, y: 50, s: 3, dx: -14, up: 22, drop: 95, r: 90 },
  { x: 60, y: 51, s: 3.5, dx: 18, up: 18, drop: 85, r: -70 },
  { x: 80, y: 49, s: 4.5, dx: 42, up: 12, drop: 65, r: 140 },
  { x: 50, y: 49, s: 2.5, dx: 4, up: 26, drop: 110, r: 60 },
]

export default function ChristmasCard({
  name,
  gender,
  film = null,
  guestId = null,
  initialReply = null,
  replyMode = 'live',
}: ChristmasCardProps) {
  // El servidor no conoce la preferencia: el primer render es igual en ambos
  // lados y la preferencia se aplica justo después de hidratar.
  const prefersReduced = useReducedMotion()
  const [reduceMotion, setReduceMotion] = useState(false)
  useEffect(() => setReduceMotion(prefersReduced === true), [prefersReduced])
  const [step, setStep] = useState<Step>('sealed')
  const [playing, setPlaying] = useState(false)
  const timers = useRef<number[]>([])
  const videoRef = useRef<HTMLVideoElement>(null)

  const recipient = name?.trim().replace(/\s+/g, ' ') || null
  const salutation = recipient ? salutationFor(gender) : null
  const music = useMusic(MUSIC.src)

  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  function open() {
    if (step !== 'sealed') return
    music.start()
    // Luis José sabrá que esta persona abrió su carta.
    if (guestId && replyMode === 'live') {
      fetch('/api/letter/opened', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId }),
        keepalive: true,
      }).catch(() => {})
    }
    if (reduceMotion) {
      setStep('letter')
      return
    }
    if (film) {
      setPlaying(true)
      setStep('press')
      const video = videoRef.current
      if (!video) return setStep('letter')
      video.currentTime = 0
      video.play().catch(() => setStep('letter'))
      return
    }
    const schedule = (at: number, next: Step) =>
      timers.current.push(window.setTimeout(() => setStep(next), at))
    setStep('press')
    schedule(200, 'crack')
    schedule(950, 'flap')
    schedule(1850, 'rise')
    schedule(2850, 'dolly')
    schedule(3600, 'letter')
  }

  const [closing, setClosing] = useState(false)

  function closeAgain() {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setClosing(true)
    timers.current.push(
      window.setTimeout(() => {
        setClosing(false)
        setPlaying(false)
        setStep('sealed')
      }, reduceMotion ? 300 : 650),
    )
  }

  const pressed = step === 'press'
  const cracked = reached(step, 'crack')
  const flapOpen = reached(step, 'flap')
  const rising = reached(step, 'rise')
  const dolly = reached(step, 'dolly')
  const reading = step === 'letter'

  return (
    <MotionConfig reducedMotion="user">
    <main className="xmas-tartan relative min-h-dvh overflow-x-hidden font-[family-name:var(--font-caslon-text)] text-[var(--xmas-ink)]">
      <div aria-hidden className="xmas-lamplight pointer-events-none fixed inset-0" />
      {!reduceMotion && !reading && <Ambient kind="snow" className="fixed inset-0 z-[45]" />}
      {/* Al acercarse la cámara, la mesa se oscurece en los bordes y queda solo la carta */}
      <motion.div
        aria-hidden
        className="xmas-dolly-vignette pointer-events-none fixed inset-0 z-[35]"
        initial={false}
        animate={{ opacity: dolly ? 1 : 0 }}
        transition={{ duration: 1, ease: EASE_IN_OUT }}
      />

        <AnimatePresence>
          {!reading && film ? (
            <FilmedEnvelope
              key="film"
              film={film}
              recipient={recipient}
              playing={playing}
              videoRef={videoRef}
              onOpen={open}
              onDone={() => setStep('letter')}
            />
          ) : !reading ? (
            <motion.section
              key="envelope"
              className="relative flex min-h-dvh flex-col items-center justify-center px-6 py-16"
              // Se queda debajo mientras la carta aparece encima, y luego se retira.
              exit={{ opacity: 0, transition: { delay: reduceMotion ? 0.35 : 1.1, duration: 0 } }}
            >
              <h1 className="sr-only">
                Tarjeta de Navidad 2026{recipient ? ` para ${recipient}` : ''}, de Luis José Avendaño
              </h1>

              <motion.div
                className="relative z-[36] origin-top"
                initial={false}
                // La cámara entra hacia la carta: el borde superior del sobre (donde
                // asoma la hoja) viaja al centro de la pantalla mientras todo crece.
                animate={dolly ? { scale: 3.6, y: '62%' } : { scale: 1, y: '0%' }}
                transition={{ duration: 1.35, ease: EASE_DOLLY }}
              >
              <motion.div
                className="relative aspect-[1.42] w-[min(88vw,660px,calc(62dvh*1.42))] [perspective:1800px]"
                // Aparece en calma, derecho y simétrico.
                initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: flapOpen ? -8 : 0, scale: 1 }}
                transition={{ duration: flapOpen ? 1 : 1.8, ease: EASE_OUT }}
              >
                <div aria-hidden className="xmas-envelope-shadow absolute inset-0 rounded-[3px]" />

                {/* Pared interior del sobre: forro de tartán */}
                <div className="xmas-stock xmas-stock--edge absolute inset-0 rounded-[3px]" />
                <div className="xmas-lining absolute inset-[3px]" />

                {/* La carta, guardada dentro */}
                <motion.div
                  aria-hidden
                  className="xmas-paper absolute inset-x-[5%] top-[5%] z-10 h-[90%] rounded-[2px] px-[8%] pt-[7%] text-center shadow-[0_-2px_10px_rgba(0,0,0,0.18)]"
                  initial={false}
                  animate={{ y: rising ? '-60%' : '0%' }}
                  transition={{ duration: 1.1, ease: EASE_OUT }}
                >
                  <p className="xmas-press font-[family-name:var(--font-cormorant)] text-[clamp(1.1rem,4.4vw,1.6rem)] font-light leading-tight">
                    {LETTER.title}
                  </p>
                  <div className="xmas-rule mx-auto mt-[6%] w-1/3" />
                </motion.div>

                {/* Bolsillo: solapas laterales e inferior, con el canto del papel iluminado */}
                <div className="pointer-events-none absolute inset-0 z-20">
                  <div className="xmas-stock xmas-stock--side absolute inset-0 [clip-path:polygon(0_0,50%_52%,0_100%)]" />
                  <div className="xmas-stock xmas-stock--side absolute inset-0 [clip-path:polygon(100%_0,50%_52%,100%_100%)]" />
                  <div className="absolute inset-0 drop-shadow-[0_-1.5px_2px_rgba(60,35,15,0.2)]">
                    <div className="xmas-stock xmas-stock--bottom absolute inset-0 [clip-path:polygon(0_100%,50%_47%,100%_100%)]" />
                  </div>
                  <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                    <path d="M0 100 L50 47 L100 100" fill="none" stroke="rgb(255 255 255 / 0.75)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>

                {/* Destinatario: caligrafía en tinta y la fecha en oro */}
                <div className="pointer-events-none absolute inset-x-[8%] bottom-[4.5%] z-[21] flex flex-col items-center sm:bottom-[7%]">
                  {recipient && (
                    <motion.p
                      className="xmas-ink py-[0.12em] text-center font-[family-name:var(--font-pinyon)] leading-none"
                      style={{ fontSize: recipient.length > 22 ? 'clamp(1.05rem,4.2vw,1.7rem)' : 'clamp(1.25rem,5.4vw,2.3rem)' }}
                      initial={reduceMotion ? false : { clipPath: 'inset(-20% 100% -20% 0%)' }}
                      animate={{ clipPath: 'inset(-20% 0% -20% 0%)' }}
                      transition={{ duration: 1.6, delay: 0.9, ease: EASE_PEN }}
                    >
                      Para {recipient}
                    </motion.p>
                  )}
                  <motion.p
                    className="xmas-foil mt-[0.35em] font-[family-name:var(--font-cormorant)] text-[clamp(0.6rem,1.6vw,0.74rem)] font-bold uppercase tracking-[0.4em]"
                    initial={reduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1.2, delay: 2.2 }}
                  >
                    Navidad · 2026
                  </motion.p>
                </div>

                {/* Solapa superior con canto dorado; se lleva consigo la mitad de arriba del lacre */}
                <motion.div
                  className="absolute inset-x-0 top-0 h-[57%] origin-top [transform-style:preserve-3d]"
                  style={{ zIndex: rising ? 5 : 30 }}
                  initial={false}
                  animate={{ rotateX: flapOpen ? 178 : 0 }}
                  transition={{ duration: 1.15, ease: EASE_IN_OUT }}
                >
                  <motion.div
                    className="absolute inset-0 drop-shadow-[0_3px_3px_rgba(60,35,15,0.26)] [backface-visibility:hidden]"
                    initial={false}
                    animate={{ filter: flapOpen ? 'brightness(0.86)' : 'brightness(1)' }}
                    transition={{ duration: 0.6, ease: 'easeIn' }}
                  >
                    <div className="xmas-stock xmas-stock--flap absolute inset-0 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                      <defs>
                        <linearGradient id="xmas-flap-gilt" x1="0" x2="1">
                          <stop offset="0" stopColor="#9c7a35" />
                          <stop offset="0.35" stopColor="#e9cf8a" />
                          <stop offset="0.5" stopColor="#b8924a" />
                          <stop offset="0.7" stopColor="#f0dca0" />
                          <stop offset="1" stopColor="#9c7a35" />
                        </linearGradient>
                      </defs>
                      <path d="M0.6 0.8 L50 99 L99.4 0.8" fill="none" stroke="url(#xmas-flap-gilt)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
                      <path d="M4 0.8 L50 92.5 L96 0.8" fill="none" stroke="#b8924a" strokeOpacity="0.55" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
                    </svg>
                    {cracked && (
                      <motion.img
                        src="/xmas/seal.png"
                        alt=""
                        aria-hidden
                        draggable={false}
                        className="xmas-seal absolute left-[36.5%] top-[66.37%] h-[67.26%] w-[27%] select-none object-contain"
                        style={{ clipPath: SEAL_TOP }}
                        initial={{ y: '0%', rotate: 0 }}
                        animate={{ y: '-1.4%', rotate: -0.8 }}
                        transition={{ duration: 0.5, ease: EASE_OUT }}
                      />
                    )}
                  </motion.div>
                  <motion.div
                    className="absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)]"
                    initial={false}
                    animate={{ filter: flapOpen ? 'brightness(1)' : 'brightness(0.6)' }}
                    transition={{ duration: 0.6, delay: flapOpen ? 0.5 : 0, ease: 'easeOut' }}
                  >
                    {/* El reverso ya está girado 180°: su triángulo se dibuja con la punta arriba */}
                    <div className="xmas-lining absolute inset-0 [clip-path:polygon(0_100%,100%_100%,50%_0)]" />
                  </motion.div>
                </motion.div>

                {/* Lacre de Avelujo */}
                <div className="absolute left-1/2 top-[57%] z-40 aspect-square w-[27%] -translate-x-1/2 -translate-y-1/2">
                  {/* Halo cálido que invita a tocar */}
                  {!cracked && <span aria-hidden className="xmas-seal-halo absolute -inset-[18%] rounded-full" />}

                  {!cracked && (
                    <motion.button
                      type="button"
                      onClick={open}
                      disabled={step !== 'sealed'}
                      aria-label="Romper el sello y abrir la carta"
                      className="group absolute inset-0 cursor-pointer rounded-full outline-none focus-visible:ring-1 focus-visible:ring-[var(--xmas-gold)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--xmas-envelope)] disabled:cursor-default"
                      initial={false}
                      animate={{ scale: pressed ? 0.955 : 1 }}
                      transition={{ duration: pressed ? 0.18 : 0.3, ease: EASE_OUT }}
                    >
                      <span className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-[2px] group-hover:scale-[1.03]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/xmas/seal.png" alt="" draggable={false} className="xmas-seal absolute inset-0 h-full w-full select-none object-contain" />
                        <span aria-hidden className="xmas-seal-glint absolute inset-0" />
                      </span>
                    </motion.button>
                  )}

                  {cracked && (
                    <>
                      {/* La mitad de abajo queda pegada al sobre */}
                      <motion.img
                        src="/xmas/seal.png"
                        alt=""
                        aria-hidden
                        draggable={false}
                        className="xmas-seal absolute inset-0 h-full w-full select-none object-contain"
                        style={{ clipPath: SEAL_BOTTOM }}
                        initial={{ y: '0%', rotate: 0 }}
                        animate={{ y: '1.6%', rotate: 0.9 }}
                        transition={{ duration: 0.5, ease: EASE_OUT }}
                      />
                      {/* La grieta: un hilo de luz dorada que recorre la cera y se apaga */}
                      <motion.svg
                        aria-hidden
                        viewBox="0 0 100 100"
                        className="xmas-crack absolute inset-0 h-full w-full overflow-visible"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: flapOpen ? 0 : 1 }}
                        transition={{ duration: 0.4 }}
                      >
                        <motion.path
                          d={CRACK_PATH}
                          fill="none"
                          stroke="#fff3cf"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.38, ease: [0.3, 0, 0.2, 1] }}
                        />
                      </motion.svg>
                      {/* Unas motas de cera saltan y caen */}
                      {FLECKS.map((f, k) => (
                        <motion.span
                          key={k}
                          aria-hidden
                          className="xmas-fleck absolute rounded-[40%]"
                          style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.s}%`, height: `${f.s * 0.8}%` }}
                          initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                          animate={{
                            x: [0, f.dx * 0.4, f.dx],
                            y: [0, -f.up, f.drop],
                            opacity: [0, 1, 0],
                            rotate: [0, f.r * 0.5, f.r],
                          }}
                          transition={{ duration: 0.95, delay: 0.12 + k * 0.03, times: [0, 0.25, 1], ease: 'easeOut' }}
                        />
                      ))}
                    </>
                  )}
                </div>
              </motion.div>
              </motion.div>

              <motion.div
                className="mt-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: step === 'sealed' ? 1 : 0 }}
                transition={{ duration: step === 'sealed' ? 1 : 0.3, delay: step === 'sealed' ? 2.6 : 0 }}
              >
                <TextControl onClick={open} disabled={step !== 'sealed'}>
                  Toca el sello para abrir
                </TextControl>
              </motion.div>
            </motion.section>
          ) : (
            <ImmersiveLetter
              key="letter"
              salutation={salutation}
              recipient={recipient}
              animated={!reduceMotion}
              leaving={closing}
              onClose={closeAgain}
              guestId={guestId}
              initialReply={initialReply}
              replyMode={replyMode}
            />
          )}
        </AnimatePresence>

      {music.started && <MusicToggle muted={music.muted} onToggle={music.toggle} tone={reading ? 'dark' : 'light'} />}
    </main>
    </MotionConfig>
  )
}

/** Control de texto en versalitas, flanqueado por filetes dorados que se abren al pasar. */
function TextControl({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="xmas-quiet group flex items-center gap-4 whitespace-nowrap px-4 py-5 font-[family-name:var(--font-cormorant)] text-[1.15rem] italic tracking-[0.04em] text-[var(--xmas-ivory)] outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--xmas-gold)] min-[420px]:px-6 min-[420px]:text-[1.3rem]"
    >
      <span
        aria-hidden
        className="hidden h-px w-8 origin-right bg-gradient-to-l from-[var(--xmas-gold)] to-transparent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-150 min-[420px]:block"
      />
      <span>{children}</span>
      <span
        aria-hidden
        className="hidden h-px w-8 origin-left bg-gradient-to-r from-[var(--xmas-gold)] to-transparent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-150 min-[420px]:block"
      />
    </button>
  )
}

/**
 * Apertura filmada: la foto del sobre llena la pantalla; al tocar se reproduce
 * el video (el lacre se rompe y la solapa se abre) y al terminar llega la carta.
 */
function FilmedEnvelope({
  film,
  recipient,
  playing,
  videoRef,
  onOpen,
  onDone,
}: {
  film: EnvelopeFilm
  recipient: string | null
  playing: boolean
  videoRef: React.RefObject<HTMLVideoElement | null>
  onOpen: () => void
  onDone: () => void
}) {
  return (
    <motion.section
      className="fixed inset-0 z-40 overflow-hidden bg-[#120407]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: EASE_IN_OUT } }}
      transition={{ duration: 1, ease: EASE_OUT }}
    >
      {/* El video está montado desde el inicio para que cargue mientras se mira la foto */}
      <video
        ref={videoRef}
        src={film.video}
        poster={film.poster}
        preload="auto"
        muted
        playsInline
        onEnded={onDone}
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />

      <AnimatePresence>
        {!playing && (
          <motion.button
            type="button"
            onClick={onOpen}
            aria-label="Romper el sello y abrir la carta"
            className="absolute inset-0 flex cursor-pointer flex-col items-center justify-end pb-[12dvh] focus-visible:outline-none"
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
          >
            {/* Viñeta suave para que el texto se lea sobre la foto */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(18_4_7/0.55)_100%)]"
            />
            {recipient && (
              <motion.span
                className="relative font-[family-name:var(--font-pinyon)] text-[clamp(2rem,6vw,3.2rem)] leading-none text-[var(--xmas-ivory)] [text-shadow:0_2px_14px_rgb(0_0_0/0.55)]"
                initial={{ clipPath: 'inset(-20% 100% -20% 0%)' }}
                animate={{ clipPath: 'inset(-20% 0% -20% 0%)' }}
                transition={{ duration: 1.5, delay: 0.9, ease: EASE_PEN }}
              >
                Para {recipient}
              </motion.span>
            )}
            <motion.span
              className="xmas-quiet relative mt-5 text-[0.86rem] uppercase tracking-[0.28em] text-[var(--xmas-ivory)] [text-shadow:0_1px_10px_rgb(0_0_0/0.6)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.92 }}
              transition={{ duration: 0.8, delay: 2.2 }}
            >
              Toca para romper el sello
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>

      {playing && (
        <motion.button
          type="button"
          onClick={onDone}
          className="absolute bottom-6 right-6 border-b border-[var(--xmas-gold)]/60 px-1 py-2 text-[0.8rem] uppercase tracking-[0.25em] text-[var(--xmas-ivory)]/85 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)] hover:text-[var(--xmas-ivory)] focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-[var(--xmas-gold)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          Omitir
        </motion.button>
      )}
    </motion.section>
  )
}
