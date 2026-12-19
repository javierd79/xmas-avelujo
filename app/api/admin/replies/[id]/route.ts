import { NextResponse } from 'next/server'
import { requireAdminApi } from '../../guard'
import { deleteReply } from '@/lib/data/replies'

export const dynamic = 'force-dynamic'

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi()
  if (auth.response !== null) return auth.response
  const { id } = await params
  if (!(await deleteReply(id))) {
    return NextResponse.json({ error: 'Respuesta no encontrada.' }, { status: 404 })
  }
  return NextResponse.json({ deleted: true })
}
