import { merchantById } from "@/data/merchants"
import { CardCategory, CardStatus, Currency } from "@/data/types"

/** Card rules, shared by the server (enforcement) and the form (convenience). */

export const MAX_SPEND_LIMIT = 5_000_000
export const MAX_NICKNAME = 50
export const CURRENCIES: readonly Currency[] = ["USD", "EUR", "GBP"]

export const CATEGORY_LABELS: Record<CardCategory, string> = {
  any: "Any category",
  software: "Software subscriptions",
  advertising: "Advertising",
  contractor_tools: "Contractor tools",
}

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as CardCategory[]

const TRANSITIONS: Record<CardStatus, readonly CardStatus[]> = {
  active: ["frozen", "cancelled"],
  frozen: ["active", "cancelled"],
  cancelled: [],
}

export function canTransition(from: CardStatus, to: CardStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

export function isCardStatus(value: unknown): value is CardStatus {
  return typeof value === "string" && Object.hasOwn(TRANSITIONS, value)
}

export interface NewCard {
  nickname: string
  merchantId: string
  spendLimit: number
  currency: Currency
  category: CardCategory
}

type Result = { ok: true; value: NewCard } | { ok: false; error: string }

const fail = (error: string): Result => ({ ok: false, error })

export function validateNewCard(input: unknown): Result {
  const body = (typeof input === "object" && input) || {}
  const { nickname, merchantId, spendLimit, currency, category = "any" } =
    body as Record<string, unknown>

  const name = typeof nickname === "string" ? nickname.trim() : ""
  if (!name) return fail("Enter a nickname.")
  if (name.length > MAX_NICKNAME)
    return fail(`Keep the nickname under ${MAX_NICKNAME} characters.`)
  // A pasted card number must never end up stored as a label.
  if (/\d{12,}/.test(name.replace(/[\s-]/g, "")))
    return fail("A nickname cannot contain a card number.")
  if (typeof merchantId !== "string" || !merchantById(merchantId))
    return fail("Choose a merchant.")
  if (typeof spendLimit !== "number" || !Number.isInteger(spendLimit))
    return fail("The spend limit must be a whole number of minor units.")
  if (spendLimit <= 0) return fail("The spend limit must be more than zero.")
  if (spendLimit > MAX_SPEND_LIMIT)
    return fail("The spend limit cannot be more than 50,000.00.")
  if (!CURRENCIES.includes(currency as Currency))
    return fail("Choose USD, EUR or GBP.")
  if (!CATEGORIES.includes(category as CardCategory))
    return fail("Unknown merchant category.")

  return {
    ok: true,
    value: {
      nickname: name,
      merchantId,
      spendLimit,
      currency: currency as Currency,
      category: category as CardCategory,
    },
  }
}
