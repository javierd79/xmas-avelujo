import { existsSync } from 'node:fs'
import path from 'node:path'
import type { EnvelopeFilm } from '@/components/xmas/ChristmasCard'

/** Apertura filmada si existen public/xmas/sobre.mp4 y sobre.jpg (ver docs/video-sobre.md). */
export function getEnvelopeFilm(): EnvelopeFilm | null {
  const dir = path.join(process.cwd(), 'public', 'xmas')
  return existsSync(path.join(dir, 'sobre.mp4')) && existsSync(path.join(dir, 'sobre.jpg'))
    ? { video: '/xmas/sobre.mp4', poster: '/xmas/sobre.jpg' }
    : null
}
