---
name: Mecenas Curatorial
colors:
  surface: '#fff8f6'
  surface-dim: '#dfd9d7'
  surface-bright: '#fff8f6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f9f2f0'
  surface-container: '#f3edea'
  surface-container-high: '#ede7e5'
  surface-container-highest: '#e7e1df'
  on-surface: '#1d1b1a'
  on-surface-variant: '#57423c'
  inverse-surface: '#32302f'
  inverse-on-surface: '#f6efed'
  outline: '#8a726b'
  outline-variant: '#dec0b8'
  surface-tint: '#a33e1e'
  primary: '#983616'
  on-primary: '#ffffff'
  primary-container: '#b84d2c'
  on-primary-container: '#ffefeb'
  inverse-primary: '#ffb59f'
  secondary: '#625d5a'
  on-secondary: '#ffffff'
  secondary-container: '#e9e1dc'
  on-secondary-container: '#686360'
  tertiary: '#58564d'
  on-tertiary: '#ffffff'
  tertiary-container: '#716e65'
  on-tertiary-container: '#f7f1e6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbd1'
  primary-fixed-dim: '#ffb59f'
  on-primary-fixed: '#3a0a00'
  on-primary-fixed-variant: '#832707'
  secondary-fixed: '#e9e1dc'
  secondary-fixed-dim: '#ccc5c1'
  on-secondary-fixed: '#1e1b18'
  on-secondary-fixed-variant: '#4a4643'
  tertiary-fixed: '#e7e2d7'
  tertiary-fixed-dim: '#cbc6bb'
  on-tertiary-fixed: '#1d1c15'
  on-tertiary-fixed-variant: '#49473f'
  background: '#fff8f6'
  on-background: '#1d1b1a'
  surface-variant: '#e7e1df'
typography:
  display-lg:
    fontFamily: Newsreader
    fontSize: 56px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Newsreader
    fontSize: 36px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Newsreader
    fontSize: 40px
    fontWeight: '400'
    lineHeight: 48px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Newsreader
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Newsreader
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Newsreader
    fontSize: 22px
    fontWeight: '500'
    lineHeight: 30px
    letterSpacing: 0em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.06em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.08em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  gutter-desktop: 2.5rem
  margin: 2rem
  margin-mobile: 1.25rem
  margin-desktop: 4rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.75rem
  space-xl: 3rem
---

## Brand & Style

This design system embodies the ethos of a high-end, contemporary art institute and private collector salon. It serves an audience of discerning art patrons, independent curators, and multidisciplinary artists who require an environment that confers museum-grade legitimacy upon original commissions.

The visual direction draws on **Minimalism** married with **Curatorial Modernism**. The interface recedes entirely, behaving like pure gallery architecture: expansive off-white planes, meticulous typographic calibration, deliberate stillness, and razor-sharp structural framing. The emotional tone must feel calm, authoritative, prestigious, and unhurried—letting commissioned works and artist portfolios command primary visual weight without UI competition.

## Colors

The palette references classical architectural materials: raw linen, alabaster plaster, warm limestone, charcoal ink, and fired terracotta pigment.

- **Primary (`#B84D2C`):** Fired Vermilion / Warm Terracotta. Used with strict restraint for pivotal actions, confirmation states, live commission triggers, and selective text links. It is never used for broad surface fills.
- **Secondary (`#3C3835`):** Muted Raw Umber / Deep Slate. Governs metadata, caption typography, subheadings, and secondary interaction borders.
- **Tertiary (`#DFDACF`):** Stonework Mortar. Applied to hairline borders, structural frame lines, and delicate spatial separators.
- **Neutral (`#1A1817`):** Gallery Charcoal. Replaces pure black to deliver maximum editorial legibility without clinical harshness.
- **Canvas & Surface Tier:**
  - Base Background: `#FBF9F5` (Warm Alabaster)
  - Card & Modal Surface: `#FFFFFF` (Crisp Exhibition White)
  - Secondary Recessed Surface: `#F5F2EB` (Sun-bleached Sand)
  - Subtle Border Accent: `#E8E4DC` (Chalk Gesso)

## Typography

Typography establishes an exhibition catalog hierarchy. Headings set in Newsreader bring literary cadence, subtle editorial serifs, and high-culture gravitas. Text set in Plus Jakarta Sans balances this with contemporary clarity, open apertures, and crisp readability at dense commissioning scales.

Headlines should favor sentence case and natural editorial line lengths (rarely exceeding 65 characters). Display sizes use optical sizing where possible to maintain sharp, hairline contrast in display numerals and titles. Label tokens are spaced with deliberate tracking (`0.06em` to `0.08em`) when set in all-caps for exhibition categorization and pricing tags.

## Layout & Spacing

The layout is structured around an editorial 12-column responsive fluid grid anchored by expansive, museum-grade negative margins.

- **Breakpoints:**
  - Mobile: `< 768px` (4-column layout, `margin-mobile: 1.25rem`, `gutter-mobile: 1rem`)
  - Tablet: `768px - 1199px` (8-column layout, `margin: 2rem`, `gutter: 1.5rem`)
  - Desktop: `≥ 1200px` (12-column layout, max-width container `1440px`, `margin-desktop: 4rem`, `gutter-desktop: 2.5rem`)

Elements must never feel compressed. Art presentation areas employ asymmetrical layouts: 7-column feature views paired with 5-column commissioning dossiers. Vertical rhythm is strictly maintained through multiples of `0.25rem`, favoring wide vertical section separations (`space-xl` or larger) to allow user contemplation between artworks.

## Elevation & Depth

Visual depth is achieved through delicate surface containment and microscopic ambient lighting rather than heavy layered drop shadows. The goal is to mimic light hitting a smooth plaster gallery wall.

- **Level 0 (Flat Exhibition Plane):** `#FBF9F5` base canvas with `1px` borders in `#E8E4DC`. No shadow.
- **Level 1 (Artwork Tiles & Standard Cards):** Crisp `#FFFFFF` surface resting on `#FBF9F5`, framed with a `1px` outline of `#E8E4DC`. Ambient micro-shadow: `0 2px 8px -2px rgba(26, 24, 23, 0.04), 0 1px 3px 0 rgba(26, 24, 23, 0.02)`.
- **Level 2 (Hovered Artwork & Floating Menus):** Subtle lift using an expanded warm umber diffusion: `0 12px 28px -6px rgba(26, 24, 23, 0.07), 0 4px 10px -2px rgba(26, 24, 23, 0.03)`, border transition to `#DFDACF`.
- **Level 3 (Modal Portfolios & Commission Drawers):** `0 24px 48px -12px rgba(26, 24, 23, 0.12)`. Backdrops feature a soft alabaster frost (`#FBF9F5` at 85% opacity with `12px` backdrop blur).

## Shapes

The design system implements a roundedness value of `2`, creating a refined architectural softening rather than toy-like geometry. 

- Micro-elements (input fields, tags, secondary buttons) utilize `0.5rem` (`rounded-md`).
- Primary artwork cards and surface containers utilize `1rem` (`rounded-lg`) or `1.5rem` (`rounded-xl`).
- Floating gallery navigation bars and pill pills utilize full circular radiuses (`9999px`).
- Artwork previews preserve natural rectangular aspect ratios without aggressive cropping; corner radiuses on the images themselves match the `rounded-lg` containers with clean `overflow-hidden` nesting.

## Components

### Buttons
- **Primary:** Background `#B84D2C`, text `#FFFFFF`, radius `0.5rem`, padding `0.75rem 1.5rem`. Typography `label-lg`. On hover: transition to `#A04224` with no translation jump.
- **Secondary / Curatorial:** Background transparent, border `1px solid #DFDACF`, text `#1A1817`. On hover: background `#F5F2EB`, border `#3C3835`.
- **Ghost:** Transparent background, text `#3C3835`. On hover: text `#1A1817`, background `#E8E4DC` at 50% opacity.

### Chips & Taxonomy Badges
- Background `#FFFFFF`, border `1px solid #E8E4DC`, text `#3C3835`, radius `9999px`.
- Padding `0.25rem 0.75rem`. Typography `label-md`. 
- Active or selected state: background `#1A1817`, text `#FFFFFF`, border `#1A1817`.

### Cards (Artwork & Artist Profiles)
- Background `#FFFFFF`, border `1px solid #E8E4DC`, radius `1rem` (`rounded-lg`).
- Internal content padding `1.25rem`. Art imagery fills edge-to-edge across the top with a bottom content partition.
- Price and commissioning status set in `label-md` uppercase. Artist name in `Newsreader` (`headline-sm`).

### Input Fields & Commission Forms
- Background `#FFFFFF`, border `1px solid #DFDACF`, radius `0.5rem`, padding `0.875rem 1rem`. Text `#1A1817`.
- Focus state: border `1px solid #B84D2C` with an outline ring of `2px solid rgba(184, 77, 44, 0.15)`.
- Helper text in `#3C3835`, sized at `body-sm`.

### Checkboxes & Radio Selectors
- Custom square box (`checkbox`) or circular ring (`radio`) sized `1.125rem`. Border `1.5px solid #DFDACF`, background `#FFFFFF`.
- Checked state: background `#B84D2C`, border `#B84D2C` with an internal white vector checkmark or centered dot.

### Commission Milestone Timeline
- Bespoke element: A delicate vertical hairline in `#DFDACF` with `#F5F2EB` node wells. Active milestone steps highlight in `#B84D2C` with corresponding date and deliverable details styled in `body-sm`.