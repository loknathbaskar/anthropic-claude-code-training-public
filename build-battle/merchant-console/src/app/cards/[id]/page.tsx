import { Divider } from "@/components/Divider"
import { CardActions } from "@/components/ui/cards/CardActions"
import { CardStatusBadge } from "@/components/ui/cards/CardStatusBadge"
import { cardById } from "@/data/cards"
import { merchantById } from "@/data/merchants"
import { CATEGORY_LABELS, isNearLimit } from "@/lib/card-rules"
import { formatInZone } from "@/lib/dates"
import { formatMoney } from "@/lib/money"
import { cx } from "@/lib/utils"
import Link from "next/link"
import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function CardDetail({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const card = cardById((await params).id)
  if (!card) notFound()

  const merchant = merchantById(card.merchantId)!
  const money = (amount: number) => formatMoney(amount, card.currency)
  const warn = isNearLimit(card.spent, card.spendLimit)
  const when = (iso: string) => formatInZone(iso, merchant.timezone)

  return (
    <div className="p-4 sm:p-6">
      <Link
        href="/cards"
        className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-gray-50"
      >
        ← All cards
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-50">
          {card.nickname}
        </h1>
        <CardStatusBadge status={card.status} />
      </div>
      <p className="mt-1 font-mono text-sm text-gray-500">•••• {card.last4}</p>
      <div className="mt-4">
        <CardActions
          card={{ id: card.id, nickname: card.nickname, status: card.status }}
        />
      </div>

      <Divider />

      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-50">
        Spend against limit
      </h2>
      <p className="mt-2 text-sm tabular-nums text-gray-900 dark:text-gray-50">
        {money(card.spent)} of {money(card.spendLimit)} {card.currency}
      </p>
      <progress
        className={cx(
          "mt-2 h-2 w-full max-w-md appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-gray-200 dark:[&::-webkit-progress-bar]:bg-gray-800",
          warn
            ? "[&::-moz-progress-bar]:bg-amber-500 [&::-webkit-progress-value]:bg-amber-500"
            : "[&::-moz-progress-bar]:bg-blue-500 [&::-webkit-progress-value]:bg-blue-500",
        )}
        value={card.spent}
        max={card.spendLimit}
        aria-label="Spend against limit"
      />
      {warn && (
        <p className="mt-2 text-sm text-amber-700 dark:text-amber-500">
          More than 80% of the limit is used.
        </p>
      )}

      <Divider />

      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Merchant">{merchant.name}</Field>
        <Field label="Spend limit">
          {money(card.spendLimit)} {card.currency}
        </Field>
        <Field label="Category lock">{CATEGORY_LABELS[card.category]}</Field>
        <Field label={`Created (${merchant.timezone})`}>
          {when(card.createdAt)}
        </Field>
        <Field label="Card ID">
          <span className="font-mono">{card.id}</span>
        </Field>
        <Field label="Number reference">
          <span className="break-all font-mono">{card.reference}</span>
        </Field>
      </dl>

      <Divider />

      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-50">
        Status history ({merchant.timezone})
      </h2>
      <ol className="mt-4 space-y-2 text-sm">
        {card.history.map((entry, index) => (
          <li key={index} className="flex gap-3">
            <CardStatusBadge status={entry.status} />
            <span className="text-gray-500">{when(entry.at)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-1 text-sm text-gray-900 dark:text-gray-50">{children}</dd>
    </div>
  )
}
