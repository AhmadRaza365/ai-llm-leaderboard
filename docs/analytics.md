# Analytics

The site loads GA4 through `@next/third-parties` in `app/layout.tsx`
(measurement ID `G-7ML40N8CS4`). Page views are collected automatically; the
events below are sent explicitly because GA4 cannot infer them.

## Events

| Event                  | Fired when                                                                 | Key params                                           |
| ---------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `newsletter_subscribe` | A newsletter signup succeeds                                               | `source` — the page path, or an override (see below) |
| `contact_submit`       | The contact form is accepted by the server action                          | `source`                                             |
| `outbound_click`       | A visitor clicks a link that leaves the site, or a `mailto:` / `tel:` link | `link_url`, `link_domain`, `link_text`               |
| `leaderboard_select`   | A visitor switches leaderboard with the picker                             | `from`, `to`                                         |

All four are emitted through `trackEvent()` in `lib/analytics.ts`. Add new
events there so the name and its parameters stay in one place.

### `newsletter_subscribe` source

`SubscribeNewsLetter` defaults `source` to the current path, so a signup is
attributed to the page that produced it — `/leaderboards/legal`, `/`, and so on.
That covers every surface that renders the form without each one having to pass
a prop.

The footer passes `source="footer"` explicitly, because the homepage renders
both the footer form and a newsletter call to action and the two would otherwise
be indistinguishable.

## Turning them into conversions

Sending an event and _counting_ it are two different things. To make these show
up in GA4's Key events report and in Ads/attribution:

1. Open GA4 → **Admin → Data display → Events**.
2. Once an event has been received at least once, toggle **Mark as key event**
   on it.

Until that toggle is flipped the events are still recorded, but they are not
treated as conversions.

## Why these four

`newsletter_subscribe` and `contact_submit` are the only outcomes on the site
that indicate real interest. `outbound_click` shows intent to leave for a model
provider, which is exactly the signal a sponsor would pay for. Together they
replace the empty `Platform / Key events` report that currently shows nothing.
