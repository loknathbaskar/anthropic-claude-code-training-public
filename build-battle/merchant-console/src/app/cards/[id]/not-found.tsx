import Link from "next/link"

export default function CardNotFound() {
  return (
    <div className="p-6">
      <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-50">
        Card not found
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Cards live in memory, so one issued before a server restart is gone.
      </p>
      <Link href="/cards" className="mt-3 inline-block text-sm text-blue-600 hover:underline">
        Back to all cards
      </Link>
    </div>
  )
}
