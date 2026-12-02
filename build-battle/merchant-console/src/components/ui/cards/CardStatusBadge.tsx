import { Badge } from "@/components/Badge"
import { CardStatus } from "@/data/types"

const BADGES: Record<CardStatus, { label: string; variant: "success" | "warning" | "neutral" }> = {
  active: { label: "Active", variant: "success" },
  frozen: { label: "Frozen", variant: "warning" },
  cancelled: { label: "Cancelled", variant: "neutral" },
}

export function CardStatusBadge({ status }: { status: CardStatus }) {
  const { label, variant } = BADGES[status]
  return (
    <Badge variant={variant} className="rounded-full">
      {label}
    </Badge>
  )
}
