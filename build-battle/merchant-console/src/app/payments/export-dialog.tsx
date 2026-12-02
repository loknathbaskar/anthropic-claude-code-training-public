"use client"

import { Button } from "@/components/Button"
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Drawer"
import {
  DEFAULT_EXPORT_COLUMNS,
  EXPORT_COLUMNS,
  ExportColumn,
} from "@/lib/csv"
import { Download } from "lucide-react"
import { useState } from "react"

const COLUMN_LABELS: Record<ExportColumn, string> = {
  id: "Payment ID",
  created_at: "Created at (UTC)",
  merchant: "Merchant",
  description: "Description",
  status: "Status",
  method: "Method",
  card_brand: "Card brand",
  last4: "Card last four",
  amount: "Amount",
  currency: "Currency",
}

type Scope = "filtered" | "all"

interface ExportProps {
  /** The filters the table applied, so the count and the file agree. */
  filters: { status?: string; merchantId?: string; search?: string }
  filteredCount: number
  allCount: number
}

export function ExportDialog(props: ExportProps) {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="secondary" className="w-full gap-2 py-1.5 sm:w-fit">
          <Download
            className="-ml-0.5 size-4 shrink-0 text-gray-400 dark:text-gray-600"
            aria-hidden="true"
          />
          Export
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Export payments</DrawerTitle>
          <DrawerDescription>Download a CSV file.</DrawerDescription>
        </DrawerHeader>
        {/* Unmounts on close, so last four never stays ticked between exports. */}
        <ExportForm {...props} />
      </DrawerContent>
    </Drawer>
  )
}

function ExportForm({ filters, filteredCount, allCount }: ExportProps) {
  const [scope, setScope] = useState<Scope>("filtered")
  const [selected, setSelected] = useState(DEFAULT_EXPORT_COLUMNS)

  const columns = EXPORT_COLUMNS.filter((column) => selected.includes(column))
  const counts = { filtered: filteredCount, all: allCount }

  const query = new URLSearchParams({ scope, columns: columns.join(",") })
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value)
  }

  const blocker =
    columns.length === 0
      ? "Choose at least one column."
      : counts[scope] === 0
        ? "No payments to export."
        : null

  const toggle = (column: ExportColumn) =>
    setSelected((current) =>
      current.includes(column)
        ? current.filter((c) => c !== column)
        : [...current, column],
    )

  return (
    <>
      <DrawerBody className="space-y-6 text-sm text-gray-900 dark:text-gray-50">
        <fieldset className="space-y-2">
          <legend className="mb-2 font-medium">Scope</legend>
          {(["filtered", "all"] as const).map((value) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="scope"
                className="size-4 accent-blue-500"
                checked={scope === value}
                onChange={() => setScope(value)}
              />
              {value === "filtered" ? "Current filter" : "All payments"}
              <span className="text-gray-500">
                ({counts[value].toLocaleString()} rows)
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Columns</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {EXPORT_COLUMNS.map((column) => (
              <label key={column} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-blue-500"
                  checked={selected.includes(column)}
                  onChange={() => toggle(column)}
                />
                {COLUMN_LABELS[column]}
              </label>
            ))}
          </div>
        </fieldset>
      </DrawerBody>
      <DrawerFooter className="items-center gap-2">
        <p role="status" className="text-sm text-gray-500 sm:mr-auto">
          {blocker}
        </p>
        {blocker ? (
          <Button disabled>Download</Button>
        ) : (
          <Button asChild>
            <a href={`/api/payments/export?${query.toString()}`}>Download</a>
          </Button>
        )}
      </DrawerFooter>
    </>
  )
}
