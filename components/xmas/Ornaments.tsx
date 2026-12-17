'use client'

import { motion, type Variants } from 'motion/react'

const draw: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  shown: { pathLength: 1, opacity: 1, transition: { duration: 1.6, ease: [0.45, 0.05, 0.2, 1] } },
}
const pop: Variants = {
  hidden: { scale: 0, opacity: 0 },
  shown: { scale: 1, opacity: 1, transition: { duration: 0.7, delay: 0.7, ease: [0.2, 0.9, 0.3, 1.2] } },
}

/** Filete de oro con rombo central (eco del ornamento de la invitación de boda). */
export function FoilOrnament({ className = '', width = 180 }: { className?: string; width?: number }) {
  const mid = width / 2
  return (
    <motion.svg
      aria-hidden
      width={width}
      height="16"
      viewBox={`0 0 ${width} 16`}
      className={`xmas-foil-svg overflow-visible ${className}`}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.1 } } }}
    >
      <defs>
        <linearGradient id="xmas-gold" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#8a6a2c" stopOpacity="0" />
          <stop offset="0.25" stopColor="#c9a55a" />
          <stop offset="0.5" stopColor="#f3dfa2" />
          <stop offset="0.75" stopColor="#b28a43" />
          <stop offset="1" stopColor="#8a6a2c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={`M${mid - 14} 8 H0`} stroke="url(#xmas-gold)" strokeWidth="1" fill="none" variants={draw} />
      <motion.path d={`M${mid + 14} 8 H${width}`} stroke="url(#xmas-gold)" strokeWidth="1" fill="none" variants={draw} />
      <motion.g variants={pop} style={{ transformOrigin: `${mid}px 8px` }}>
        <rect x={mid - 4.5} y="3.5" width="9" height="9" transform={`rotate(45 ${mid} 8)`} fill="none" stroke="#c9a55a" strokeWidth="1" />
        <rect x={mid - 1.6} y="6.4" width="3.2" height="3.2" transform={`rotate(45 ${mid} 8)`} fill="#b08d48" />
      </motion.g>
    </motion.svg>
  )
}

/**
 * Rama de olivo en relieve seco (la misma rama del lacre de Avelujo):
 * mismo color del papel, solo luz y sombra la dibujan.
 */
export function EmbossedSprig({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  // Hojas a lo largo de una curva suave, alternadas a cada lado del tallo.
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 1) / 10
    const x = 10 + t * 200
    const y = 46 - Math.sin(t * Math.PI) * 22 - t * 8
    const side = i % 2 === 0 ? -1 : 1
    const angle = -18 - t * 10 + side * 38
    const len = 22 - Math.abs(t - 0.45) * 14
    return { x, y, side, angle, len }
  })
  return (
    <svg
      aria-hidden
      viewBox="0 0 240 70"
      className={`xmas-raised ${className}`}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M6 50 C 60 40, 120 16, 222 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      {leaves.map((l, i) => (
        <ellipse
          key={i}
          cx={l.x + Math.cos((l.angle * Math.PI) / 180) * l.len * 0.5}
          cy={l.y + Math.sin((l.angle * Math.PI) / 180) * l.len * 0.5}
          rx={l.len * 0.5}
          ry={l.len * 0.17}
          transform={`rotate(${l.angle} ${l.x + Math.cos((l.angle * Math.PI) / 180) * l.len * 0.5} ${l.y + Math.sin((l.angle * Math.PI) / 180) * l.len * 0.5})`}
          fill="currentColor"
        />
      ))}
      <circle cx="226" cy="13" r="4.2" fill="currentColor" />
      <circle cx="214" cy="22" r="3.4" fill="currentColor" />
    </svg>
  )
}
