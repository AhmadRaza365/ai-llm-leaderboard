import { GlowingEffect } from "@/components/ui/glowing-effect"
import { cn } from "@/lib/utils"

/**
 * The bordered, pointer-tracking section used across the site. Keeping it in
 * one place stops the padding, radius and glow props drifting between boards.
 */
export default function SectionShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "relative mx-auto mb-4 flex h-fit w-full max-w-7xl flex-col rounded-lg border bg-background px-4 py-6 sm:py-10 lg:px-6",
        className
      )}
    >
      <GlowingEffect
        spread={40}
        glow={true}
        disabled={false}
        proximity={64}
        inactiveZone={0.01}
      />
      {children}
    </section>
  )
}
