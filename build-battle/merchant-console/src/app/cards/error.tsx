"use client"

import { Button } from "@/components/Button"

export default function CardsError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="p-6">
      <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-50">
        Cards could not be loaded
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Nothing was changed. Try again, and check the list before issuing a card twice.
      </p>
      <Button variant="secondary" className="mt-3" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
