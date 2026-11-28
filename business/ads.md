# Ads: promoted placement (sketch)

Built later. The schema already has a `promotions` table and logs `is_promoted` + position for every result shown.

- **What a maker buys:** a higher position for a target: a category ("ceramics"), a keyword ("dinner set") or a district ("Kreuzberg").
- **What they pay for:** only when a promoted slot brings a **request** (pay per completed action, like Freecash advertisers). Not per view or click.
- **Trust rules:** relevance floor (only shown if already a decent fit) · labelled "Promoted" / "Featured" · max 1 in the top 3 · organic push for makers who sell reliably.
- **Allocation:** a bandit picks which promoted maker to show, balancing bid × predicted fit, with exploration for new makers.
- **Proof it's safe:** every shown result logs position, promoted flag and propensity, so we can measure whether ads lower match rates.
- **Pricing options:** fixed € per request (simple) or % of the maker's asking price (Dylan's idea).
