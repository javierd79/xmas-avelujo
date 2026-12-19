import { getSupabase } from '@/lib/supabase/server'
import { isGuestId } from './guests'
import { mutateJson, readJson, usingSupabase } from './store'
import { REPLY_MAX_LENGTH, REPLY_NAME_MAX_LENGTH, type LetterReply } from './types'

const REPLIES_FILE = 'respuestas.json'
const REPLIES_TABLE = 'letter_replies'

const nowIso = () => new Date().toISOString()

/** Texto limpio: sin caracteres de control, sin espacios sobrantes, con tope. */
export function cleanReplyText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, max)
}

function normalizeReply(raw: unknown): LetterReply | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.message !== 'string') return null
  return {
    id: r.id,
    guest_id: isGuestId(r.guest_id) ? r.guest_id : null,
    author_name: cleanReplyText(r.author_name, REPLY_NAME_MAX_LENGTH),
    message: cleanReplyText(r.message, REPLY_MAX_LENGTH),
    created_at: typeof r.created_at === 'string' ? r.created_at : nowIso(),
    updated_at: typeof r.updated_at === 'string' ? r.updated_at : nowIso(),
  }
}

const newestFirst = (a: LetterReply, b: LetterReply) => (a.updated_at < b.updated_at ? 1 : -1)

/** Todas las respuestas, la más reciente primero (para el panel). */
export async function getReplies(): Promise<LetterReply[]> {
  if (usingSupabase()) {
    const { data, error } = await getSupabase().from(REPLIES_TABLE).select('*').order('updated_at', { ascending: false })
    if (error) throw new Error(`[supabase] leer respuestas: ${error.message}`)
    return (data ?? []).map(normalizeReply).filter((r): r is LetterReply => r !== null)
  }
  const list = await readJson<unknown[]>(REPLIES_FILE, [])
  return (Array.isArray(list) ? list : []).map(normalizeReply).filter((r): r is LetterReply => r !== null).sort(newestFirst)
}

/** La respuesta que ya escribió un destinatario, para que la vea y la pueda editar. */
export async function getReplyForGuest(guestId: string): Promise<LetterReply | null> {
  if (!isGuestId(guestId)) return null
  if (usingSupabase()) {
    const { data, error } = await getSupabase().from(REPLIES_TABLE).select('*').eq('guest_id', guestId).maybeSingle()
    if (error) throw new Error(`[supabase] leer respuesta: ${error.message}`)
    return normalizeReply(data)
  }
  return (await getReplies()).find((r) => r.guest_id === guestId) ?? null
}

/**
 * Guarda la respuesta. Con destinatario: una sola por persona (se reemplaza al
 * editar). Sin destinatario: cada envío es una respuesta nueva.
 */
export async function saveReply(input: { guestId: string | null; authorName: string; message: string }): Promise<LetterReply> {
  const row = {
    guest_id: input.guestId,
    author_name: cleanReplyText(input.authorName, REPLY_NAME_MAX_LENGTH),
    message: cleanReplyText(input.message, REPLY_MAX_LENGTH),
  }

  if (usingSupabase()) {
    const query = input.guestId
      ? getSupabase().from(REPLIES_TABLE).upsert(row, { onConflict: 'guest_id' })
      : getSupabase().from(REPLIES_TABLE).insert(row)
    const { data, error } = await query.select('*').single()
    if (error) throw new Error(`[supabase] guardar respuesta: ${error.message}`)
    return normalizeReply(data) as LetterReply
  }

  let saved: LetterReply | null = null
  await mutateJson<LetterReply[]>(REPLIES_FILE, [], (current) => {
    const now = nowIso()
    const existing = input.guestId ? current.find((r) => r.guest_id === input.guestId) : undefined
    if (existing) {
      existing.author_name = row.author_name
      existing.message = row.message
      existing.updated_at = now
      saved = { ...existing }
    } else {
      const reply: LetterReply = { id: crypto.randomUUID(), ...row, created_at: now, updated_at: now }
      current.push(reply)
      saved = reply
    }
  })
  return saved as unknown as LetterReply
}

export async function deleteReply(id: string): Promise<boolean> {
  if (!isGuestId(id)) return false
  if (usingSupabase()) {
    const { data, error } = await getSupabase().from(REPLIES_TABLE).delete().eq('id', id).select('id')
    if (error) throw new Error(`[supabase] borrar respuesta: ${error.message}`)
    return (data?.length ?? 0) > 0
  }
  let removed = false
  await mutateJson<LetterReply[]>(REPLIES_FILE, [], (current) => {
    const index = current.findIndex((r) => r.id === id)
    if (index >= 0) {
      current.splice(index, 1)
      removed = true
    }
  })
  return removed
}
