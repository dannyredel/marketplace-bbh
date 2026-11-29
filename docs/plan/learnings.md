# Learnings log

What testers and early users ran into, and what we changed because of it. Each change links to the commit.

| When | Who (side, channel) | What happened | What we changed |
|---|---|---|---|
| Sat 17:30 | Us, first login test | The sign-in link worked on the laptop but failed when opened from the phone's mail app (different browser). | Switched the email template to a token link that works in any browser (`/auth/confirm`). |
| Sun ~10:00 | Dylan, testing as a new artist | "I made a profile but can't find the artist side." The header looked the same for buyers and artists. | Header shows **My studio** when signed in (d4a8aa0), then a separate **Mecenas Studio** with its own header, like Airbnb's host mode (e10c959). |
| Sun ~10:00 | Both of us, as buyer and artist on one account | Seeing briefs, buyer links and studio links mixed together was confusing. | One account with two experiences and a "Switch to Creator / Collector" toggle (c9f7d01, e10c959). |
| Sun ~10:00 | Artist side (ICP thinking) | Artists already have a portfolio site; re-uploading everything is friction. | **Import from your website**: find the images on their page, tick, import (5763481). |
| Sun ~10:50 | Dylan, fresh sign-up | The confirmation email for new accounts failed when opened in Gmail's in-app browser; email scanners could also use up the link. | "Confirm signup" template moved to the token link; `/auth/confirm` signs in only on a click (1b0fd3b). |
| Sun ~11:20 | Us, sign-up test | A test address with `-test1` instead of `+test1` bounced; useful to know Gmail's `+` alias for fresh test accounts. | No code change; documented the testing trick. |
| Sun ~11:40 | Testers from Germany | SMS codes never arrived: the full number was typed with +49 while DE +49 was selected (became +49 49…), and "Resend" was refused while a code was active. | Numbers typed with `+`/`00` ignore the dropdown; a clear "code already on its way" message (c4511e0). |
| Sun ~11:50 | Us, reviewing copy | "Pay the artist directly, no middleman" wasn't true: we connect them, and plan to handle payments. | Changed to "Agree the price directly with the artist" (0b37905). |
| Sun ~12:00 | Artists' trust concern (Dylan's product rule) | Artists don't want strangers' DMs; buyers don't want spam. Sharing contact details also lets the deal leave the platform. | **Anonymity:** briefs are the only channel; contact details are stripped from all text (8c15bf8). Phone verification for trust (0bc47f1). |
| Sun ~12:30 | Dylan, brief flow | Asking for name and email on every brief felt like a form, not a conversation. | Briefs are sent from the account; guests sign in and their draft is restored (dd3ac69). |
| Sun ~13:10 | A friend, first outside collector | Got an error sending a request: her page was loaded before the anonymity change switched the old form off. | Asked her to reload; the brief path worked. Learned to avoid breaking changes while people have the site open. |
| Sun 13:30 | Aikido scan | 6, then 19 findings, including an open redirect and path traversal. | Two rounds of fixes (eebe080, 8774313), logged in `security/aikido/README.md`. |

## What we'd do next

1. **Quote on accept:** the artist enters a price and timeframe; the collector accepts in "My requests" (M3), so a match can become a deal without contact details.
2. Outreach with one `?ref=` link per channel from the start, so channel numbers are real.
3. Verify the phone from inside the Studio, so existing artists can get the Verified badge.
