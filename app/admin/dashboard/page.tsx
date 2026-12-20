'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Check, ChevronDown, Copy, LogOut, MessageCircle, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import { logout } from '@/app/admin/login/actions'
import {
  EMPTY_PHONE_DRAFT,
  PHONE_COUNTRIES,
  VE_LOCAL_DIGITS,
  VE_MOBILE_PREFIXES,
  countryByIso,
  draftFromPhone,
  formatPhone,
  parsePhoneDraft,
  splitPastedVenezuelan,
  type PhoneDraft,
} from '@/lib/phone'
import { Dialog, DialogTitle, SheetContent } from '@/components/ui/dialog'
import { Collapse, SPRING_SOFT, Tappable } from '@/components/motion'
import type { AdminGuestPatch, Gender, Guest, LetterReply, SessionUser } from '@/lib/data/types'

/** Cada cuánto el panel vuelve a leer la lista (aperturas y respuestas nuevas). */
const POLL_INTERVAL_MS = 15000

type SyncState = 'loading' | 'live' | 'error'
type Filter = 'todos' | 'sin_abrir' | 'leidas' | 'respondieron'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'sin_abrir', label: 'Sin abrir' },
  { value: 'leidas', label: 'Leídas' },
  { value: 'respondieron', label: 'Respondieron' },
]

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })

const formatMoment = (iso: string) =>
  new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** Mensaje de WhatsApp con el enlace personal a la carta. */
function whatsappUrl(guest: Guest, link: string): string | null {
  const digits = guest.phone?.replace(/\D/g, '')
  if (!digits) return null
  const firstName = guest.full_name.split(' ')[0]
  const text = `Hola, ${firstName}. Luis José Avendaño te escribió una carta de Navidad. Ábrela aquí: ${link}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

/** Thin wrapper so a failed request surfaces a message instead of a silent no-op. */
async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
  })

  if (response.status === 401) {
    window.location.href = '/admin/login'
    throw new Error('No autenticado.')
  }

  const payload = (await response.json().catch(() => ({}))) as T & { error?: string }

  if (!response.ok) {
    throw new Error(payload?.error ?? 'Error inesperado.')
  }

  return payload
}

export default function AdminDashboard() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [replies, setReplies] = useState<LetterReply[]>([])
  const [loading, setLoading] = useState(true)
  const [sync, setSync] = useState<SyncState>('loading')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')
  const [formData, setFormData] = useState({ full_name: '', email: '', gender: '' })
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [user, setUser] = useState<SessionUser | null>(null)
  const [expandedGuestId, setExpandedGuestId] = useState<string | null>(null)
  const [addSheetOpen, setAddSheetOpen] = useState(false)
  const [phoneEditorId, setPhoneEditorId] = useState<string | null>(null)
  const [phoneDraft, setPhoneDraft] = useState<PhoneDraft>(EMPTY_PHONE_DRAFT)
  const [nameEditorId, setNameEditorId] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [emailDraft, setEmailDraft] = useState('')

  const loadGuests = useCallback(async () => {
    try {
      const data = await apiRequest<{ guests: Guest[]; replies: LetterReply[] }>('/api/admin/guests')
      setGuests(data.guests)
      setReplies(data.replies ?? [])
      setSync('live')
    } catch (error) {
      console.error('Error loading guests:', error)
      setSync('error')
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        const { user: sessionUser } = await apiRequest<{ user: SessionUser }>('/api/admin/session')
        if (cancelled) return
        setUser(sessionUser)
        await loadGuests()
        if (!cancelled) setLoading(false)
      } catch (error) {
        console.error('Error reading session:', error)
        if (!cancelled) setLoading(false)
      }
    }

    init()
    return () => {
      cancelled = true
    }
  }, [loadGuests])

  useEffect(() => {
    if (loading) return
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadGuests()
    }, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [loading, loadGuests])

  const replyByGuest = useMemo(() => {
    const map = new Map<string, LetterReply>()
    for (const reply of replies) if (reply.guest_id) map.set(reply.guest_id, reply)
    return map
  }, [replies])
  const generalReplies = useMemo(() => replies.filter((reply) => reply.guest_id === null), [replies])

  const metrics = useMemo(() => {
    const opened = guests.filter((g) => g.opened_at !== null).length
    return {
      total: guests.length,
      opened,
      unopened: guests.length - opened,
      replied: guests.filter((g) => replyByGuest.has(g.id)).length + generalReplies.length,
    }
  }, [guests, replyByGuest, generalReplies])

  const patchGuest = async (guest: Guest, patch: AdminGuestPatch) => {
    setGuests((prev) => prev.map((item) => (item.id === guest.id ? { ...item, ...patch } : item)))
    try {
      await apiRequest(`/api/admin/guests/${guest.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    } catch (error) {
      console.error('Error updating guest:', error)
      loadGuests()
    }
  }

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.full_name.trim() === '') {
      setMessage({ type: 'error', text: 'El nombre es obligatorio.' })
      return
    }
    try {
      await apiRequest<{ guest: Guest }>('/api/admin/guests', {
        method: 'POST',
        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          gender: formData.gender || null,
        }),
      })
      setMessage(null)
      setFormData({ full_name: '', email: '', gender: '' })
      setAddSheetOpen(false)
      loadGuests()
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Error al agregar el destinatario.' })
    }
  }

  const linkFor = (id: string) => `${window.location.origin}/?guest=${id}`

  const copyToClipboard = (id: string) => {
    navigator.clipboard.writeText(linkFor(id))
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const updateGender = async (guest: Guest, gender: Gender) => {
    await patchGuest(guest, { gender: guest.gender === gender ? null : gender })
  }

  const openNameEditor = (guest: Guest) => {
    setNameDraft(guest.full_name)
    setEmailDraft(guest.email)
    setNameEditorId(guest.id)
  }

  const closeNameEditor = () => {
    setNameEditorId(null)
    setNameDraft('')
    setEmailDraft('')
  }

  const saveName = async (guest: Guest) => {
    const fullName = nameDraft.trim()
    const email = emailDraft.trim().toLowerCase()
    if (fullName === '') {
      setMessage({ type: 'error', text: 'El nombre no puede quedar vacío.' })
      return
    }
    const patch: AdminGuestPatch = { full_name: fullName }
    if (email !== guest.email) patch.email = email
    closeNameEditor()
    await patchGuest(guest, patch)
  }

  const removeGuest = async (guest: Guest) => {
    if (!window.confirm(`¿Eliminar a ${guest.full_name}? Su enlace dejará de funcionar y se borrará su respuesta.`)) return
    try {
      await apiRequest(`/api/admin/guests/${guest.id}`, { method: 'DELETE' })
      loadGuests()
    } catch (error) {
      console.error('Error deleting guest:', error)
    }
  }

  const removeReply = async (reply: LetterReply) => {
    if (!window.confirm(`¿Borrar el mensaje de ${reply.author_name}?`)) return
    setReplies((prev) => prev.filter((item) => item.id !== reply.id))
    try {
      await apiRequest(`/api/admin/replies/${reply.id}`, { method: 'DELETE' })
    } catch (error) {
      console.error('Error deleting reply:', error)
      loadGuests()
    }
  }

  const openPhoneEditor = (guest: Guest) => {
    setPhoneDraft(draftFromPhone(guest.phone))
    setPhoneEditorId(guest.id)
  }

  const closePhoneEditor = () => {
    setPhoneEditorId(null)
    setPhoneDraft(EMPTY_PHONE_DRAFT)
  }

  const savePhone = async (guest: Guest) => {
    const parsed = parsePhoneDraft(phoneDraft)
    if (!parsed.ok) return
    closePhoneEditor()
    await patchGuest(guest, { phone: parsed.e164 })
  }

  const removePhone = async (guest: Guest) => {
    if (phoneEditorId === guest.id) closePhoneEditor()
    await patchGuest(guest, { phone: null })
  }

  const statusFor = (guest: Guest) =>
    guest.opened_at
      ? { label: 'Leída', className: 'border-brass/30 bg-brass/10 text-brass' }
      : { label: 'Sin abrir', className: 'border-ink/10 bg-ink/5 text-ink-soft' }

  const filteredGuests = guests.filter((guest) => {
    if (filter === 'sin_abrir' && guest.opened_at) return false
    if (filter === 'leidas' && !guest.opened_at) return false
    if (filter === 'respondieron' && !replyByGuest.has(guest.id)) return false
    const query = search.trim().toLowerCase()
    if (!query) return true
    return guest.full_name.toLowerCase().includes(query) || guest.email.toLowerCase().includes(query)
  })

  const inputClasses =
    'mt-2 w-full border-b border-ink/20 bg-transparent pb-2 font-serif text-lg font-light text-ink placeholder:text-ink/25 focus:border-brass focus:outline-none'
  const phoneFieldClasses =
    'min-w-0 flex-1 border-b border-ink/20 bg-transparent pb-2 font-serif text-base font-light text-ink placeholder:text-ink/25 focus:border-brass focus:outline-none'
  const phoneSelectClasses =
    'border-b border-ink/20 bg-transparent pb-2 font-serif text-base font-light text-ink focus:border-brass focus:outline-none'
  const labelClasses = 'font-serif text-[0.6rem] uppercase tracking-[0.25em] text-ink-faint'
  const cardClasses = 'rounded-2xl border border-ink/10 bg-ivory-deep/40 p-4'
  const counterClasses = 'rounded-xl border border-ink/10 bg-ivory-deep/40 px-3 py-2.5 text-center'
  const fabClasses =
    'fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-brass bg-brass px-6 py-3 font-serif text-xs uppercase tracking-[0.25em] text-ivory shadow-lg shadow-ink/15 transition-colors hover:bg-brass/90'
  const replyQuoteClasses =
    'mt-2 whitespace-pre-line border-l-2 border-brass/50 pl-3 font-serif text-[0.95rem] italic leading-relaxed text-ink'

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-ivory text-ink">
      <header className="sticky top-0 z-10 border-b border-ink/10 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 py-4 md:max-w-2xl">
          <div className="min-w-0">
            <h1 className="font-serif text-2xl font-light tracking-[-0.01em]">Panel</h1>
            <p className="mt-1 truncate font-serif text-[0.6rem] uppercase tracking-[0.3em] text-ink-faint">
              Avelujo · Navidad 2026
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              aria-label="Estado de sincronización"
              title={
                sync === 'live'
                  ? 'Sincronizado'
                  : sync === 'error'
                    ? 'Error al leer los datos'
                    : 'Cargando'
              }
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                sync === 'live'
                  ? 'bg-brass'
                  : sync === 'error'
                    ? 'bg-red-700/70'
                    : 'bg-ink-faint animate-pulse'
              }`}
            />
            {user?.role && (
              <span className="shrink-0 border border-brass/30 bg-brass/10 px-2.5 py-1 font-serif text-[0.6rem] uppercase tracking-[0.25em] text-brass">
                {user.role}
              </span>
            )}
            <button
              type="button"
              onClick={loadGuests}
              aria-label="Refrescar lista"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/30 text-ink transition-colors hover:bg-ink hover:text-ivory"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <form action={logout}>
              <button
                type="submit"
                aria-label="Cerrar sesión"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/30 text-ink transition-colors hover:bg-ink hover:text-ivory"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-6 md:max-w-2xl">
        {loading ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-12 w-px animate-pulse bg-ink/20" />
              <p className="font-serif text-sm italic text-ink-soft">Cargando panel…</p>
            </div>
          </div>
        ) : (
          <motion.div
            className="pb-24"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <section aria-label="Resumen de la carta" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { value: metrics.total, label: 'Destinatarios', tone: '' },
                { value: metrics.opened, label: 'Abrieron', tone: 'text-brass', box: 'border-brass/30 bg-brass/10' },
                { value: metrics.unopened, label: 'Sin abrir', tone: '' },
                { value: metrics.replied, label: 'Respuestas', tone: 'text-[#8e1b2b]', box: 'border-[#8e1b2b]/20 bg-[#8e1b2b]/5' },
              ].map((item) => (
                <div key={item.label} className={`${counterClasses} ${item.box ?? ''}`}>
                  <p className={`font-serif text-2xl font-light tabular-nums ${item.tone}`}>{item.value}</p>
                  <p className="mt-0.5 font-serif text-[0.55rem] uppercase tracking-[0.2em] text-ink-faint">{item.label}</p>
                </div>
              ))}
            </section>

            <label className="mt-6 block">
              <span className="sr-only">Buscar destinatario</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nombre o correo…"
                  className="w-full border-b border-ink/20 bg-transparent py-2 pl-7 pr-8 font-serif text-base font-light placeholder:text-ink/25 focus:border-brass focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink/40 transition-colors hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </label>

            <div role="group" aria-label="Filtrar destinatarios" className="mt-4 flex flex-wrap gap-2">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                  className={`rounded-full border px-3.5 py-1.5 font-serif text-[0.6rem] uppercase tracking-[0.18em] transition-colors ${
                    filter === item.value
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-ink/20 text-ink-faint hover:border-ink/50 hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {guests.length === 0 ? (
              <p className="py-12 text-center font-serif text-sm italic text-ink-soft">Aún no hay destinatarios.</p>
            ) : filteredGuests.length === 0 ? (
              <p className="py-12 text-center font-serif text-sm italic text-ink-soft">Nadie coincide con este filtro.</p>
            ) : (
              <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-start">
                {filteredGuests.map((guest) => {
                  const status = statusFor(guest)
                  const reply = replyByGuest.get(guest.id)
                  const expanded = expandedGuestId === guest.id
                  const whatsapp = whatsappUrl(guest, linkFor(guest.id))
                  return (
                    <motion.li key={guest.id} layout transition={SPRING_SOFT} className={cardClasses}>
                      <Tappable
                        type="button"
                        onClick={() => setExpandedGuestId(expanded ? null : guest.id)}
                        aria-expanded={expanded}
                        whileTap={{ scale: 0.985 }}
                        className="flex w-full items-start justify-between gap-3 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-lg font-light">{guest.full_name}</span>
                          <span className="mt-0.5 block font-serif text-xs text-ink-soft">
                            {guest.opened_at
                              ? `Abierta ${formatMoment(guest.last_opened_at ?? guest.opened_at)}${guest.open_count > 1 ? ` · ${guest.open_count} veces` : ''}`
                              : 'Todavía no la abre'}
                          </span>
                          {reply && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#8e1b2b]/25 px-2.5 py-0.5 font-serif text-[0.55rem] uppercase tracking-[0.2em] text-[#8e1b2b]">
                              <MessageCircle className="h-3 w-3" />
                              Respondió
                            </span>
                          )}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                          <span className={`rounded-full border px-3 py-1 font-serif text-[0.6rem] uppercase tracking-[0.2em] ${status.className}`}>
                            {status.label}
                          </span>
                          <motion.span
                            animate={{ rotate: expanded ? 180 : 0 }}
                            transition={SPRING_SOFT}
                            className="inline-flex shrink-0 text-ink-faint"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </motion.span>
                        </span>
                      </Tappable>

                      <Collapse open={expanded}>
                        <div className="mt-4 space-y-4 border-t border-ink/10 pt-4">
                          {reply && (
                            <div>
                              <p className={labelClasses}>Su respuesta · {formatMoment(reply.updated_at)}</p>
                              <p className={replyQuoteClasses}>{reply.message}</p>
                              <button
                                type="button"
                                onClick={() => removeReply(reply)}
                                className="mt-2 font-serif text-[0.6rem] uppercase tracking-[0.2em] text-red-700/70 underline underline-offset-4 transition-colors hover:text-red-700"
                              >
                                Borrar respuesta
                              </button>
                            </div>
                          )}

                          <div>
                            {nameEditorId === guest.id ? (
                              <div className="space-y-2">
                                <div className="flex items-end gap-2">
                                  <input
                                    type="text"
                                    value={nameDraft}
                                    autoFocus
                                    onChange={(e) => setNameDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') saveName(guest)
                                      if (e.key === 'Escape') closeNameEditor()
                                    }}
                                    aria-label="Nombre completo"
                                    className={phoneFieldClasses}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => saveName(guest)}
                                    className="shrink-0 rounded-full border border-ink bg-ink px-4 py-1.5 font-serif text-[0.6rem] uppercase tracking-[0.2em] text-ivory"
                                  >
                                    Guardar
                                  </button>
                                </div>
                                <input
                                  type="email"
                                  value={emailDraft}
                                  onChange={(e) => setEmailDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveName(guest)
                                    if (e.key === 'Escape') closeNameEditor()
                                  }}
                                  placeholder="correo (opcional)"
                                  aria-label="Correo electrónico"
                                  className={`${phoneFieldClasses} text-sm`}
                                />
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2">
                                <p className="min-w-0 truncate font-serif text-base font-light">{guest.full_name}</p>
                                <button
                                  type="button"
                                  onClick={() => openNameEditor(guest)}
                                  className="shrink-0 font-serif text-[0.6rem] uppercase tracking-[0.2em] text-ink-faint underline underline-offset-4 transition-colors hover:text-ink"
                                >
                                  Editar
                                </button>
                              </div>
                            )}
                            {nameEditorId !== guest.id && (
                              <p className={`mt-0.5 break-all font-serif text-xs ${guest.email === '' ? 'italic text-ink-faint' : 'text-ink-soft'}`}>
                                {guest.email === '' ? 'sin correo' : guest.email}
                              </p>
                            )}
                            <p className="mt-0.5 font-serif text-[0.65rem] italic text-ink-faint">
                              Agregado · {formatDate(guest.created_at)}
                              {guest.opened_at && ` · Primera lectura ${formatMoment(guest.opened_at)}`}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {(['female', 'male'] as const).map((value) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => updateGender(guest, value)}
                                aria-pressed={guest.gender === value}
                                className={`rounded-full border px-3.5 py-1.5 font-serif text-[0.6rem] uppercase tracking-[0.15em] transition-colors ${
                                  guest.gender === value
                                    ? 'border-ink bg-ink text-ivory'
                                    : 'border-ink/20 text-ink-faint hover:border-ink/50 hover:text-ink'
                                }`}
                              >
                                {value === 'female' ? 'Querida' : 'Querido'}
                              </button>
                            ))}
                          </div>

                          <div>
                            <p className={labelClasses}>Teléfono</p>
                                {phoneEditorId === guest.id ? (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    transition={SPRING_SOFT}
                                    className="overflow-hidden"
                                  >
                                    <form
                                      className="mt-2 space-y-3"
                                      onSubmit={(e) => {
                                        e.preventDefault()
                                        savePhone(guest)
                                      }}
                                    >
                                      <label className="block">
                                        <span className="sr-only">País</span>
                                        <select
                                          value={phoneDraft.country}
                                          onChange={(e) =>
                                            setPhoneDraft((prev) => ({ ...prev, country: e.target.value }))
                                          }
                                          className={`${phoneSelectClasses} w-full`}
                                        >
                                          {PHONE_COUNTRIES.map((c) => (
                                            <option key={c.iso} value={c.iso}>
                                              {c.flag} {c.name}
                                              {c.dial ? ` (+${c.dial})` : ''}
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                      {phoneDraft.country === 'VE' ? (
                                        <div className="flex items-end gap-2">
                                          <label className="shrink-0">
                                            <span className="sr-only">Prefijo</span>
                                            <select
                                              value={phoneDraft.prefix}
                                              onChange={(e) =>
                                                setPhoneDraft((prev) => ({ ...prev, prefix: e.target.value }))
                                              }
                                              className={`${phoneSelectClasses} w-[4.75rem]`}
                                            >
                                              {VE_MOBILE_PREFIXES.map((prefix) => (
                                                <option key={prefix} value={prefix}>
                                                  0{prefix}
                                                </option>
                                              ))}
                                            </select>
                                          </label>
                                          <label className="min-w-0 flex-1">
                                            <span className="sr-only">Número (7 dígitos)</span>
                                            <input
                                              type="tel"
                                              inputMode="numeric"
                                              autoComplete="off"
                                              autoFocus
                                              value={phoneDraft.number}
                                              onChange={(e) => {
                                                const pasted = splitPastedVenezuelan(e.target.value)
                                                setPhoneDraft((prev) =>
                                                  pasted
                                                    ? { ...prev, ...pasted }
                                                    : {
                                                        ...prev,
                                                        number: e.target.value.replace(/\D/g, '').slice(0, VE_LOCAL_DIGITS),
                                                      },
                                                )
                                              }}
                                              placeholder="1234567"
                                              className={`${phoneFieldClasses} w-full tracking-wider`}
                                            />
                                          </label>
                                        </div>
                                      ) : (
                                        <label className="flex items-end gap-2">
                                          <span className="sr-only">Número de teléfono</span>
                                          {countryByIso(phoneDraft.country).dial && !phoneDraft.number.trim().startsWith('+') && (
                                            <span className="shrink-0 pb-2 font-serif text-base font-light text-ink-faint">
                                              +{countryByIso(phoneDraft.country).dial}
                                            </span>
                                          )}
                                          <input
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="off"
                                            autoFocus
                                            value={phoneDraft.number}
                                            onChange={(e) =>
                                              setPhoneDraft((prev) => ({
                                                ...prev,
                                                number: e.target.value.replace(/[^\d+\s()-]/g, '').slice(0, 24),
                                              }))
                                            }
                                            placeholder={countryByIso(phoneDraft.country).example}
                                            className={phoneFieldClasses}
                                          />
                                        </label>
                                      )}
                                      {(() => {
                                        const parsed = parsePhoneDraft(phoneDraft)
                                        if (parsed.ok) {
                                          return (
                                            <p className="flex items-center gap-1.5 font-serif text-xs text-brass">
                                              <Check className="h-3.5 w-3.5" />
                                              Se guardará como {formatPhone(parsed.e164)}
                                            </p>
                                          )
                                        }
                                        return (
                                          <p
                                            className={`font-serif text-xs ${
                                              parsed.error ? 'text-red-700/80' : 'italic text-ink-faint'
                                            }`}
                                          >
                                            {parsed.error ??
                                              (phoneDraft.country === 'VE'
                                                ? 'Elige el prefijo y escribe los 7 dígitos restantes.'
                                                : `Escribe el número libremente, p. ej. ${
                                                    countryByIso(phoneDraft.country).example
                                                  }.`)}
                                          </p>
                                        )
                                      })()}
                                      <div className="flex gap-2">
                                        <button
                                          type="submit"
                                          disabled={!parsePhoneDraft(phoneDraft).ok}
                                          className="flex-1 rounded-full border border-ink bg-ink py-2 font-serif text-[0.65rem] uppercase tracking-[0.25em] text-ivory transition-colors hover:bg-ink/90 disabled:pointer-events-none disabled:opacity-40"
                                        >
                                          Guardar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={closePhoneEditor}
                                          className="rounded-full border border-ink/30 px-6 py-2 font-serif text-[0.65rem] uppercase tracking-[0.25em] text-ink transition-colors hover:bg-ink hover:text-ivory"
                                        >
                                          Cancelar
                                        </button>
                                      </div>
                                    </form>
                                  </motion.div>
                                ) : guest.phone ? (
                                  <p className="mt-1 flex items-center justify-between gap-2 font-serif text-sm tabular-nums text-ink">
                                    <span className="min-w-0 truncate">{formatPhone(guest.phone)}</span>
                                    <span className="flex shrink-0 gap-3">
                                      <button
                                        type="button"
                                        onClick={() => openPhoneEditor(guest)}
                                        className="font-serif text-[0.6rem] uppercase tracking-[0.2em] text-ink-faint underline underline-offset-4 transition-colors hover:text-ink"
                                      >
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removePhone(guest)}
                                        className="font-serif text-[0.6rem] uppercase tracking-[0.2em] text-red-700/70 underline underline-offset-4 transition-colors hover:text-red-700"
                                      >
                                        Eliminar
                                      </button>
                                    </span>
                                  </p>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openPhoneEditor(guest)}
                                    className="mt-1 inline-flex items-center gap-1.5 font-serif text-sm italic text-ink-faint underline underline-offset-4 transition-colors hover:text-ink"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    Añadir teléfono
                                  </button>
                                )}
                              </div>


                          <div className="flex gap-2">
                            {whatsapp && (
                              <a
                                href={whatsapp}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-brass bg-brass py-2.5 font-serif text-[0.65rem] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-brass/90"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Enviar por WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => copyToClipboard(guest.id)}
                              className="flex-1 rounded-full border border-ink/20 py-2.5 font-serif text-[0.65rem] uppercase tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-ivory"
                            >
                              {copiedId === guest.id ? (
                                <span className="inline-flex items-center justify-center gap-2">
                                  <Check className="h-3.5 w-3.5" />
                                  Copiado
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center gap-2">
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar enlace
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeGuest(guest)}
                              aria-label={`Eliminar a ${guest.full_name}`}
                              className="inline-flex w-11 shrink-0 items-center justify-center rounded-full border border-red-700/25 text-red-700/70 transition-colors hover:border-red-700/60 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </Collapse>
                    </motion.li>
                  )
                })}
              </ul>
            )}

            {generalReplies.length > 0 && (
              <section aria-label="Mensajes del enlace general" className="mt-10 border-t border-ink/10 pt-6">
                <p className={labelClasses}>Mensajes desde el enlace general</p>
                <p className="mt-1 font-serif text-xs italic text-ink-soft">
                  Llegaron por el enlace sin destinatario; cada persona escribió su nombre.
                </p>
                <ul className="mt-4 space-y-3">
                  {generalReplies.map((reply) => (
                    <li key={reply.id} className={cardClasses}>
                      <p className="font-serif text-base font-light">{reply.author_name}</p>
                      <p className="font-serif text-[0.65rem] italic text-ink-faint">{formatMoment(reply.updated_at)}</p>
                      <p className={replyQuoteClasses}>{reply.message}</p>
                      <button
                        type="button"
                        onClick={() => removeReply(reply)}
                        className="mt-2 font-serif text-[0.6rem] uppercase tracking-[0.2em] text-red-700/70 underline underline-offset-4 transition-colors hover:text-red-700"
                      >
                        Borrar
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </motion.div>
        )}
      </main>

      <AnimatePresence mode="popLayout">
        {!loading && !addSheetOpen && (
          <motion.button
            key="fab-destinatario"
            type="button"
            onClick={() => {
              setMessage(null)
              setAddSheetOpen(true)
            }}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.9 }}
            transition={SPRING_SOFT}
            whileTap={{ scale: 0.94 }}
            className={fabClasses}
          >
            <Plus className="h-4 w-4" />
            Destinatario
          </motion.button>
        )}
      </AnimatePresence>

      <Dialog open={addSheetOpen} onOpenChange={setAddSheetOpen}>
        <SheetContent onCloseRequest={() => setAddSheetOpen(false)} className="bg-ivory text-ink ring-ink/10">
          <DialogTitle className="font-serif text-xl font-light tracking-[-0.01em]">Agregar destinatario</DialogTitle>
          <p className="font-serif text-xs italic text-ink-soft">Cada destinatario recibe un enlace personal a su carta.</p>

          <form onSubmit={handleAddGuest} className="-mx-1 flex flex-col gap-5 overflow-y-auto px-1 pb-1">
            <label className="block">
              <span className={labelClasses}>Nombre como aparecerá en la carta *</span>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
                placeholder="María Gabriela"
                className={inputClasses}
              />
            </label>
            <div className="flex flex-col justify-center">
              <span className={labelClasses}>Saludo</span>
              <div className="mt-2 flex gap-2">
                {(['female', 'male'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={formData.gender === value}
                    onClick={() => setFormData({ ...formData, gender: formData.gender === value ? '' : value })}
                    className={`flex-1 rounded-full border px-4 py-2.5 font-serif text-[0.65rem] uppercase tracking-[0.2em] transition-colors ${
                      formData.gender === value
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-ink/20 text-ink-faint hover:border-ink/50 hover:text-ink'
                    }`}
                  >
                    {value === 'female' ? 'Querida' : 'Querido'}
                  </button>
                ))}
              </div>
              <span className="mt-1 font-serif text-xs italic text-ink-faint">Sin elegir, la carta dice «Querido/a».</span>
            </div>
            <label className="block">
              <span className={labelClasses}>Correo electrónico</span>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="opcional"
                className={inputClasses}
              />
            </label>
            <p className="font-serif text-xs italic text-ink-faint">
              El teléfono para enviarla por WhatsApp se agrega después, en su tarjeta.
            </p>
            {message && (
              <div
                className={`border px-4 py-3 font-serif text-sm ${
                  message.type === 'success'
                    ? 'border-brass/40 bg-brass/10 text-brass'
                    : 'border-red-700/25 bg-red-700/10 text-red-700/80'
                }`}
              >
                {message.text}
              </div>
            )}
            <Tappable
              type="submit"
              className="w-full rounded-full border border-ink bg-ink py-3 font-serif text-sm uppercase tracking-[0.25em] text-ivory"
            >
              Agregar destinatario
            </Tappable>
          </form>
        </SheetContent>
      </Dialog>
    </div>
    </MotionConfig>
  )
}
