---
name: Mecenas Editorial Curatorial
colors:
  surface: '#f9f9f7'
  surface-dim: '#dadad8'
  surface-bright: '#f9f9f7'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f4f2'
  surface-container: '#eeeeec'
  surface-container-high: '#e8e8e6'
  surface-container-highest: '#e2e3e1'
  on-surface: '#1a1c1b'
  on-surface-variant: '#444840'
  inverse-surface: '#2f3130'
  inverse-on-surface: '#f1f1ef'
  outline: '#75786f'
  outline-variant: '#c4c8bd'
  surface-tint: '#516444'
  primary: '#334528'
  on-primary: '#ffffff'
  primary-container: '#4a5d3e'
  on-primary-container: '#bfd5ae'
  inverse-primary: '#b7cda7'
  secondary: '#6b5c48'
  on-secondary: '#ffffff'
  secondary-container: '#f5dfc5'
  on-secondary-container: '#72624d'
  tertiary: '#3a4336'
  on-tertiary: '#ffffff'
  tertiary-container: '#515a4d'
  on-tertiary-container: '#c8d1c0'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d3e9c1'
  primary-fixed-dim: '#b7cda7'
  on-primary-fixed: '#0f2007'
  on-primary-fixed-variant: '#3a4c2e'
  secondary-fixed: '#f5dfc5'
  secondary-fixed-dim: '#d8c3aa'
  on-secondary-fixed: '#241a0a'
  on-secondary-fixed-variant: '#524531'
  tertiary-fixed: '#dce5d5'
  tertiary-fixed-dim: '#c0c9b9'
  on-tertiary-fixed: '#161e13'
  on-tertiary-fixed-variant: '#41493d'
  background: '#f9f9f7'
  on-background: '#1a1c1b'
  surface-variant: '#e2e3e1'
typography:
  display-lg:
    fontFamily: Newsreader
    fontSize: 56px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Newsreader
    fontSize: 38px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Newsreader
    fontSize: 36px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Newsreader
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Newsreader
    fontSize: 26px
    fontWeight: '500'
    lineHeight: 34px
  headline-sm:
    fontFamily: Newsreader
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  body-lg:
    fontFamily: Manrope
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Manrope
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-md:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.06em
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.08em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.75rem
  space-xl: 3rem
---

## Brand & Style

This design system establishes a refined curatorial atmosphere tailored for digital patrons, cultural archivists, galleries, and high-caliber creators. It shifts away from stark digital white toward warm, mineral-tinted grey substrates and quiet botanical depths. The aesthetic fuses archival literary authority with austere mid-century European modernism.

### Design Persona & Pillars
- **Curatorial Dignity:** Prioritize expansive negative space, deliberate typography, and high typographic hierarchy over decorative interface noise.
- **Material Restraint:** Interfaces feel printed on heavy-weight uncoated rag paper rather than backlit digital screens.
- **Deliberate Tactility:** Interactions are whisper-quiet, subtle, and measured, relying on microscopic tonal shifts and micro-borders rather than heavy dropshadows or kinetic distractions.

## Colors

The color architecture is built entirely upon earthy, mineral undertones and vegetal slate greens.

- **Primary (`#4A5D3E`):** Dried Laurel. An austere, grounded olive green functioning as the signature curatorial anchor for primary actions, selected indicators, and key display accents.
- **Secondary (`#8C7B65`):** Raw Umber / Flaxen Stone. A muted earthy parchment tone used for secondary metadata, subtle badges, timestamps, and tertiary dividers.
- **Tertiary (`#232B20`):** Deep Forest Slate. A deeply saturated, near-black evergreen slate serving as high-contrast body text, primary headings, and structural lines.
- **Neutral Surface Palette:**
  - Base Ground: `#F4F4F2` (Unbleached Vellum)
  - Surface Raised / Cards: `#EFEFED` (Limestone)
  - Surface Inset / Subdued: `#E8E8E5` (Mineral Wash)
  - Ghost Borders & Hairlines: `rgba(35, 43, 32, 0.12)`

## Typography

The typographic tension pairs the literary warmth of `Newsreader` (featuring delicate transitional serifs, italicized nuances, and scholarly weight) with the surgical geometric neutrality of `Manrope`.

- **Headlines & Editorial Titles:** Rendered exclusively in `Newsreader`. Use italic cuts sparingly for secondary emphasis, curatorial quotes, catalogue identifiers, and provenance annotations.
- **Body & Data:** Rendered in `Manrope` for effortless readability against light grey backdrops.
- **Labels & Micro-copy:** Uppercase with wide kerning (`0.06em` to `0.08em`) in `Manrope`, echoing archival catalogue tags and museum exhibition placards.

## Layout & Spacing

The layout philosophy mirrors modern print curation: structured, deliberate, and grounded by a responsive 12-column grid system.

- **Desktop (1200px+):** 12-column grid with `3rem` margins and `1.5rem` gutters. Maximum content container capped at `1440px` for wide displays.
- **Tablet (768px - 1199px):** 8-column grid with `2rem` margins and `1.25rem` gutters.
- **Mobile (Below 768px):** 4-column grid with `1.25rem` outer margins and `1rem` gutters.

Spacing between components prioritizes rhythm over density. Always afford editorial passages and works of art ample breathing room with `space-xl` gaps to maintain visual composure.

## Elevation & Depth

This design system deliberately avoids diffuse drop shadows and heavy multi-tiered z-axis elevation. Depth is expressed through flat tonal planes and subtle structural boundary lines:

- **Surface Tiers:** Layering relies strictly on transitions between `#F4F4F2` (canvas background), `#EFEFED` (elevated panels, modals, and sheets), and `#E8E8E5` (recessed inputs, tables, and inactive containers).
- **Hairline Framing:** Crisp 1px borders colored in `rgba(35, 43, 32, 0.08)` delineate structural containers without adding visual bulk.
- **Floating Modals & Dropdowns:** In floating contexts where layering must be unmistakable, use a single flat boundary accompanied by an ambient, diffused shadow: `box-shadow: 0 12px 32px -8px rgba(35, 43, 32, 0.06)`.

## Shapes

The design system adopts a Soft aesthetic (`roundedness: 1`). Radii are kept crisp and restrained to retain the feel of physical printed folios, mat boards, and framed mountings.

- **Micro elements & inputs:** 4px (`0.25rem`) radius.
- **Cards, modular panels, and modal containers:** 8px (`0.5rem`) radius.
- **Pills / Status tags:** Full-radius pill shapes are permitted solely for dynamic taxonomy tags, status tokens, and quick-filter pills to offer geometric contrast against structural rectangular frames.

## Components

### Buttons
- **Primary:** Background `#4A5D3E`, label `#F4F4F2` in `Manrope SemiBold` (`label-md`). Hover transitions to `#3B4A31` with no elevation jump.
- **Secondary / Ghost:** Transparent background with a 1px border in `rgba(35, 43, 32, 0.2)` and text in `#232B20`. Hover yields a soft wash of `#E8E8E5`.
- **Editorial Link:** Text-only in `#4A5D3E` with an understated bottom rule positioned 4px below baseline.

### Input Fields & Controls
- **Text Inputs:** Backed by `#E8E8E5` with a 1px baseline or border in `rgba(35, 43, 32, 0.15)`. Active/focused states drop border opacity to 100% `#4A5D3E` with no glowing halo.
- **Checkboxes & Radios:** Sharp 4px square or circular outlines in `#4A5D3E`. Checked states fill with `#4A5D3E` displaying a crisp white micro-tick or center dot.

### Cards & Editorial Containers
- Built on `#EFEFED` with a 1px hairline border in `rgba(35, 43, 32, 0.08)`.
- Internal padding matches `space-lg`. Media frames inside cards feature an edge-to-edge bleed or a 12px inset with `#E8E8E5` picture mats.

### Chips & Metadata Placards
- Compact pills rendered in `#E8E8E5` with `#232B20` typography in `label-sm`.
- Selected/Active chips switch to `#4A5D3E` background with `#F4F4F2` text.

### Curatorial Dossier / Detail Row (Domain Specific)
- Horizontal data pairs for artwork or edition details: label on the left in `label-sm` (`#8C7B65`), value on the right in `body-sm` (`#232B20`), joined by a subtle dotted rule.