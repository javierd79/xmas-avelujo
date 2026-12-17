import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * La tarjeta de Navidad solo se lee: no hay confirmación de asistencia ni regalos.
 * La ruta heredada de la invitación de boda queda cerrada.
 */
export function POST() {
  return NextResponse.json({ error: 'Esta función no está disponible.' }, { status: 410 })
}
