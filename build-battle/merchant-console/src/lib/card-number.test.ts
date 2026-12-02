import { describe, expect, it } from "vitest"
import { generateCardNumber, isLuhnValid, luhnCheckDigit } from "./card-number"

describe("luhn", () => {
  it("computes the check digit of the published 4242 test number", () => {
    expect(luhnCheckDigit("424242424242424")).toBe("2")
    expect(isLuhnValid("4242424242424242")).toBe(true)
  })

  it("rejects a wrong check digit and non-digits", () => {
    expect(isLuhnValid("4242424242424241")).toBe(false)
    expect(isLuhnValid("4242 4242 4242 4242")).toBe(false)
    expect(isLuhnValid("")).toBe(false)
  })
})

describe("generateCardNumber", () => {
  it("is always 16 digits, on the 4242 BIN, and Luhn valid", () => {
    for (let i = 0; i < 500; i++) {
      const number = generateCardNumber()
      expect(number).toMatch(/^4242\d{12}$/)
      expect(isLuhnValid(number)).toBe(true)
    }
  })
})
