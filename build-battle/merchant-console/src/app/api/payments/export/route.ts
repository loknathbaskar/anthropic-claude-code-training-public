import { filterPayments, parseFilters, sortPayments } from "@/data/queries"
import { exportFilename, parseExportColumns, toCsv } from "@/lib/csv"
import { NextRequest, NextResponse } from "next/server"

const SCOPES = ["filtered", "all"]

const badRequest = (error: string) =>
  NextResponse.json({ error }, { status: 400 })

/**
 * Exports payments as CSV, unpaginated.
 *
 * `columns` is a comma-separated list; `scope` is "filtered" (default) or
 * "all". Both are allowlisted here, whatever the dialog already checked.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  const columns = parseExportColumns(params.get("columns"))
  if (!columns) return badRequest("Choose at least one valid column.")

  const scope = params.get("scope") ?? "filtered"
  if (!SCOPES.includes(scope)) return badRequest("Unknown export scope.")

  const filters = parseFilters(
    scope === "all" ? new URLSearchParams() : params,
  )
  const rows = sortPayments(
    filterPayments(filters),
    filters.sort,
    filters.direction,
  )

  return new Response(toCsv(rows, columns), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${exportFilename(new Date(), filters)}"`,
    },
  })
}
