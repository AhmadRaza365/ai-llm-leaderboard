"use client"

import { useEffect } from "react"
import { ANALYTICS_EVENTS, trackEvent } from "@/lib/analytics"

const NON_HTTP_PROTOCOL = /^(mailto:|tel:)/i

/**
 * Reports clicks that take a visitor off the site — outbound links to model
 * providers, and mailto/tel links. Those clicks are the closest thing this site
 * has to a conversion before someone signs up, and GA4 does not capture them by
 * default.
 *
 * Uses a capturing listener on `document` so it also catches links rendered
 * after mount, without wrapping every anchor in the codebase.
 */
export default function OutboundLinkTracker() {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return

      const anchor = target.closest("a")
      if (!(anchor instanceof HTMLAnchorElement)) return

      const href = anchor.getAttribute("href")
      if (!href || href.startsWith("#")) return

      if (NON_HTTP_PROTOCOL.test(href)) {
        trackEvent(ANALYTICS_EVENTS.outboundClick, {
          link_url: href,
          link_domain: href.split(":")[0].toLowerCase(),
          link_text: (anchor.textContent ?? "").trim().slice(0, 100),
        })
        return
      }

      let url: URL
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }

      if (url.host === window.location.host) return

      trackEvent(ANALYTICS_EVENTS.outboundClick, {
        link_url: url.href,
        link_domain: url.host,
        link_text: (anchor.textContent ?? "").trim().slice(0, 100),
      })
    }

    document.addEventListener("click", handleClick, { capture: true })
    return () =>
      document.removeEventListener("click", handleClick, { capture: true })
  }, [])

  return null
}
