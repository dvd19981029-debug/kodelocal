import { NextResponse } from 'next/server';
import { queryKode } from '@/lib/kodeDb';

export const dynamic = 'force-dynamic';

let columnEnsured = false;

async function ensureImpresaColumn() {
  if (columnEnsured) return;
  await queryKode(`
    ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS c807_guia_impresa_at TIMESTAMPTZ;
  `);
  columnEnsured = true;
}

export async function POST(request: Request) {
  try {
    await ensureImpresaColumn();
    const body = await request.json().catch(() => ({}));
    const pedidoIds: string[] = Array.isArray(body?.pedido_ids)
      ? body.pedido_ids.map((id: any) => String(id || '').trim()).filter(Boolean)
      : [];
    const guias: string[] = Array.isArray(body?.guias)
      ? body.guias.map((g: any) => String(g || '').trim()).filter(Boolean)
      : [];

    if (pedidoIds.length === 0 && guias.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Se requiere pedido_ids o guias' },
        { status: 400 }
      );
    }

    let updated = 0;

    if (pedidoIds.length > 0) {
      const res = await queryKode(
        `UPDATE public.pedidos
         SET c807_guia_impresa_at = NOW()
         WHERE id::text = ANY($1::text[])
           AND c807_guia_numero IS NOT NULL
           AND c807_guia_numero NOT IN ('', 'PENDIENTE', 'GENERANDO')`,
        [pedidoIds]
      );
      updated += res.rowCount || 0;
    }

    if (guias.length > 0) {
      const res = await queryKode(
        `UPDATE public.pedidos
         SET c807_guia_impresa_at = NOW()
         WHERE c807_guia_numero = ANY($1::text[])`,
        [guias]
      );
      updated += res.rowCount || 0;
    }

    return NextResponse.json({ success: true, updated });
  } catch (error: any) {
    console.error('Error marcando guías como impresas:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Error interno al marcar guías como impresas' },
      { status: 500 }
    );
  }
}
