import { describe, expect, it } from "vitest"
import {
  canTransition,
  isCardStatus,
  isNearLimit,
  parseLimit,
  validateNewCard,
} from "./card-rules"

const valid = {
  nickname: "Ad spend",
  merchantId: "mch_01",
  spendLimit: 25000,
  currency: "USD",
}

describe("validateNewCard", () => {
  it("accepts a valid card and defaults the category", () => {
    const result = validateNewCard({ ...valid, nickname: "  Ad spend " })
    expect(result).toEqual({ ok: true, value: { ...valid, category: "any" } })
  })

  it("accepts the limit boundaries", () => {
    expect(validateNewCard({ ...valid, spendLimit: 1 }).ok).toBe(true)
    expect(validateNewCard({ ...valid, spendLimit: 5_000_000 }).ok).toBe(true)
  })

  it.each([
    ["no merchant", { merchantId: undefined }],
    ["unknown merchant", { merchantId: "mch_999" }],
    ["zero limit", { spendLimit: 0 }],
    ["negative limit", { spendLimit: -1 }],
    ["over the maximum", { spendLimit: 5_000_001 }],
    ["float limit", { spendLimit: 250.5 }],
    ["string limit", { spendLimit: "25000" }],
    ["other currency", { currency: "JPY" }],
    ["blank nickname", { nickname: "   " }],
    ["card number as nickname", { nickname: "4242 4242 4242 4242" }],
    ["dotted card number as nickname", { nickname: "4242.4242_4242/4242" }],
    ["unknown category", { category: "casino" }],
  ])("rejects %s", (_, change) => {
    expect(validateNewCard({ ...valid, ...change }).ok).toBe(false)
  })

  it("rejects a body that is not an object", () => {
    expect(validateNewCard(null).ok).toBe(false)
    expect(validateNewCard("card").ok).toBe(false)
  })
})

describe("spend limit input", () => {
  it("converts to minor units once", () => {
    expect(parseLimit("250")).toBe(25000)
    expect(parseLimit("1,250.50")).toBe(125050)
  })

  it("refuses a decimal comma instead of reading it as 100 times more", () => {
    expect(parseLimit("250,00")).toBeNull()
    expect(parseLimit("250 00")).toBeNull()
    expect(parseLimit("abc")).toBeNull()
  })
})

describe("isNearLimit", () => {
  it("turns on only past 80%", () => {
    expect(isNearLimit(8000, 10000)).toBe(false)
    expect(isNearLimit(8001, 10000)).toBe(true)
  })
})

describe("status transitions", () => {
  it("moves between active and frozen, and from either to cancelled", () => {
    expect(canTransition("active", "frozen")).toBe(true)
    expect(canTransition("frozen", "active")).toBe(true)
    expect(canTransition("active", "cancelled")).toBe(true)
    expect(canTransition("frozen", "cancelled")).toBe(true)
  })

  it("treats cancelled as terminal and refuses no-op moves", () => {
    expect(canTransition("cancelled", "active")).toBe(false)
    expect(canTransition("cancelled", "frozen")).toBe(false)
    expect(canTransition("active", "active")).toBe(false)
  })

  it("only recognises real statuses", () => {
    expect(isCardStatus("frozen")).toBe(true)
    expect(isCardStatus("toString")).toBe(false)
  })
})
