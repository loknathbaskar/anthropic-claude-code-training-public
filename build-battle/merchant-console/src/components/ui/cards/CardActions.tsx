"use client"

import { Button } from "@/components/Button"
import { CardStatus } from "@/data/types"
import { canTransition } from "@/lib/card-rules"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

/** Freeze, unfreeze and cancel. The server enforces the state machine. */
export function CardActions({
  card,
}: {
  card: { id: string; nickname: string; status: CardStatus }
}) {
  const router = useRouter()
  const [sending, setSending] = useState(false)
  const [refreshing, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const busy = sending || refreshing

  if (card.status === "cancelled")
    return <span className="text-sm text-gray-500">No actions</span>

  const change = async (status: CardStatus) => {
    if (
      status === "cancelled" &&
      !window.confirm(`Cancel "${card.nickname}"? This cannot be undone.`)
    )
      return
    setSending(true)
    setError(null)
    try {
      const response = await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        setError(body?.error ?? "The card was not changed. Try again.")
      }
      // Refresh either way: a refusal usually means this view is stale.
      startTransition(() => router.refresh())
    } catch {
      setError("Could not reach the server. The card was not changed.")
    } finally {
      setSending(false)
    }
  }

  const next: CardStatus = card.status === "active" ? "frozen" : "active"

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        className="py-1"
        disabled={busy}
        onClick={() => change(next)}
        aria-label={`${next === "frozen" ? "Freeze" : "Unfreeze"} ${card.nickname}`}
      >
        {next === "frozen" ? "Freeze" : "Unfreeze"}
      </Button>
      {canTransition(card.status, "cancelled") && (
        <Button
          variant="ghost"
          className="py-1 text-red-600 dark:text-red-500"
          disabled={busy}
          onClick={() => change("cancelled")}
          aria-label={`Cancel ${card.nickname}`}
        >
          Cancel
        </Button>
      )}
      <span role="alert" className="text-sm text-red-600 dark:text-red-500">
        {error}
      </span>
    </div>
  )
}
