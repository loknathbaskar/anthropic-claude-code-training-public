import { Card, CardStatus } from "./types"

/**
 * A few fixed cards so the list and the spend bar have something to show.
 * Kept apart from `generate()` so the payment seed stays byte for byte the same.
 */
const seed = (
  card: Omit<Card, "reference" | "history" | "status">,
  status: CardStatus = "active",
): Card => ({
  ...card,
  status,
  reference: `ref_seed_${card.id}`,
  history: [
    { status: "active", at: card.createdAt },
    ...(status === "active"
      ? []
      : [{ status, at: "2026-08-11T09:30:00.000Z" }]),
  ],
})

export const seedCards = (): Card[] => [
  seed({
    id: "card_seed01",
    nickname: "Design tools",
    merchantId: "mch_04",
    spendLimit: 120000,
    spent: 43850,
    currency: "GBP",
    category: "software",
    last4: "4242",
    createdAt: "2026-07-02T14:05:00.000Z",
  }),
  seed({
    id: "card_seed02",
    nickname: "Search ads",
    merchantId: "mch_02",
    spendLimit: 500000,
    spent: 462500,
    currency: "USD",
    category: "advertising",
    last4: "1111",
    createdAt: "2026-07-19T08:40:00.000Z",
  }),
  seed(
    {
      id: "card_seed03",
      nickname: "Contractor laptop software",
      merchantId: "mch_05",
      spendLimit: 80000,
      spent: 12000,
      currency: "EUR",
      category: "contractor_tools",
      last4: "5556",
      createdAt: "2026-08-04T16:20:00.000Z",
    },
    "frozen",
  ),
]
