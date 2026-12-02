import { merchantById } from "@/data/merchants"
import { Payment, PaymentFilters } from "@/data/types"
import { formatMoney } from "./money"

/**
 * CSV export for the payments table.
 *
 * Ops chooses the columns. The card last four is left out unless asked for,
 * because these files get forwarded to merchants.
 */

export const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "merchant",
  "description",
  "status",
  "method",
  "card_brand",
  "last4",
  "amount",
  "currency",
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

export const DEFAULT_EXPORT_COLUMNS: readonly ExportColumn[] =
  EXPORT_COLUMNS.filter((column) => column !== "last4")

function isExportColumn(value: string): value is ExportColumn {
  return (EXPORT_COLUMNS as readonly string[]).includes(value)
}

/**
 * Allowlist check for the client's `columns` param. Missing means the default
 * set; an empty or unknown name means null, so the caller rejects the request.
 */
export function parseExportColumns(
  param: string | null,
): readonly ExportColumn[] | null {
  if (param === null) return DEFAULT_EXPORT_COLUMNS
  const names = param.split(",")
  return names.every(isExportColumn) ? names : null
}

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function cell(payment: Payment, column: ExportColumn): string {
  switch (column) {
    case "id":
      return payment.id
    case "created_at":
      return payment.createdAt
    case "merchant":
      return merchantById(payment.merchantId)?.name ?? payment.merchantId
    case "description":
      return payment.description
    case "status":
      return payment.status
    case "method":
      return payment.method
    case "card_brand":
      return payment.cardBrand ?? ""
    case "last4":
      return payment.last4 ?? ""
    case "amount":
      return formatMoney(payment.amount, payment.currency)
    case "currency":
      return payment.currency
  }
}

export function toCsv(
  payments: Payment[],
  columns: readonly ExportColumn[] = EXPORT_COLUMNS,
): string {
  const header = columns.join(",")
  const rows = payments.map((payment) =>
    columns.map((column) => escapeCell(cell(payment, column))).join(","),
  )
  return [header, ...rows].join("\n")
}

/**
 * `filters` are the ones applied to the rows; omit them for an all-payments
 * export. Only the allowlisted status reaches the name, never free text.
 */
export function exportFilename(
  date = new Date(),
  filters: PaymentFilters = {},
): string {
  const { status, merchantId, search, from, to } = filters
  const scope = [
    status !== "all" && status,
    (merchantId || search?.trim() || from || to) && "filtered",
  ]
    .filter(Boolean)
    .join("-")
  return `payments-${scope || "all"}-${date.toISOString().slice(0, 10)}.csv`
}
