import { cardById, changeCardStatus } from "@/data/cards"
import { isCardStatus } from "@/lib/card-rules"
import { NextRequest, NextResponse } from "next/server"

type Context = { params: Promise<{ id: string }> }

const error = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status })

export async function GET(_: NextRequest, { params }: Context) {
  const card = cardById((await params).id)
  return card ? NextResponse.json({ card }) : error("Card not found.", 404)
}

/** Status is the only thing that can change. Limits are fixed at issue. */
export async function PATCH(request: NextRequest, { params }: Context) {
  const card = cardById((await params).id)
  if (!card) return error("Card not found.", 404)

  const body = await request.json().catch(() => null)
  const status = body?.status
  if (!isCardStatus(status)) return error("Unknown card status.", 400)

  const updated = changeCardStatus(card, status)
  return updated
    ? NextResponse.json({ card: updated })
    : error(`A ${card.status} card cannot become ${status}.`, 409)
}
