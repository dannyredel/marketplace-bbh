# Stitch prompt: art and design commission marketplace

Source: `design/context.md`. Paste the **main prompt** first to set the style and the home page, then add the other screens one at a time with the **screen prompts**, so every screen keeps the same design system. Brand name: **Mecenas**.

---

## Main prompt (style + home page)

```
Design a responsive, mobile-first web app for Mecenas, a marketplace where people commission original art and design pieces from independent artists (paintings, photographs, embroidery, illustration, ceramics, prints, digital design).

Overall feel: light, airy and gallery-like. Mostly white and very light warm-neutral backgrounds, generous white space, thin dividers, soft shadows, rounded corners on cards. One restrained accent colour for buttons and links. Elegant serif for headings, clean sans-serif for body text. The artwork is the hero: large images, minimal chrome, nothing cluttered.

Home page, top to bottom:
1. Header: logo "Mecenas", links "Browse", "Artists", "Create a brief", "Messages", and "Log in" / "Join". On mobile, a menu icon.
2. Hero: a large, central search bar as the main element, with placeholder "Describe what you're looking for… e.g. a watercolour of my dog in a Berlin street", a microphone icon for voice search and a search button. Short headline above it: "Find the artist for the piece you have in mind." Underneath, small suggestion chips: "Portrait from a photo", "Custom embroidery", "Wedding gift", "Abstract for my living room".
3. Category strip: horizontally scrollable cards with an image and label each: Paintings, Photographs, Embroidery, Illustration, Ceramics, Prints, Digital design, "See all".
4. "Featured artists": a horizontally scrollable row of artist cards (cover image of their work, artist alias, main category, small "Verified" badge, small "Featured" label on some).
5. "Recommended for you": a grid of artwork cards (image, title, artist alias, medium, price from €).
6. "Can't find it? Create a brief": a soft banner explaining that you can describe your idea by text or voice, get an AI-generated visual of it, and send it to matching artists. Button "Create a brief".
7. "How it works", two columns: For buyers (search or brief → chat with the artist anonymously → agree your commission). For artists (build your portfolio → receive briefs that match your style → agree the commission).
8. Footer: About, For artists, Privacy, Terms, Help. A line: "Artists and buyers stay anonymous; all conversations happen on Mecenas."
```

---

## Screen prompts (add one at a time)

### 2. Category page
```
Add a category page for "Paintings" in the same style. Title and short description at the top, the search bar (with mic) in a compact form, and filter chips: style (abstract, portrait, landscape, still life), size, price range, "accepts commissions". A toggle to view "Pieces" or "Artists". Below, a masonry grid of artwork cards (image, title, artist alias, price from €, small "Featured" label on promoted ones). Sort menu: Recommended, Newest, Price.
```

### 3. Artist directory
```
Add an artist directory page in the same style. Search by artist name or style, filter by category. A grid of artist cards: three small thumbnails of their work, alias, categories, location (city only), "Verified" badge, rating, and buttons "View portfolio" and "Message". Some cards carry a subtle "Featured" label.
```

### 4. Artist portfolio
```
Add an artist portfolio page in the same style. Top: cover image, round avatar (an artwork, not a face photo), artist alias, categories, city, "Verified" badge, short bio, and two buttons: "Request a commission" (primary) and "Message" (secondary). Tabs: Portfolio, Commissions info (turnaround time, price range, what they accept), Reviews. The Portfolio tab is a clean gallery grid of pieces. No real names, emails or phone numbers anywhere.
```

### 5. Piece detail
```
Add a piece detail page in the same style. Large image gallery on the left (stacked on mobile), details on the right: title, artist alias with "Verified" badge, medium, size, year, price, "Available" or "Commission something similar". Buttons "Request a similar commission" and "Message the artist". Below: "More from this artist" and "Similar pieces" rows.
```

### 6. Create a brief
```
Add a "Create a brief" flow in the same style, as a calm step-by-step page with a progress indicator.
Step 1 "Describe your idea": a large text area with a microphone button for voice input, plus fields for category, size, budget range and deadline.
Step 2 "See your idea": a panel showing an AI-generated reference image of the description, with buttons "Regenerate" and "Edit description", and a note "This is a reference for the artist, not the final piece".
Step 3 "Choose artists": a list of recommended matching artists with checkboxes (alias, sample work, "Verified" badge).
Step 4 "Send": a summary card and the button "Send brief".
```

### 7. Messages
```
Add a messages page in the same style. Left: list of conversations, each tied to a commission or enquiry (artwork thumbnail, other person's alias, last message, status tag: Enquiry, Brief sent, Accepted). Right: the conversation, with the brief or piece pinned at the top as a card and buttons "Accept brief" / "Decline" for the artist. A message input with attachment and microphone icons. A small notice: "You're both anonymous. Don't share personal contact details."
```

### 8. Sign up / log in
```
Add a sign-up page in the same style. First choose a role with two large cards: "I'm looking for art" and "I'm an artist". Then a short form: display name (alias, shown to others), email, password. Then a verification step with "Verify your phone number" (code input) and an explanation that verification keeps both sides safe. A clear privacy note: what we store, that real names and contact details are never shown to the other side. Also a simple log-in page.
```

### 9. Artist dashboard
```
Add an artist dashboard in the same style. Sidebar or top tabs: Overview, Portfolio, Briefs, Messages, Promotion. Overview shows cards for new briefs, active commissions and profile views this week. Portfolio has an "Add piece" button (image upload, title, category, medium, size, price) and a grid of their pieces with edit icons. Briefs lists incoming briefs with the AI reference image, budget, deadline and "Accept" / "Decline" / "Message". Promotion explains "Get featured" with a toggle and a note that regular sellers are featured automatically.
```

---

## Tips
- If a screen drifts from the style, add: "Keep exactly the same design system, colours, typography and components as the home page."
- Ask for both widths when needed: "Show this screen on mobile and on desktop."
- Placeholder artwork: ask for varied, realistic artwork images; no faces of real people.
- Export each screen (ZIP: `code.html`, `DESIGN.md`, `screen.png`) and upload to `design/stitch/` or the Drive folder.

---

## Palette fix prompt (apply Mecenas palette, remove orange)

Use when Stitch keeps its own colours. Attach the palette image if Stitch allows.

```
Apply this exact colour palette to EVERY screen in the project (home, category, artist directory, artist portfolio, piece detail, create a brief, messages, sign up / log in, artist dashboard). Replace all existing colours. Do not keep any colour that is not listed below.

COLOURS (use these hex values exactly):
- Primary (olive green) #4A5D3E: primary buttons, links, active nav items, selected chips, focus rings, progress bars, icons on buttons. Darker shade #3A4A30 for primary hover/pressed.
- Secondary (warm taupe) #8C7B65: secondary accents only: small tags, the "Featured" label, secondary progress bars, secondary icon buttons. Light tints #D9CFC1 and #F1EADF allowed for subtle backgrounds of tags.
- Tertiary (deep forest, near-black) #232B20: headings, body text, footer background, "inverted" buttons, dark icon buttons.
- Neutral (off-white) #F4F4F2: page background. Cards and inputs: #FFFFFF or #EDEDEA. Borders and dividers: #D6D6D1. Muted/secondary text: #6B6F66.
- Error / delete only: #B3261E, used ONLY for destructive actions (delete) and error messages.

REMOVE ALL ORANGE: no orange, amber, peach, coral, terracotta, rust, salmon, gold, yellow or warm-red anywhere: not in buttons, badges, links, hover states, gradients, illustrations, icons, highlights, banners, stars/ratings or placeholder graphics. Ratings stars use #4A5D3E. The "Create a brief" banner uses a #EDEDEA or very light olive (#E4E9DE) background, not a warm colour. No gradients.

TYPOGRAPHY:
- Headlines: Newsreader (serif), colour #232B20.
- Body and labels: Manrope (sans-serif), colour #232B20, muted text #6B6F66.

COMPONENTS:
- Primary button: fill #4A5D3E (or #3A4A30), white text.
- Secondary button: fill #EDEDEA, text #232B20.
- Inverted button: fill #232B20, white text.
- Outlined button: transparent, 1px border #232B20, text #232B20.
- Search bar: #EDEDEA field, 1px border #D6D6D1, grey search icon, mic icon in #4A5D3E.
- Bottom/mobile nav: light #EDEDEA bar, active item is a #4A5D3E square with a white icon, inactive icons #232B20.
- Icon buttons: #4A5D3E, #8C7B65 or #232B20 squares with white icons; #B3261E only for delete.
- Keep the light, airy, gallery-like layout, spacing and rounded cards unchanged. Only change colours and fonts.

Keep this exact design system on every screen and on any new screen you create.
```

**If Stitch still won't change it:** set the colours in Stitch's theme / design-system settings directly (Primary #4A5D3E, Secondary #8C7B65, Tertiary #232B20, Neutral #F4F4F2, fonts Newsreader + Manrope), then run the prompt above. If one screen keeps orange, select only that screen and run: "Apply the same palette as the home screen to this screen. Replace every orange, amber or warm colour with #4A5D3E or #8C7B65."
