# Marketplace ideas: assessment and ranking

> **Decision (Sat ~15:00):** we went with **"Find a maker"** (ranked #8 here), not Plus One. See [../plan/build-plan.md](../plan/build-plan.md). Kept for the pitch ("what we considered") and as fallback options.
Big Berlin Hack 2026 (Almedia challenge). Written Sat 28 Nov, ~13:30 Berlin.

## TL;DR
**Build "Plus One": fill the empty seat in a group activity tonight.** Start with **pub-quiz teams missing a player** (and pickup sports as the second vertical). Groups post "we need 1 more"; solo people who want in get matched. It's the only idea where both sides already exist in Berlin, are reachable through Meetup/Reddit/your own chats, and **actually meet before Sunday 14:00** (quizzes run Sat night, pickup football / padel run Sun morning). It fits your interests (quizzes, sports, games, music rounds) and lets you show off your edge: a **contextual bandit that picks which player to suggest to which team** (team gaps in sport/music/history × player strengths), plus a clean experiment story for the pitch.

Runner-up with the biggest upside: **grassroots brand sampling** (small FMCG/D2C brands ↔ amateur sports clubs). It's Almedia's business model moved offline, and it's your partner's home turf, but getting brands to say yes by Sunday is the risk.

---

## 1. What the judges care about (Almedia context)
- **Almedia / Freecash (Berlin):** a rewarded user-acquisition (UA) platform. Advertisers (mostly mobile games, more and more fintech, shopping and subscription apps) pay per completed action (install, reach level X, open account, deposit). Freecash passes part of that payment to the user as cash or crypto and keeps a margin. Reported: **$500M+ paid out to users and close to a $1B annual revenue run rate** ([PPC Land](https://ppc.land/freecash-passes-500m-in-user-payouts-as-almedia-nears-1bn-run-rate/), [Pulse 2.0](https://pulse2.com/freecash-surpasses-500-million-in-user-payouts-and-reaches-1-billion-annual-revenue-run-rate/)).
- **Freecash is itself a two-sided marketplace:** advertisers on one side, users who complete offers on the other. Their core skills are matching (which offer for which user), pricing per action and fighting fraud. **Your bandit and causal-inference story speaks their language**; say it explicitly in the pitch.
- **Rewarded UA is moving past gaming into finance.** Fintech, neobanks, investing and insurance apps are buying rewarded installs because a deep-funnel action (account opened, first deposit) is worth a lot ([Gamelight](https://www.gamelight.io/post/rewarded-ua-is-redefining-financial-app-growth-in-2025), [MAF](https://maf.ad/en/blog/fintech-apps-and-offerwalls/), [Singular](https://www.singular.net/blog/rewarded-user-acquisition/)). The catch is fraud: AppsFlyer flagged nearly **1 in 2 investment-app installs in Western Europe as fraud** ([AppsFlyer](https://www.appsflyer.com/resources/reports/finance-marketers-europe-report/)). Proving incrementality (did the reward cause a real user?) is an open problem, and that's exactly causal inference.
- **Rule to keep in mind:** *"No paying or rewarding people to sign up or use your product."* So you can't use a Freecash-style reward to get your own first users this weekend. Any idea whose growth depends on a discount or reward for using it (travel quiz, restaurant game) carries rule risk.
- **What gets judged:** real matches from people outside the hackathon, a product that works for both sides, a believable business, and what you learned. A small number of real matches with a clean story beats a big number.

## 2. How each idea was scored
| Criterion | Question |
|---|---|
| **Market** | Saturated (strong incumbents) or blue ocean? |
| **24h feasibility** | Can you reach both sides from your network and get a real match before Sun 14:00? |
| **Skill fit** | Does it use experimentation, economics, modelling, bandits (you) and rev ops, sports analytics, FMCG (partner)? |
| **Opportunity** | Is it a credible startup: frequency, willingness to pay, room to grow? |

Scale: ●●● high, ●●○ medium, ●○○ low.

## 3. Your ideas, assessed

| Idea | Market | 24h feasibility | Skill fit | Opportunity | Verdict |
|---|---|---|---|---|---|
| **Sports** (players ↔ games/teams) | Partly saturated: Playtomic (padel courts), SpielerPlus (team admin), Meetup groups. **"Fill the last spot with a player at the right level" is still open.** | ●●● Sunday-morning games are happening | ●●● partner's sports analytics; skill ratings | ●●○ | **Strong.** Becomes new idea B |
| **Faith & church** | Blue ocean: church admin tools exist, but nothing matches needs to helpers or musicians across churches | ●●○ only if you're in a congregation; Sunday-morning timing is perfect | ●○○ | ●○○ small and hard to monetize | Works as a **niche wedge** → new idea D |
| **Books** (swap/sell) | Saturated: Vinted, Momox, Tauschticket, BookCrossing, little free libraries | ●●○ | ●○○ | ●○○ low value per item | Skip |
| **Quizzes / general knowledge** | **Blue ocean** for "solo player ↔ team missing a member". Quiz apps exist, but nobody matches people to live quiz teams | ●●● Berlin has many weekly English and German pub quizzes, including Saturday nights | ●●● matching on knowledge profiles is a natural bandit | ●●○ venues want full tables | **Top pick** → new idea A |
| **Music production** (producers ↔ vocalists/mixers) | Saturated online: SoundBetter, Fiverr, BandLab, Vampr | ●●○ | ●○○ | ●●○ | Skip, unless it's a narrow local niche |
| **Games: chess, board games** | Online chess is saturated (Chess.com, Lichess). **Local "host with a game shelf ↔ players" is open** (Meetup, BGG forums only) | ●●● game nights are easy to run on Sat/Sun | ●●○ | ●○○ low willingness to pay | Good as a **vertical inside Plus One** → idea E |
| **Social activities / groups** | Saturated: Meetup, Timeleft (dinners with strangers), Bumble BFF, Spontacts | ●●● | ●●○ | ●●○ but you'd be up against funded players | Only with a sharp niche (that's what Plus One is) |
| **High-end kids' clothes / toys rental** | Medium: Vinted (after Mamikreisel), Kilenda (rental), toysReLOVED. **P2P rental of premium items between parents** is less crowded | ●●○ parent WhatsApp groups exist, but hand-over logistics and trust take time | ●○○ | ●●○ real pain (kids outgrow stuff), but ops-heavy | Decent real startup, weak hackathon fit |
| **Tool / equipment rental** | **Known graveyard:** Peerby, Fat Llama, Leihbar, Leila Berlin. Used rarely, cheap to buy, trust problems | ●○○ demand is rare at any given moment | ●○○ | ●○○ | Skip |
| **Maintenance crew reverse auction** (lowest bid wins) | Saturated: **MyHammer does exactly this in Germany**, plus Check24 Handwerker, Helpling, TaskRabbit. Reverse auctions also push quality down | ●○○ tradespeople won't sign up in 24h | ●●○ auction design is real economics | ●○○ against incumbents | Skip |
| **"Find an artist / maker"** (custom furniture, pottery, paintings) | Medium: Etsy custom orders, Artfinder, Instagram DMs | ●●○ makers are reachable; buyers commit slowly | ●○○ | ●●○ high ticket, low frequency | Possible, but matches arrive slowly |
| **"Find an engineer"** (short-term web/deck/UX freelancers) | Saturated: Upwork, Fiverr, Malt, Contra, Toptal | ●●● freelancers in your network | ●○○ | ●○○ hard to stand out | Easy to launch, weak pitch |
| **Rewarded UA beyond gaming** (fintech, health, banking) | Fast-growing, but **owned by Almedia, adjoe, Mistplay, Gamelight**. You'd be pitching their own business back to them | ●○○ you can't sign up real advertisers in 24h, and rewarding users breaks the rules | ●●● incrementality = causal inference | ●●● | **Use the insight, not the idea.** Fold "performance-based, measured lift" into idea C |
| **Travel quiz for discounts** (30 s, 10 questions) | Blue-ish, but it's a promotion mechanic, not a two-sided market, until travel suppliers join | ●○○ hostels and tour operators won't join by Sunday; a discount reward is rule-risky | ●●○ | ●●○ | Skip for this weekend |
| **Restaurant gamification** | Next to Too Good To Go, TheFork deals, loyalty apps | ●○○ restaurants are busy on Saturday night; discounts are rule-risky | ●●○ off-peak pricing | ●●○ | Skip for this weekend |

**Pattern:** the ideas that fail the 24h test are the ones where one side is a **business that's slow to say yes** (tradespeople, restaurants, travel suppliers, advertisers) or where **demand is rare** (tools). The ones that pass have **individuals on both sides and an event on the calendar this weekend**.

## 4. Five new ideas

### A. Plus One: quiz teams ↔ solo players ⭐ top pick
- **Problem:** Pub-quiz teams often turn up a person short or have a blind spot (sports, music, 90s TV). Newcomers to Berlin love quizzes but have no team. Today this happens through awkward Meetup posts and "anyone need a player?" shouts at the bar.
- **Supply:** teams posting "we need 1 to 2 people for Quiz X tonight, we're weak on music". **Demand:** solo players with a 5-question knowledge profile (strong categories, language, vibe: casual or competitive).
- **Match:** the team accepts a player for a specific quiz night. Easy to verify (photo at the table, message from the team captain).
- **Your edge:** a **contextual bandit** picks which players to show each team (context: team gaps, quiz type, language; reward: accepted, then "would play again"). A mini-quiz at signup gives a cheap knowledge profile. Partner's rev ops: venue pipeline and pricing.
- **First users this weekend:** your own friends who quiz; Berlin pub-quiz Meetup groups and expat Facebook groups; r/berlin, but read the rules first; quizmasters (one quizmaster reaches every team in the room). **Go to a quiz tonight** and hand out the link at the venue.
- **Money:** venues pay per filled seat or for featured quiz listings (they want full tables). Freemium "Pro team" for leagues. Later, B2B for corporate team-building quizzes.
- **Growth story:** quiz is the wedge. The same "fill the empty seat" engine works for pickup sports (B), board-game nights (E), band subs (D), and padel doubles. That's the pitch: **a matching layer for incomplete groups.**
- **Risks:** small TAM if it stays quiz-only (answer: the multi-vertical story). It's Saturday afternoon, so tonight's quizzes are the deadline for the first matches.

### B. Balanced pickup sports with skill ratings
- **Problem:** 5-a-side football, volleyball, basketball and padel groups lose players last minute, and mixed-level games are no fun.
- **Supply:** organisers with open spots. **Demand:** players with a self-assessed rating that gets updated after each game (Elo / TrueSkill from organiser feedback).
- **Match:** a player is confirmed into a specific game.
- **Your edge:** partner's sports analytics → ratings and team balancing. Your modelling → a "fairness" score per game and matching to improve it.
- **First users:** your own football/padel group chats, company sports groups, Berlin Sunday-league WhatsApps. Sunday-morning games fall before the deadline.
- **Money:** small booking fee per spot, court and venue partnerships, club subscriptions.
- **Market:** partly saturated (Playtomic owns padel courts), so ratings and balance have to be the reason to switch. Best as the **second vertical of Plus One.**

### C. Grassroots brand sampling: FMCG/D2C brands ↔ amateur sports clubs
- **Problem:** small food and drink brands (protein bars, kombucha, energy drinks) want trial with the right people, and sampling at events is costly and impossible to measure. Amateur clubs need kit, drinks and small sponsorship money, and nobody finds them.
- **Supply:** clubs and teams listing a profile (sport, members, age range, matches per month). **Demand:** brands posting a "sampling drop" (product boxes in exchange for distribution plus a short feedback survey).
- **Match:** a brand and a club agree on a drop.
- **Your edge:** this is **rewarded UA moved offline**: a performance-based brand budget, routed to the audience that fits best, with **measured lift** (randomise which clubs get the drop first, track discount-code redemptions = clean causal estimate). Partner's FMCG + rev ops + sports background is a perfect fit. Almedia judges will recognise the model straight away.
- **First users:** partner's FMCG contacts and Berlin D2C founders on LinkedIn (one-to-one, not mass DMs); clubs from your own teams.
- **Money:** take rate on sponsorship, or a fee per box delivered; premium "lift report".
- **Market:** **blue ocean in Germany** at the grassroots level (sponsorship platforms focus on events and influencers).
- **Risk:** brands may not commit by Sunday 14:00. Ask for something small ("send 20 samples to one team"); a signed intent from even 1 to 2 brands counts.

### D. Sunday sub: churches ↔ worship musicians
- **Problem:** many churches struggle every week to find a pianist, guitarist or sound tech for Sunday service. Musicians who'd happily play are in other congregations or music schools.
- **Supply:** musicians (instrument, style, availability). **Demand:** churches posting "need a keys player Sun 10:00".
- **Match:** a musician plays a service. **Sunday morning falls right before the deadline.**
- **Fit:** faith + music interests. Light on your quant skills.
- **Money:** small subscription for churches; musicians often get a fee, which you'd take a cut of later.
- **Market:** blue ocean, but small, and **only works if you have church contacts**. A great second story, a risky main bet.

### E. Game-night hosts ↔ players (board games, chess)
- **Problem:** people with big game collections want new players; people want to try new games without buying them. Cafés only partly solve this.
- **Supply:** hosts (home or café, game list, seats). **Demand:** players.
- **Match:** a player books a seat at a game night.
- **Fit:** games interest; recommendations on game taste.
- **Money:** host fees, café partnerships, publisher sponsorship (publishers pay for "play-test nights", which echoes Almedia's game advertisers).
- **Market:** blue-ish locally, low willingness to pay. Best as **a vertical inside Plus One.**

*Honourable mention:* **"Test Doctor"**: startups ↔ experimentation/causal-inference experts for a 30-minute A/B-test review. A perfect skill fit and easy supply from your network, but founders are slow to book and Clarity.fm / GrowthMentor exist.

## 5. Final ranking (feasibility × opportunity)

| # | Idea | Feasibility (24h) | Opportunity | Why here |
|---|---|---|---|---|
| **1** | **Plus One: quiz teams ↔ players** (A), pitched as an "incomplete groups" platform | ●●● | ●●○ | Events tonight; both sides are individuals you can reach; blue ocean; your bandit edge shows clearly; easy to verify matches. |
| **2** | **Balanced pickup sports** (B), the second vertical of #1 | ●●● | ●●○ | Sunday-morning games; partner's sports analytics; a little more crowded. Run it in parallel with #1 using the same codebase. |
| **3** | **Grassroots brand sampling** (C) | ●●○ | ●●● | Biggest upside and the strongest Almedia story (performance budget plus measured lift), but brands committing by Sunday is uncertain. |
| 4 | Sunday sub: worship musicians (D) | ●●○ | ●○○ | Perfect timing and blue ocean, but depends on church contacts and is small. |
| 5 | Game-night hosts (E) | ●●● | ●○○ | Easy to launch, hard to make money. Fold it into #1. |
| 6 | P2P premium kids' clothes/toys rental | ●●○ | ●●○ | Real pain and a real market, but logistics and trust make weekend matches slow. |
| 7 | Find an engineer (short-term freelancers) | ●●● | ●○○ | Matches are easy; the pitch against Upwork/Malt/Contra is weak. |
| 8 | Find an artist/maker | ●●○ | ●●○ | Buyers decide slowly; one commission by Sunday is possible but not likely. |
| 9 | Social activities / groups (generic) | ●●● | ●○○ | Crowded unless you narrow it, and narrowing it gives you #1. |
| 10 | Restaurant gamification | ●○○ | ●●○ | Restaurants won't join by Sunday; discounts are rule-risky. |
| 11 | Rewarded UA for fintech/health | ●○○ | ●●● | Great market, but it's Almedia's own business; no advertisers in 24h; rewards break the rules. Use the insight in #3. |
| 12 | Music production collab | ●●○ | ●○○ | Crowded online. |
| 13 | Travel quiz discounts | ●○○ | ●●○ | No suppliers by Sunday; it's a promotion, not a marketplace. |
| 14 | Maintenance reverse auction | ●○○ | ●○○ | MyHammer already does this; tradespeople are slow to onboard. |
| 15 | Tool/equipment rental | ●○○ | ●○○ | A well-documented graveyard: demand is too rare. |
| 16 | Books | ●●○ | ●○○ | Saturated, low value. |

## 6. If you pick #1, the next 3 hours
1. **13:30–14:30** List tonight's and tomorrow's Berlin quizzes (venue, time, language) and Sunday pickup games from your own chats. These are your "events".
2. **14:30–17:00** Build a minimal app: a team posts a need → a player signs up with a 5-question profile → the team accepts → both get an email with venue and time (Supabase + Resend + Vercel). One link per channel (UTM) for the submission.
3. **In parallel:** message quizmasters and team captains one by one; post in groups whose rules allow it; go to a quiz tonight in person.
4. **Sunday morning:** sports vertical with your football/padel chats; collect a one-line review from each match; do the bandit/experiment slide (even a simple A/B of profile layouts with n≈30 is a credible "what we learned").

## Sources
- [Freecash passes $500M in payouts as Almedia nears $1B run rate (PPC Land)](https://ppc.land/freecash-passes-500m-in-user-payouts-as-almedia-nears-1bn-run-rate/)
- [Freecash surpasses $500M payouts, $1B run rate (Pulse 2.0)](https://pulse2.com/freecash-surpasses-500-million-in-user-payouts-and-reaches-1-billion-annual-revenue-run-rate/)
- [How Almedia is riding the rewarded play trend (PocketGamer.biz)](https://www.pocketgamer.biz/how-almedia-is-riding-the-rewarded-play-trend)
- [Almedia VP Product on data-driven rewarded UA (PocketGamer.biz)](https://www.pocketgamer.biz/beyond-the-initial-engagement-almedia-vp-of-product-on-data-driven-rewarded-ua)
- [Rewarded user acquisition explained (Singular)](https://www.singular.net/blog/rewarded-user-acquisition/)
- [Rewarded UA is redefining financial app growth (Gamelight)](https://www.gamelight.io/post/rewarded-ua-is-redefining-financial-app-growth-in-2025)
- [Fintech apps and offerwalls (MAF)](https://maf.ad/en/blog/fintech-apps-and-offerwalls/)
- [Finance marketers Europe report: fraud in investment-app installs (AppsFlyer)](https://www.appsflyer.com/resources/reports/finance-marketers-europe-report/)
- [toysReLOVED, second-hand toys (Startbase)](https://www.startbase.com/portraits/toysreloved-wie-zwei-gruender-mit-ki-den-secondhand-markt-fuer-spielzeug-neu-erfinden/)

*Competitor names in the tables come from general market knowledge, not a fresh check this weekend. Confirm any you put in the pitch.*
