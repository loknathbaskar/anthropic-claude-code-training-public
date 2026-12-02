import { randomInt } from "node:crypto"

/** Test BIN only, so nothing generated here can resemble a real card. */
const BIN = "4242"
const LENGTH = 16

/** Luhn check digit for a number that does not have one yet. */
export function luhnCheckDigit(partial: string): string {
  let sum = 0
  for (let i = 0; i < partial.length; i++) {
    let digit = Number(partial[partial.length - 1 - i])
    // The digits next to the check digit are doubled, then every other one.
    if (i % 2 === 0) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
    sum += digit
  }
  return String((10 - (sum % 10)) % 10)
}

export function isLuhnValid(number: string): boolean {
  return /^\d{2,}$/.test(number) && luhnCheckDigit(number.slice(0, -1)) === number.slice(-1)
}

/** Server only. */
export function generateCardNumber(): string {
  let partial = BIN
  while (partial.length < LENGTH - 1) partial += randomInt(10)
  return partial + luhnCheckDigit(partial)
}
