"use server"

import { SITE_DATA } from "@/data/SiteData"
import { EmailRegex } from "@/lib/utils"

export type ContactUserMetaData = {
  country: string
  city: string
  region: string
  ipAddress: string
  referrer: string
  userAgent: string
  browserName: string
  osName: string
}

export type ContactFormResponse = {
  result: "success" | "error"
  message: string
}

const MAX_MESSAGE_LENGTH = 5000

/**
 * Slack mrkdwn treats `&`, `<` and `>` as control characters, so escape any
 * user supplied text before it is interpolated into a block.
 */
const escapeSlackText = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/**
 * Sends a contact form submission to Slack through the configured incoming
 * webhook. Mirrors the implementation used on ahmadraza365.com so both sites
 * notify the same workspace.
 */
export const sendContactMessage = async ({
  name,
  email,
  message,
  userMetaData,
}: {
  name: string
  email: string
  message: string
  userMetaData: ContactUserMetaData
}): Promise<ContactFormResponse> => {
  const trimmedName = name?.trim() ?? ""
  const trimmedEmail = email?.trim() ?? ""
  const trimmedMessage = message?.trim() ?? ""

  if (!trimmedName || !trimmedEmail || !trimmedMessage) {
    return {
      result: "error",
      message: "All fields are required",
    }
  }

  if (!EmailRegex.test(trimmedEmail)) {
    return {
      result: "error",
      message: "Invalid email address",
    }
  }

  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      result: "error",
      message: `Message is too long (${MAX_MESSAGE_LENGTH} characters max)`,
    }
  }

  const webhookUrl = process.env.NEXT_SLACK_WEBHOOK_URL
  if (!webhookUrl) {
    console.error(
      "Contact form: NEXT_SLACK_WEBHOOK_URL is not set, so the message was not delivered."
    )
    return {
      result: "error",
      message: `Sorry, the form isn't working right now. Please email ${SITE_DATA.siteEmail} instead.`,
    }
  }

  try {
    const slackMessage = {
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: `:tada: New Contact Form Submission`,
            emoji: true,
          },
        },
        {
          type: "divider",
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*Name: * ${escapeSlackText(trimmedName)} \n*Email:  * ${escapeSlackText(trimmedEmail)} \n*Message:  * ${escapeSlackText(trimmedMessage)}`,
          },
        },
        {
          type: "divider",
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `>:ninja: *User Meta Data:* \n *Country: * ${escapeSlackText(userMetaData.country)} \n*City:  * ${escapeSlackText(userMetaData.city)} \n*Region:  * ${escapeSlackText(userMetaData.region)} \n*IP Address:  * ${escapeSlackText(userMetaData.ipAddress)} \n*Referrer:  * ${escapeSlackText(userMetaData.referrer)} \n*User Agent:  * ${escapeSlackText(userMetaData.userAgent)} \n*Browser:  * ${escapeSlackText(userMetaData.browserName)} \n*OS:  * ${escapeSlackText(userMetaData.osName)}`,
          },
        },
      ],
    }

    const response = await fetch(webhookUrl, {
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
      body: JSON.stringify(slackMessage),
    })

    if (!response.ok) {
      throw new Error(
        `Slack responded ${response.status}: ${await response.text()}`
      )
    }

    return {
      result: "success",
      message: "Message sent successfully",
    }
  } catch (error) {
    console.error(`Error sending Slack notification: ${error}`)
    return {
      result: "error",
      message: `Something went wrong while sending your message. Please email ${SITE_DATA.siteEmail} instead.`,
    }
  }
}
