/**
 * Teléfonos: se guardan en formato internacional E.164 (`+584261234567`),
 * que es lo que WhatsApp necesita para abrir el chat.
 */

export interface PhoneCountry {
  /** Código ISO, sirve de clave en el selector. */
  iso: string
  name: string
  flag: string
  /** Código de país sin `+`. */
  dial: string
  /** Número de ejemplo tal como la gente lo escribe localmente. */
  example: string
}

/** Venezuela primero; el resto, los destinos más habituales de la familia. */
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: 'VE', name: 'Venezuela', flag: '🇻🇪', dial: '58', example: '0426 123 4567' },
  { iso: 'US', name: 'EE. UU. / Canadá', flag: '🇺🇸', dial: '1', example: '305 123 4567' },
  { iso: 'CO', name: 'Colombia', flag: '🇨🇴', dial: '57', example: '300 123 4567' },
  { iso: 'ES', name: 'España', flag: '🇪🇸', dial: '34', example: '612 34 56 78' },
  { iso: 'MX', name: 'México', flag: '🇲🇽', dial: '52', example: '55 1234 5678' },
  { iso: 'AR', name: 'Argentina', flag: '🇦🇷', dial: '54', example: '9 11 1234 5678' },
  { iso: 'CL', name: 'Chile', flag: '🇨🇱', dial: '56', example: '9 1234 5678' },
  { iso: 'PE', name: 'Perú', flag: '🇵🇪', dial: '51', example: '912 345 678' },
  { iso: 'EC', name: 'Ecuador', flag: '🇪🇨', dial: '593', example: '099 123 4567' },
  { iso: 'PA', name: 'Panamá', flag: '🇵🇦', dial: '507', example: '6123 4567' },
  { iso: 'DO', name: 'Rep. Dominicana', flag: '🇩🇴', dial: '1', example: '809 123 4567' },
  { iso: 'CR', name: 'Costa Rica', flag: '🇨🇷', dial: '506', example: '8312 3456' },
  { iso: 'BR', name: 'Brasil', flag: '🇧🇷', dial: '55', example: '11 91234 5678' },
  { iso: 'UY', name: 'Uruguay', flag: '🇺🇾', dial: '598', example: '094 123 456' },
  { iso: 'PT', name: 'Portugal', flag: '🇵🇹', dial: '351', example: '912 345 678' },
  { iso: 'IT', name: 'Italia', flag: '🇮🇹', dial: '39', example: '312 345 6789' },
  { iso: 'FR', name: 'Francia', flag: '🇫🇷', dial: '33', example: '06 12 34 56 78' },
  { iso: 'DE', name: 'Alemania', flag: '🇩🇪', dial: '49', example: '0151 2345 6789' },
  { iso: 'GB', name: 'Reino Unido', flag: '🇬🇧', dial: '44', example: '07123 456789' },
  { iso: 'OTHER', name: 'Otro país', flag: '🌍', dial: '', example: '+33 6 12 34 56 78' },
]

export const DEFAULT_PHONE_COUNTRY = 'VE'

/** Prefijos móviles venezolanos (sin el 0 inicial), en el orden del selector. */
export const VE_MOBILE_PREFIXES = ['412', '422', '414', '424', '416', '426']

/** Lo que se está escribiendo en el editor. En Venezuela el prefijo va aparte. */
export interface PhoneDraft {
  country: string
  /** Solo Venezuela: prefijo sin el 0 (`426`). */
  prefix: string
  /** Venezuela: los 7 dígitos tras el prefijo. Otros países: el número libre. */
  number: string
}

export const EMPTY_PHONE_DRAFT: PhoneDraft = { country: DEFAULT_PHONE_COUNTRY, prefix: '412', number: '' }

export const VE_LOCAL_DIGITS = 7

/** Valida el borrador del editor y devuelve el número E.164 a guardar. */
export function parsePhoneDraft(draft: PhoneDraft): PhoneParseResult {
  if (draft.country !== 'VE') return parsePhone(draft.number, draft.country)
  const digits = draft.number.replace(/\D/g, '')
  if (!digits) return { ok: false, error: null }
  if (digits.length !== VE_LOCAL_DIGITS) {
    return { ok: false, error: `Faltan dígitos: son 7 después del 0${draft.prefix}. Llevas ${digits.length}.` }
  }
  return { ok: true, e164: `+58${draft.prefix}${digits}` }
}

/** Reabre el editor con un número ya guardado. */
export function draftFromPhone(e164: string | null): PhoneDraft {
  if (!e164) return EMPTY_PHONE_DRAFT
  const { iso, local } = splitPhone(e164)
  if (iso !== 'VE') return { ...EMPTY_PHONE_DRAFT, country: iso, number: local }
  const national = local.replace(/^0/, '')
  const prefix = national.slice(0, 3)
  return VE_MOBILE_PREFIXES.includes(prefix)
    ? { country: 'VE', prefix, number: national.slice(3) }
    : { ...EMPTY_PHONE_DRAFT, number: national.slice(-VE_LOCAL_DIGITS) }
}

/**
 * Si en el campo de Venezuela se pega el número completo (`0426 123 4567`, `+58 426…`),
 * lo separa en prefijo + 7 dígitos. Si no, devuelve null.
 */
export function splitPastedVenezuelan(raw: string): { prefix: string; number: string } | null {
  let digits = raw.replace(/\D/g, '')
  if (digits.length <= VE_LOCAL_DIGITS) return null
  if (digits.startsWith('58') && digits.length === 12) digits = digits.slice(2)
  digits = digits.replace(/^0/, '')
  const prefix = digits.slice(0, 3)
  if (digits.length !== 10 || !VE_MOBILE_PREFIXES.includes(prefix)) return null
  return { prefix, number: digits.slice(3) }
}

export const countryByIso = (iso: string): PhoneCountry =>
  PHONE_COUNTRIES.find((c) => c.iso === iso) ?? PHONE_COUNTRIES[0]

export type PhoneParseResult = { ok: true; e164: string } | { ok: false; error: string | null }

/**
 * Convierte lo que se escribió en un número E.164.
 * - Si empieza con `+` o `00`, se toma como número internacional completo (ignora el país elegido).
 * - Si no, se le antepone el código del país elegido y se quita el 0 inicial local.
 * `error: null` significa "todavía vacío", para no regañar antes de tiempo.
 */
export function parsePhone(raw: string, iso: string): PhoneParseResult {
  const trimmed = raw.trim()
  const digits = trimmed.replace(/\D/g, '')
  if (!digits) return { ok: false, error: null }

  const isInternational = trimmed.startsWith('+') || trimmed.startsWith('00')
  const country = countryByIso(iso)

  if (isInternational || country.iso === 'OTHER') {
    const full = trimmed.startsWith('00') ? digits.slice(2) : digits
    if (!isInternational) {
      return { ok: false, error: 'Escribe el número completo empezando con + y el código de país.' }
    }
    if (full.startsWith('58')) return parseVenezuelan(full.slice(2))
    if (full.length < 8 || full.length > 15) {
      return { ok: false, error: 'El número internacional debe tener entre 8 y 15 dígitos.' }
    }
    return { ok: true, e164: `+${full}` }
  }

  if (country.iso === 'VE') return parseVenezuelan(digits)

  // Algunos lo escriben con el código de país delante sin el +.
  let national = digits
  if (national.startsWith(country.dial) && national.length > country.dial.length + 7) {
    national = national.slice(country.dial.length)
  }
  // El 0 inicial es local (marcación nacional), no va en el formato internacional.
  // Italia es la excepción: allí el 0 de los fijos se conserva.
  if (country.iso !== 'IT') national = national.replace(/^0+/, '')

  const total = country.dial.length + national.length
  if (national.length < 6 || total > 15) {
    return { ok: false, error: `Revisa el número. Ejemplo para ${country.name}: ${country.example}` }
  }
  return { ok: true, e164: `+${country.dial}${national}` }
}

function parseVenezuelan(digits: string): PhoneParseResult {
  let national = digits
  if (national.startsWith('58') && national.length === 12) national = national.slice(2)
  national = national.replace(/^0/, '')

  if (national.length !== 10) {
    return { ok: false, error: 'En Venezuela son 11 dígitos con el 0. Ejemplo: 0426 123 4567' }
  }
  const prefix = national.slice(0, 3)
  if (!VE_MOBILE_PREFIXES.includes(prefix) && !prefix.startsWith('2')) {
    return {
      ok: false,
      error: `El prefijo 0${prefix} no existe. Usa 0412, 0422, 0414, 0424, 0416 o 0426.`,
    }
  }
  return { ok: true, e164: `+58${national}` }
}

/** Separa un E.164 en país conocido + número local, para reabrir el editor. */
export function splitPhone(e164: string): { iso: string; local: string } {
  const digits = e164.replace(/\D/g, '')
  if (!e164.startsWith('+') || !digits) return { iso: DEFAULT_PHONE_COUNTRY, local: e164 }

  // Código más largo primero (+593 antes que +5...), y el primer país que lo use.
  const match = [...PHONE_COUNTRIES]
    .filter((c) => c.dial)
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => digits.startsWith(c.dial))
  if (!match) return { iso: 'OTHER', local: e164 }

  const national = digits.slice(match.dial.length)
  if (match.iso === 'VE') return { iso: 'VE', local: `0${national}` }
  return { iso: match.dial === '1' ? 'US' : match.iso, local: national }
}

/** Formato legible: `+58 0426-123-4567` → `+58 (426) 123-4567`. */
export function formatPhone(e164: string): string {
  const digits = e164.replace(/\D/g, '')
  const ve = /^58(\d{3})(\d{3})(\d{4})$/.exec(digits)
  if (ve) return `+58 (${ve[1]}) ${ve[2]}-${ve[3]}`
  const nanp = /^1(\d{3})(\d{3})(\d{4})$/.exec(digits)
  if (nanp) return `+1 (${nanp[1]}) ${nanp[2]}-${nanp[3]}`

  const { iso, local } = splitPhone(e164)
  if (iso === 'OTHER' || !/^\d+$/.test(local)) return e164
  const dial = countryByIso(iso).dial
  return `+${dial} ${groupDigits(local)}`
}

/** Bloques de 3 y el último de 4 (o 4-4 si son 8): `612345678` → `612 345 678`. */
function groupDigits(local: string): string {
  if (local.length === 8) return `${local.slice(0, 4)} ${local.slice(4)}`
  const groups: string[] = []
  let rest = local
  while (rest.length > 4) {
    groups.push(rest.slice(0, 3))
    rest = rest.slice(3)
  }
  groups.push(rest)
  return groups.join(' ')
}
