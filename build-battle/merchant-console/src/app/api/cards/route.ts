import { issueCard, listCards } from "@/data/cards"
import { validateNewCard } from "@/lib/card-rules"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export function GET() {
  return NextResponse.json({ cards: listCards() })
}

/** The one response that ever carries a full card number. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const result = validateNewCard(body)
  if (!result.ok)
    return NextResponse.json({ error: result.error }, { status: 400 })

  const key = request.headers.get("idempotency-key")?.slice(0, 100)
  const { card, number } = issueCard(result.value, key)
  if (!number)
    return NextResponse.json(
      { error: "This card was already issued. Its number cannot be shown again." },
      { status: 409 },
    )

  return NextResponse.json(
    { card, number },
    { status: 201, headers: { "cache-control": "no-store" } },
  )
}
