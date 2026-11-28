import { sendGAEvent } from "@next/third-parties/google"

/**
 * GA4 event names used across the site.
 *
 * These are plain GA4 events; marking them as *key events* happens in the GA4
 * admin UI (Admin → Events → toggle "Mark as key event"), which is what makes
 * them show up in the Key events report and count as conversions.
 */
export const ANALYTICS_EVENTS = {
  /** Someone joined the mailing list — the clearest retention signal. */
  newsletterSubscribe: "newsletter_subscribe",
  /** Someone submitted the contact form — sponsorship and partnership intent. */
  contactSubmit: "contact_submit",
  /** Someone left for a model provider or another external site. */
  outboundClick: "outbound_click",
  /** Someone switched to a different leaderboard from the picker. */
  leaderboardSelect: "leaderboard_select",
} as const

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS]

export type AnalyticsEventParams = Record<string, string | number | boolean>

/**
 * Sends a GA4 event. Safe to call during render on the server or before the
 * gtag script has loaded — it simply does nothing in those cases.
 */
export const trackEvent = (
  name: AnalyticsEventName,
  params: AnalyticsEventParams = {}
) => {
  if (typeof window === "undefined") return

  try {
    sendGAEvent("event", name, params)
  } catch (error) {
    // Analytics must never break a user flow.
    console.error(`Analytics: failed to send "${name}"`, error)
  }
}
