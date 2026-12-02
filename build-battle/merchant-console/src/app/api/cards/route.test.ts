import { isLuhnValid } from "@/lib/card-number"
import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { GET as getCard, PATCH } from "./[id]/route"
import { GET, POST } from "./route"

const valid = {
  nickname: "Route test",
  merchantId: "mch_01",
  spendLimit: 25000,
  currency: "USD",
  category: "software",
}

const post = (body: unknown, key?: string) =>
  POST(
    new NextRequest("http://localhost/api/cards", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers: key ? { "idempotency-key": key } : undefined,
    }),
  )

const context = (id: string) => ({ params: Promise.resolve({ id }) })

const patch = (id: string, status: string) =>
  PATCH(
    new NextRequest(`http://localhost/api/cards/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
    context(id),
  )

describe("cards API", () => {
  it("returns the full number once and never again", async () => {
    const response = await post(valid)
    expect(response.status).toBe(201)
    expect(response.headers.get("cache-control")).toBe("no-store")

    const { card, number } = await response.json()
    expect(number).toMatch(/^4242\d{12}$/)
    expect(isLuhnValid(number)).toBe(true)
    expect(card.last4).toBe(number.slice(-4))
    expect(card.spendLimit).toBe(25000)
    expect(JSON.stringify(card)).not.toContain(number)

    const list = await (await GET()).text()
    const detail = await (
      await getCard(new NextRequest("http://localhost"), context(card.id))
    ).text()
    expect(list).toContain(card.id)
    expect(list).not.toContain(number)
    expect(detail).not.toContain(number)
  })

  it.each([
    { ...valid, merchantId: "" },
    { ...valid, spendLimit: 0 },
    { ...valid, spendLimit: -5 },
    { ...valid, spendLimit: 5_000_001 },
    { ...valid, currency: "JPY" },
    "not json",
  ])("rejects %j with a 400 and a message", async (body) => {
    const response = await post(body)
    expect(response.status).toBe(400)
    expect((await response.json()).error).toBeTruthy()
  })

  it("issues one card for a repeated idempotency key", async () => {
    const before = (await (await GET()).json()).cards.length
    expect((await post(valid, "same-key")).status).toBe(201)
    const replay = await post(valid, "same-key")
    expect(replay.status).toBe(409)
    expect(await replay.text()).not.toMatch(/4242\d{12}/)
    expect((await (await GET()).json()).cards).toHaveLength(before + 1)
  })

  it("enforces the state machine on the server", async () => {
    const { card } = await (await post(valid)).json()
    expect((await patch(card.id, "frozen")).status).toBe(200)
    expect((await patch(card.id, "active")).status).toBe(200)
    expect((await patch(card.id, "cancelled")).status).toBe(200)
    expect((await patch(card.id, "active")).status).toBe(409)
    expect((await patch(card.id, "deleted")).status).toBe(400)
    expect((await patch("card_missing", "frozen")).status).toBe(404)
  })
})
