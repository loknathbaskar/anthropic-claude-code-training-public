import { filterPayments, PAGE_SIZE } from "@/data/queries"
import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"
import { GET } from "./route"

const get = (query = "") =>
  GET(new NextRequest(`http://localhost/api/payments/export${query}`))

/** Data rows only. Safe while no seed description contains a newline. */
const rowCount = async (response: Response) =>
  (await response.text()).split("\n").length - 1

describe("GET /api/payments/export", () => {
  it("leaves the card last four out by default", async () => {
    const header = (await (await get()).text()).split("\n")[0]
    expect(header).toContain("amount,currency")
    expect(header).not.toContain("last4")
  })

  it.each(["?columns=", "?columns=id,pan", "?scope=everything"])(
    "rejects %s with a 400",
    async (query) => {
      const response = await get(query)
      expect(response.status).toBe(400)
      expect((await response.json()).error).toBeTruthy()
    },
  )

  it("exports every filtered row, not one page", async () => {
    const expected = filterPayments({ status: "captured" }).length
    expect(expected).toBeGreaterThan(PAGE_SIZE)
    expect(await rowCount(await get("?status=captured"))).toBe(expected)
  })

  it("ignores the filters when scope is all", async () => {
    const response = await get("?status=disputed&search=zzz&scope=all")
    expect(response.headers.get("content-disposition")).toContain("payments-all-")
    expect(await rowCount(response)).toBe(filterPayments({}).length)
  })

  it("names the file after the filter", async () => {
    const response = await get("?status=disputed")
    expect(response.headers.get("content-disposition")).toMatch(
      /filename="payments-disputed-\d{4}-\d{2}-\d{2}\.csv"/,
    )
  })
})
