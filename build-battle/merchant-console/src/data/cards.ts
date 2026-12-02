import { generateCardNumber } from "@/lib/card-number"
import { canTransition, NewCard } from "@/lib/card-rules"
import { randomUUID } from "node:crypto"
import { store } from "./store"
import { Card, CardStatus } from "./types"

/** The only writer of cards. */

export function listCards(): Card[] {
  return [...store.cards].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function cardById(id: string): Card | null {
  return store.cards.find((card) => card.id === id) ?? null
}

/**
 * Returns the full number alongside the stored card. The caller shows it once;
 * nothing here keeps it. A repeated idempotency key creates nothing and returns
 * no number.
 */
export function issueCard(
  input: NewCard,
  idempotencyKey?: string,
): { card: Card; number: string | null } {
  const existing = idempotencyKey && store.cardRequests.get(idempotencyKey)
  if (existing) return { card: cardById(existing)!, number: null }

  const number = generateCardNumber()
  const createdAt = new Date().toISOString()
  const card: Card = {
    ...input,
    id: `card_${randomUUID().slice(0, 8)}`,
    spent: 0,
    status: "active",
    last4: number.slice(-4),
    reference: `ref_${randomUUID()}`,
    createdAt,
    history: [{ status: "active", at: createdAt }],
  }
  store.cards.push(card)
  if (idempotencyKey) store.cardRequests.set(idempotencyKey, card.id)
  return { card, number }
}

/** Null when the state machine does not allow the move. */
export function changeCardStatus(card: Card, status: CardStatus): Card | null {
  if (!canTransition(card.status, status)) return null
  card.status = status
  card.history.push({ status, at: new Date().toISOString() })
  return card
}
