import ContactForm from "@/components/contact/ContactForm"
import JsonLd from "@/components/JsonLd"
import { GlowingEffect } from "@/components/ui/glowing-effect"
import { SITE_DATA } from "@/data/SiteData"
import { breadcrumbSchema, graph, webPageSchema } from "@/lib/schema"
import { Mail } from "lucide-react"
import { Metadata } from "next"
import Link from "next/link"

const title = "Contact | AI LLM Leaderboard"
const description =
  "Get in touch with the AI LLM Leaderboard team. Suggest a model, report an incorrect ranking, request a new category or ask about sponsorship and data partnerships."

const contactPageJsonLd = graph(
  webPageSchema({
    path: "/contact",
    name: title,
    description,
    type: "ContactPage",
  }),
  breadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ])
)

export const metadata: Metadata = {
  title,
  description,
  robots: "index, follow",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    images: `${SITE_DATA.siteURL}${SITE_DATA.siteMetaImage}`,
    type: "website",
    title,
    siteName: SITE_DATA.name,
    locale: "en_US",
    description,
    url: `${SITE_DATA.siteURL}/contact`,
  },
  twitter: {
    card: "summary",
    creator: SITE_DATA.author,
    title,
    description,
    creatorId: SITE_DATA.socialHandle,
    images: `${SITE_DATA.siteURL}${SITE_DATA.siteMetaImage}`,
    site: SITE_DATA.name,
  },
}

function ContactPage() {
  return (
    <main className="mt-20 min-h-svh px-5 py-10 lg:py-16">
      <JsonLd data={contactPageJsonLd} />
      <section className="relative mx-auto mb-4 flex h-fit max-w-7xl flex-col rounded-lg border bg-background px-4 py-6 sm:py-10 lg:px-6">
        <GlowingEffect
          spread={40}
          glow={true}
          disabled={false}
          proximity={64}
          inactiveZone={0.01}
        />

        <section className="flex flex-col items-start justify-between gap-4 lg:flex-row">
          <section className="max-w-xl">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Get in touch
            </h1>
            <p className="mt-3.5 text-base text-pretty text-muted-foreground">
              Spotted a model we are missing, a ranking that looks off, or a
              category you would like to see? Want to talk sponsorship or data
              partnerships? Send us a message and we will get back to you.
            </p>
          </section>

          <section className="min-w-fit">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Mail aria-hidden="true" className="h-4 w-4" />
              Prefer email?
            </p>
            <Link
              href={`mailto:${SITE_DATA.siteEmail}`}
              className="mt-1.5 inline-block text-sm break-all text-muted-foreground hover:text-foreground"
            >
              {SITE_DATA.siteEmail}
            </Link>
          </section>
        </section>

        <ContactForm />
      </section>
    </main>
  )
}

export default ContactPage
