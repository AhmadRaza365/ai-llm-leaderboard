"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ANALYTICS_EVENTS, trackEvent } from "@/lib/analytics"
import { getBrowserType, getOsName } from "@/lib/userAgent"
import {
  sendContactMessage,
  type ContactUserMetaData,
} from "@/app/(website)/contact/action"

const IP_META_DATA_KEY = "ipMetaData"

const emptyMetaData: ContactUserMetaData = {
  country: "",
  city: "",
  region: "",
  ipAddress: "",
  referrer: "",
  userAgent: "",
  browserName: "",
  osName: "",
}

const buildMetaData = (
  metaData: Record<string, unknown>
): ContactUserMetaData => ({
  country: (metaData.countryName as string) ?? "",
  city: (metaData.cityName as string) ?? "",
  region: (metaData.regionName as string) ?? "",
  ipAddress: (metaData.ipAddress as string) ?? "",
  referrer: document.referrer || "direct",
  userAgent: navigator.userAgent ?? "",
  browserName: getBrowserType(),
  osName: getOsName(),
})

function ContactForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)
  const [userMetaData, setUserMetaData] =
    useState<ContactUserMetaData>(emptyMetaData)

  const getUserLocationFromIP = async () => {
    try {
      const response = await fetch("https://free.freeipapi.com/api/json/")
      const data = await response.json()
      sessionStorage.setItem(IP_META_DATA_KEY, JSON.stringify(data))
      setUserMetaData(buildMetaData(data))
    } catch {
      // Geolocation is best-effort: the submission still goes through without it.
    }
  }

  useEffect(() => {
    const cachedMetaData = sessionStorage.getItem(IP_META_DATA_KEY)

    if (cachedMetaData) {
      try {
        setUserMetaData(buildMetaData(JSON.parse(cachedMetaData)))
        return
      } catch {
        // Fall through and refetch when the cached value is unreadable.
      }
    }

    getUserLocationFromIP()
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 6000)
    return () => clearTimeout(timer)
  }, [feedback])

  const resetForm = () => {
    setName("")
    setEmail("")
    setMessage("")
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (isSending) return

    if (!name.trim() || !email.trim() || !message.trim()) {
      setFeedback({ type: "error", text: "All fields are required" })
      return
    }

    setIsSending(true)

    try {
      const response = await sendContactMessage({
        name,
        email,
        message,
        userMetaData,
      })

      if (response.result !== "success") {
        setFeedback({ type: "error", text: response.message })
        return
      }

      setFeedback({
        type: "success",
        text: "Message sent successfully. We will get back to you soon.",
      })
      trackEvent(ANALYTICS_EVENTS.contactSubmit, {
        source: "contact_page",
      })
      resetForm()
    } catch {
      setFeedback({
        type: "error",
        text: "Please try again later. Sorry for the inconvenience.",
      })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <form
      className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="contact-name" className="text-sm font-medium">
          Name
        </label>
        <Input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor="contact-message" className="text-sm font-medium">
          Message
        </label>
        <Textarea
          id="contact-message"
          name="message"
          rows={6}
          placeholder="Which leaderboard or model are you asking about?"
          required
          className="resize-y"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <div className="flex flex-col items-start gap-3 sm:col-span-2">
        <Button
          type="submit"
          size="lg"
          className="min-w-40"
          disabled={isSending}
        >
          {isSending ? "Sending…" : "Send message"}
        </Button>
        <p
          role="status"
          aria-live="polite"
          className={
            feedback
              ? `text-sm ${feedback.type === "error" ? "text-destructive" : "text-green-600 dark:text-green-500"}`
              : "sr-only"
          }
        >
          {feedback?.text ?? ""}
        </p>
      </div>
    </form>
  )
}

export default ContactForm
