# Context: Mecenas, an art and design commission marketplace

Date: 2026-11-28 · Owner: Dylan · Purpose: shared product context for writing the Google Stitch prompt and for building the site.

## 1. What we are building
**Name: Mecenas** (Spanish for "patron", after Maecenas, the Roman patron of the arts). Buyers become patrons of the artists they commission. Based in Berlin.

A two-sided marketplace where **consumers commission art and design pieces from artists**. Artists (suppliers) show a portfolio; consumers browse, search or brief what they want; the two agree a commission through the platform.

| Side | Who | What they want |
|---|---|---|
| **Supply** | Artists and makers: painters, photographers, embroiderers, illustrators, designers, etc. | Be found by the right buyers, show their work, get commissions without chasing clients |
| **Demand** | Consumers looking for an original or custom piece (gifts, home, personal projects) | Find an artist whose style fits, or describe something new and get it made |

**A match** = a consumer and an artist agree a commission (brief accepted by the artist) through the platform.

## 2. Core capabilities

### 2.1 Accounts and security (both sides)
- Sign-up and login for both artists and consumers, with each account marked as supply or demand.
- Identity and security verification on both sides. **Vonage integration comes later** (e.g. phone verification / 2FA). Design must leave room for a verification step and a "verified" badge.

### 2.2 Artist portfolio
- Each artist has a portfolio page: pieces with images, title, medium, size, price or price range, and whether similar commissions are accepted.
- Artists can add, edit and organise their pieces.

### 2.3 Discovery: browse, navigate, search
- **Browse by category:** Paintings, Photographs, Embroidery, and further categories (e.g. Illustration, Ceramics, Prints, Digital design). The list must be easy to extend.
- **Browse by artist:** an artist directory with each artist's style, categories and sample work.
- **Search:** a prominent search bar that accepts **text and voice prompts** (e.g. "a watercolour of my dog in a Berlin street"), with search optimisation so plain-language descriptions return relevant artists and pieces.
- **Manual scrolling:** consumers can also simply scroll through categories and artists without searching.

### 2.4 Anonymity and in-platform messaging
- **Artist and consumer stay anonymous to each other.** No real names, emails or phone numbers are shown; each side sees a display name or alias.
- They can **talk through platform messaging** (conversation per commission or enquiry), so details are discussed without sharing contact information.

### 2.5 AI-assisted commission brief
- If the portfolio doesn't have what the consumer wants, they can **create a visual brief**: describe the idea and the platform generates a reference image using a **Google Gemini / Stitch integration**.
- The generated visual plus the written description becomes the brief sent to one or more artists.
- **Gradium voice-to-text** for spoken briefs comes later. Design must include a microphone option on the brief and search inputs.

### 2.6 Matching model
- An algorithm recommends artists a consumer is likely to like, based on what they search, view, save and brief.
- Shown as "Recommended for you" / "Artists who match your brief".

### 2.7 Promoted artists ("push")
- Artists can **pay to be pushed** (prioritised in search, category pages and recommendations).
- Artists who **sell regularly are pushed organically**.
- Promoted placements should be clearly but subtly labelled (e.g. "Featured").

## 3. Business model
| Mechanism | How it works |
|---|---|
| **Consumer margin** | Artist sets their price; the platform adds **a % on top** as our margin. |
| **Paid promotion** | An artist who chooses to be pushed gives up **a % of their asking price** as payment for promotion. |
| **Organic push** | Artists who sell regularly get more visibility at no cost (rewards quality and reliability). |
| **Loyalty discount** | Consumers who buy regularly get discounts, funded by **reducing our share** of the deal. |

Percentages are to be set; they are not needed for the design.

## 4. Design direction
- **Feel: light.** Bright, airy, plenty of white space, so the artwork is the focus. Gallery-like, not cluttered.
- **Search first:** the search bar (text + mic) is the main element on the home page.
- **Easy browsing:** categories and artists visible and scrollable from the home page.
- Mobile-first and responsive.
- Exact visual output (colours, type, layout) will be set by Dylan when prompting Stitch.

### Screens to cover
1. **Home:** search bar (text + voice), category strip, featured and recommended artists, how it works for both sides.
2. **Category page:** grid of pieces and artists in a category, with filters.
3. **Artist directory:** browse by artist.
4. **Artist portfolio page:** pieces, style, categories, verified badge, "Message" and "Request a commission".
5. **Piece detail:** images, details, price, artist (alias), request/enquire.
6. **Create a brief:** text or voice description → AI-generated visual → send to artists.
7. **Messages:** anonymous conversation between consumer and artist, per commission.
8. **Sign up / log in:** choose artist or consumer; verification step.
9. **Artist dashboard:** manage portfolio, incoming briefs and requests, promotion option.

## 5. Weekend scope vs later
| This weekend | Later |
|---|---|
| Portfolios, categories, artist browsing, text search | Vonage verification |
| Brief creation (text), artist accepts → match | Gradium voice-to-text |
| In-platform messaging with aliases | Gemini/Stitch image generation in the brief (if not done this weekend) |
| Simple recommendations | Full matching model, paid push, loyalty discounts |
| No payments: margin and promotion are shown in the pitch | Payment handling |

## 6. Constraints and open points
- **Challenge rules:** no holding money this weekend, no rewarding people for signing up, a privacy note at sign-up, everything built this weekend.
- **Anonymity vs agreeing a deal:** this weekend, the match is the agreed brief. How payment and delivery work while both sides stay anonymous is a later decision (it requires the platform to handle payment, which the rules rule out for now).
- **Loyalty discounts** must reward purchases, not sign-ups.
- Labelling of paid promotion must be clear to consumers.
