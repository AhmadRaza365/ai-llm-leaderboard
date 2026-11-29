import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { Menu } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Logo } from "@/components/Logo"
import { SITE_DATA } from "@/data/SiteData"
import { CATEGORIES } from "@/data/Categories"
import { leaderboardHref } from "@/lib/leaderboardSlug"

export const NavigationSheet = () => {
  return (
    <Sheet>
      <VisuallyHidden>
        <SheetTitle>{SITE_DATA.name}</SheetTitle>
      </VisuallyHidden>

      <SheetTrigger asChild>
        <Button size="icon" variant="outline">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent className="max-h-screen overflow-auto px-6 py-3">
        <Logo />

        <div className="mt-8 flex flex-col gap-y-4 text-base">
          <SheetClose asChild>
            <Link className="inline-block" href="/">
              Home
            </Link>
          </SheetClose>

          <div>
            <div className="font-bold">Leaderboards</div>
            <ul className="mt-2 ml-1 space-y-3 border-l pl-4">
              {CATEGORIES.map((category, index) => (
                <li key={index}>
                  <SheetClose asChild>
                    <Link
                      className="flex items-center gap-2"
                      href={leaderboardHref(category.slug)}
                    >
                      {category.name}
                    </Link>
                  </SheetClose>
                </li>
              ))}
            </ul>
          </div>
          <SheetClose asChild>
            <Link className="inline-block" href="/models">
              New Models
            </Link>
          </SheetClose>
          <SheetClose asChild>
            <Link className="inline-block" href="/contact">
              Contact
            </Link>
          </SheetClose>
          {/* <Link className="inline-block" href="/blog">
            Blog
          </Link> */}
        </div>
      </SheetContent>
    </Sheet>
  )
}
