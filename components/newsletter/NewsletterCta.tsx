import SectionShell from "@/components/shared/SectionShell"
import SubscribeNewsLetter from "@/components/newsletter/SubscribeNewsLetter"

/**
 * The site has almost no returning visitors, so this puts the one retention
 * mechanism it has in front of people on the pages that actually get traffic.
 */
export default function NewsletterCta({ className }: { className?: string }) {
  return (
    <SectionShell className={className}>
      <section className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
        <section className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Never miss a new model
          </h2>
          <p className="mt-3.5 text-base text-pretty text-muted-foreground">
            New models, big rank changes and new categories, sent as they land.
            No spam, and you can unsubscribe in one click.
          </p>
        </section>

        <section className="w-full min-w-fit lg:w-auto">
          <SubscribeNewsLetter />
        </section>
      </section>
    </SectionShell>
  )
}
