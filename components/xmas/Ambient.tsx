'use client'

import { useEffect, useRef } from 'react'

/**
 * Partículas de ambiente en un canvas: nieve muy suave sobre la mesa o polvo
 * dorado flotando dentro de la carta. Quien lo monta decide si hay movimiento
 * (no se monta con "reducir movimiento").
 */
export default function Ambient({ kind, className = '' }: { kind: 'snow' | 'gold'; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    type Mote = { x: number; y: number; r: number; vy: number; vx: number; phase: number; a: number }
    let w = 0
    let h = 0
    let motes: Mote[] = []
    let raf = 0
    let last = performance.now()

    const spawn = (anywhere: boolean): Mote => {
      const gold = kind === 'gold'
      const depth = Math.random()
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: gold ? 0.6 + depth * 1.8 : 0.8 + depth * 2.4,
        vy: gold ? -(4 + depth * 9) : 12 + depth * 26,
        vx: (Math.random() - 0.5) * (gold ? 6 : 10),
        phase: Math.random() * Math.PI * 2,
        a: gold ? 0.25 + depth * 0.55 : 0.18 + depth * 0.45,
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(90, (w * h) / (kind === 'gold' ? 26000 : 16000)))
      motes = Array.from({ length: count }, () => spawn(true))
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      for (const m of motes) {
        m.phase += dt * 0.6
        m.x += (m.vx + Math.sin(m.phase) * 6) * dt
        m.y += m.vy * dt
        if (kind === 'gold' && m.y < -10) Object.assign(m, spawn(false), { y: h + 10 })
        if (kind === 'snow' && m.y > h + 10) Object.assign(m, spawn(false))
        if (m.x < -10) m.x = w + 10
        if (m.x > w + 10) m.x = -10

        const twinkle = kind === 'gold' ? 0.65 + 0.35 * Math.sin(m.phase * 3) : 1
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3)
        const color = kind === 'gold' ? '214, 178, 102' : '255, 250, 244'
        g.addColorStop(0, `rgba(${color}, ${m.a * twinkle})`)
        g.addColorStop(0.35, `rgba(${color}, ${m.a * twinkle * 0.45})`)
        g.addColorStop(1, `rgba(${color}, 0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }

    const onVisibility = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }

    resize()
    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [kind])

  return <canvas ref={ref} aria-hidden className={`pointer-events-none h-full w-full ${className}`} />
}
