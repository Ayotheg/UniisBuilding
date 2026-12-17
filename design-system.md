# Uni is building — Design System

> **Status:** Foundation draft (Typography & Color Palette locked in; Layout, Components & Motion to be designed fresh for our own direction).

---

## 1. Design Philosophy

Because **Uni is building** hosts products from many different universities—each with its own school identity and brand colors—the platform itself stays **calm, neutral, and monochrome-first**. The UI acts like a clean editorial gallery so student products, screenshots, and campus identities stand out without clashing.

---

## 2. Typography

### Approved Font Library
All fonts below are part of the project's approved typography palette so we can pair and refine them as we design our layout:

| Font | Category | Typical Use / Notes |
| :--- | :--- | :--- |
| **Bricolage Grotesque** | Display / Glyphs | Expressive glyphs, hero accents, stylized highlights |
| **Syne** | Display / Glyphs | Wide, architectural glyphs for oversized university marks (`FUTA`, `UNILAG`, `OAU`) & standout headings |
| **Satoshi** | Geometric Sans | Primary clean titles & section headers (used selectively) |
| **Plus Jakarta Sans** | Geometric Sans | Friendly, legible headings & product UI |
| **Geist Sans** (`Geist`) | Neo-Grotesque Sans | Crisp, developer-friendly UI & headings |
| **Geist Pixel Square** | Pixel / Display | Accent labels, badges, editorial highlights, retro-tech touches |
| **Figtree** | Humanist Sans | Clean body copy & interface text |
| **Inter** | Neutral Sans | Dense UI, tables, filters, metadata |
| **Poppins** | Geometric Sans | Display accents, bold callouts |
| **Montserrat** | Geometric Sans | All-caps labels, editorial titles |
| **KoHo** | Modern Sans | Distinctive display or editorial accents |
| **Manrope** | Geometric Sans (Numbers) | **Primary choice for numbers, stats, leaderboard counts & rankings** (`font-variant-numeric: tabular-nums`) |
| **DM Mono** | Monospace | Technical metadata, slugs, indices, code/version tags (`tabular-nums`) |

> **Performance / SEO Note:** Keeping all 12 fonts in this library is great for exploration, while in production Next.js we should only load the **2–4 fonts actually active in the UI** (via `next/font/google` and local font files for Satoshi / Geist Pixel) so page loads and Core Web Vitals stay fast.

### Active Font Pairing Direction
- **Clean Titles (`--font-title`):** `Satoshi` (used selectively for primary titles)
- **Expressive Glyphs (`--font-glyph`):** `Bricolage Grotesque` & `Syne` (university marks, standout display moments)
- **Body / UI (`--font-sans`):** `Figtree` or `Geist Sans` / `Inter`
- **Numbers / Metrics (`--font-numbers`):** `Manrope` (`tabular-nums`)
- **Mono / Indices (`--font-mono`):** `DM Mono` (`tabular-nums`)
- **Special Micro-Accents (`--font-pixel`):** `Geist Pixel Square` (sparingly for badges/tags)

---

## 3. Color Palette (Neutral & Multi-Campus Friendly)

### Canvas & Surfaces
- **Pure Surface / Elevated Card:** `#FFFFFF`
- **App Background:** `#F7F7F8`
- **Recessed Surface / Inactive Tab / Subtle Well:** `#EFEFF2` / `#ECEEF2`
- **Row / Card Hover Surface:** `#FAFAFC`
- **Dark Editorial Surface (Stories / Feature Blocks):** `#111214`

### Text / Ink
- **Primary Ink:** `#0B0C0E` / `#181A1F`
- **Secondary Body:** `#3F4450` / `#525866`
- **Muted Metadata:** `#6B7280` / `#7D8492`
- **Subtle Labels & Indices:** `#8C93A3` / `#9CA3AF`

### Borders & Hairlines
- **Primary Hairline Border:** `#E8E8EC` / `#ECEEF2`
- **Input Border:** `#E2E4E9` / `#E5E7EB`
- **Inner List Divider:** `#F0F1F4` / `#F2F3F6`

### Accents & Semantic
- **Primary Interactive Accent (Neutral-First Approach):** Near-black `#0B0C0E` for primary buttons and active pills (neutral across every university), paired with **Classic Cobalt `#1D4ED8`** (or pure monochrome `#0B0C0E`—to be finalized) for focus rings, active links, and upvoted states.
- **Positive / Live / Verified:** `#059669`
- **Destructive / Error / Sign Out:** `#C83E4D` / `#DC2626`

---

## 4. Radius & Elevation (Loose Reference Only)

> These are starting guidelines—we will tailor them as we design our own layout from scratch.

- **Inputs / Buttons / Tabs:** `12px` (`rounded-xl`)
- **Cards / Containers:** `16px` (`rounded-2xl`)
- **Modals / Sheets:** `24px` (`rounded-3xl`)
- **Pills / Avatars / Badges:** `9999px` (`rounded-full`)
- **Subtle Card Ring:** `1px solid #EFEFF2` + `0 1px 2px rgba(11, 12, 14, 0.03)`

---

## 5. Layout & Components

*To be designed fresh—intentionally not copying any previous layout.*
