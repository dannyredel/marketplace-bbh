# Business models: long list, ranked

This weekend everything is free and no money passes through us (challenge rule).

## Chosen path

1. **Now: free for both sides** to build supply and learn what buyers ask for.
2. **Next: promoted placement, paid per brief received** (#3 below). An artist only pays when a promoted slot brings a real brief, like Almedia's advertisers paying per completed action. It works before we handle payments.
3. **Then: commission on each deal (#1) plus a small buyer service fee (#2)**, once quote → deposit → delivery runs through Mecenas (Stripe Connect). This is also what keeps deals on the platform, together with anonymity.

**Rough unit economics (estimate, to validate):** typical commissions in our artists' price ranges are €300–800. At a 12% take rate, that's about €35–95 per deal; with a 5% buyer fee, about €50–135 per deal. Promoted placement at around €5–10 per brief received. The key numbers to learn next are brief → accept rate, accept → deal rate, and deals per artist per month.

The long list below is how we got there.

**Principle:** charge when value is almost certain, i.e. when a deal is happening, not before. Makers hate fixed fees when demand is uncertain.

## Ranked

Scored on: makers accept it · works early (small scale) · revenue potential · protects against people going off-platform.

| # | Model | How it works | Pros | Cons |
|---|---|---|---|---|
| 1 | **Commission % at payment** | We take ~10–15% when the buyer pays (deposit or full) through us | Charged only when money is real; scales with deal size; the industry standard (Etsy, Fiverr, Artfinder all take a cut; check exact rates before the pitch) | Needs payments (Stripe Connect) first; people may pay outside the platform |
| 2 | **Buyer service fee** (Dylan's "consumer margin") | Maker sets the price; buyer pays a % on top for protection, milestone payments, support | Free for makers → easier supply; Vinted showed buyers accept a protection fee | Also needs payments; buyers are price-sensitive |
| 3 | **Promoted placement, pay per request** | Maker pays only when a promoted slot brings a request (see `ads.md`) | Freecash-like (pay per completed action); works before payments | Needs enough demand to be worth buying; trust risk if badly labelled |
| 4 | **Pay per accepted intro** | Free to list; maker pays €5–15 only when they accept a buyer request | Works now, no payments needed; a qualified lead | Maker pays before the deal is secure; soften with the first N free per month |
| 5 | **Maker Pro subscription** | €9–15/month: more pieces, analytics, demand insights, workflow tools, lower commission | Predictable revenue; good for the most active makers | Weak until we bring steady demand; churn in quiet months |
| 6 | **B2B art on rotation / corporate** | Cafés, offices, hotels, Airbnb hosts commission or rent local art; subscription or project fee | Big tickets, repeatable; strong local story | Sales-heavy, slower |
| 7 | **Corporate gifting & gift cards** | Companies buy handmade gifts or vouchers for teams or clients | Seasonal peaks (Christmas), high volume per deal | Ops (delivery, invoicing) |
| 8 | **Workshops & studio visits** | Makers sell workshop seats or studio visits; we take a cut | Fits the handmade identity; experience gifts | A separate product to build |
| 9 | **Workflow SaaS for makers' own clients** | Quote, invoice and deposit tools, also for clients makers found themselves | Lock-in; revenue even off-marketplace | Competes with general tools; later stage |
| 10 | **Sponsorship / insights** | Art-supply brands sponsor makers; anonymised demand insights | Extra margin at scale | Small until we're large |

**Dylan's add-ons (from `design/context.md`), as levers rather than models:**
- **Organic push:** makers who sell reliably get visibility for free.
- **Loyalty discount:** repeat buyers pay a smaller fee, funded from our share.
- **Promotion as % of price:** an alternative way to price #3.

## Likely path (to evaluate)

Launch free → #4 or #3 while we can't take payments → #1 + #2 once payments run through us → #5 and #6 as extra lines.
