import { formatDate } from "@/lib/date"
import { cn } from "@/lib/utils"

/**
 * The date a ranking was recalculated, taken from the data itself rather than
 * from when the page was built or deployed.
 */
export default function LastUpdated({
  date,
  className,
}: {
  date?: string | Date | null
  className?: string
}) {
  if (!date) return null

  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return null

  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      Last updated{" "}
      <time dateTime={parsed.toISOString()}>
        {formatDate({ unformatedDate: parsed, format: "DD MMM YYYY" })}
      </time>
    </p>
  )
}
