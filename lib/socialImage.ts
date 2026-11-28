import fs from "node:fs"
import path from "node:path"
import { SITE_DATA } from "@/data/SiteData"

/**
 * Boards added to `data/Categories.ts` without a bespoke social image would
 * otherwise advertise a 404 to every link preview, so fall back to the site
 * default instead of guessing a filename.
 */
export const getLeaderboardSocialImage = (canonicalSlug: string) => {
  const file = `${canonicalSlug}-leaderboard-social-image.jpg`

  try {
    const onDisk = path.join(process.cwd(), "public", "images", file)
    if (fs.existsSync(onDisk)) return `/images/${file}`
  } catch {
    // If the filesystem is not readable we still want a usable image.
  }

  return SITE_DATA.siteMetaImage
}
