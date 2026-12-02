"use client"

import { Button } from "@/components/Button"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Drawer"
import { Input } from "@/components/Input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/Select"
import { merchantById, merchants } from "@/data/merchants"
import { CardCategory, Currency } from "@/data/types"
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CURRENCIES,
  MAX_NICKNAME,
  parseLimit,
  validateNewCard,
} from "@/lib/card-rules"
import { formatMoney } from "@/lib/money"
import { useRouter } from "next/navigation"
import { FormEvent, useRef, useState } from "react"

export function IssueCard() {
  const [open, setOpen] = useState(false)
  // Closing mid-request would create a card whose number nobody ever sees.
  const sending = useRef(false)

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next || !sending.current) setOpen(next)
      }}
    >
      <DrawerTrigger asChild>
        <Button className="w-full py-1.5 sm:w-fit">Issue card</Button>
      </DrawerTrigger>
      {/* A stray click outside must not throw away a number shown only once. */}
      <DrawerContent onInteractOutside={(event) => event.preventDefault()}>
        <DrawerHeader>
          <DrawerTitle>Issue a virtual card</DrawerTitle>
          <DrawerDescription>
            Single merchant. The limit cannot be edited later.
          </DrawerDescription>
        </DrawerHeader>
        {/* Unmounts on close, which discards the form and the number. */}
        <IssueForm sending={sending} />
      </DrawerContent>
    </Drawer>
  )
}

function IssueForm({ sending: inFlight }: { sending: { current: boolean } }) {
  const router = useRouter()
  const [nickname, setNickname] = useState("")
  const [merchantId, setMerchantId] = useState("")
  const [limit, setLimit] = useState("")
  const [currency, setCurrency] = useState<Currency>("USD")
  const [category, setCategory] = useState<CardCategory>("any")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [number, setNumber] = useState<string | null>(null)
  // One key per opened form, so a double submit issues one card.
  const [requestKey] = useState(
    () => globalThis.crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
  )

  const merchant = merchantById(merchantId)
  const spendLimit = parseLimit(limit)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (limit.trim() && spendLimit === null) {
      setError("Enter the limit like 250.00 or 1,250.00.")
      return
    }
    const input = {
      nickname,
      merchantId,
      spendLimit: spendLimit ?? 0,
      currency,
      category,
    }
    const checked = validateNewCard(input)
    if (!checked.ok) {
      setError(checked.error)
      return
    }
    inFlight.current = true
    setSending(true)
    setError(null)
    try {
      const response = await fetch("/api/cards", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": requestKey,
        },
        body: JSON.stringify(input),
      })
      const body = await response.json().catch(() => null)
      if (response.ok && body?.number) setNumber(body.number)
      else
        setError(
          body?.error ?? "The server failed. Check the list before retrying.",
        )
      router.refresh()
    } catch {
      setError("Could not reach the server. Check the list before retrying.")
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  if (number)
    return (
      <>
        <DrawerBody className="space-y-3 text-sm text-gray-900 dark:text-gray-50">
          <p role="status" className="font-medium">
            Card issued. Copy the number now: it will not be shown again.
          </p>
          <p className="rounded-md border border-gray-200 p-4 text-center font-mono text-xl tracking-wider dark:border-gray-800">
            {number.replace(/(\d{4})(?=\d)/g, "$1 ")}
          </p>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button autoFocus>Done</Button>
          </DrawerClose>
        </DrawerFooter>
      </>
    )

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <DrawerBody className="space-y-4 text-sm text-gray-900 dark:text-gray-50">
        <Field id="card-nickname" label="Nickname">
          <Input
            id="card-nickname"
            value={nickname}
            maxLength={MAX_NICKNAME}
            onChange={(event) => setNickname(event.target.value)}
          />
        </Field>
        <Field id="card-merchant" label="Merchant">
          <Select
            value={merchantId}
            onValueChange={(id) => {
              setMerchantId(id)
              setCurrency(merchantById(id)!.currency)
            }}
          >
            <SelectTrigger id="card-merchant">
              <SelectValue placeholder="Choose a merchant" />
            </SelectTrigger>
            <SelectContent>
              {merchants.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Field id="card-limit" label="Spend limit">
              <Input
                id="card-limit"
                inputMode="decimal"
                placeholder="250.00"
                value={limit}
                onChange={(event) => setLimit(event.target.value)}
                aria-describedby="card-limit-preview"
              />
            </Field>
          </div>
          <Field id="card-currency" label="Currency">
            <Select
              value={currency}
              onValueChange={(value) => setCurrency(value as Currency)}
            >
              <SelectTrigger id="card-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <p id="card-limit-preview" className="text-gray-500">
          {spendLimit
            ? `Limit will be ${formatMoney(spendLimit, currency)} ${currency}.`
            : "Up to 50,000.00."}
        </p>
        {merchant && merchant.currency !== currency && (
          <p className="text-amber-700 dark:text-amber-500">
            {merchant.name} settles in {merchant.currency}, not {currency}.
          </p>
        )}
        <Field id="card-category" label="Merchant category lock">
          <Select
            value={category}
            onValueChange={(value) => setCategory(value as CardCategory)}
          >
            <SelectTrigger id="card-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((value) => (
                <SelectItem key={value} value={value}>
                  {CATEGORY_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <p role="alert" className="text-red-600 dark:text-red-500">
          {error}
        </p>
      </DrawerBody>
      <DrawerFooter>
        <Button type="submit" isLoading={sending} loadingText="Issuing">
          Issue card
        </Button>
      </DrawerFooter>
    </form>
  )
}

function Field({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}
