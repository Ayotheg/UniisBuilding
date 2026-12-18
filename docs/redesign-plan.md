# UniBuilds — Discover & Campus Page Redesign Plan

> **Audience:** Designer + the coding model that will implement this.
> **Scope (this round):** Global app shell (top bar, desktop nav, mobile dock, icons), the **Discover** page, the **individual Campus page** (with glyph effects), and the **Footer**.
> **Out of scope (later):** Builders directory, Submit flow, Profile, Supabase Auth wiring, Supabase data.

The current reference UI works but feels generic: a thin text navbar, mixed icon styles, a plain leaderboard list, a grey "FUTA" block on the campus page and a footer that is just a line of links. The redesign should feel like a **neutral editorial gallery** that any school can sit in, with personality coming from **type and glyphs** rather than brand colors.

---

## 0. Non-negotiables for the implementer

1. **Read before coding.** This is Next.js `16.5.2` with `cacheComponents: true`. Per `AGENTS.md`, check `node_modules/next/dist/docs/` before using any API. Key gotchas:
   - Dynamic route `params` / `searchParams` are **Promises** → `const { slug } = await params`.
   - `generateStaticParams` + `generateMetadata` for `/campus/[slug]`.
   - With Cache Components, anything reading `searchParams`, cookies or headers must sit inside `<Suspense>`.
2. **JavaScript only** (`.js` / `.jsx`), no TypeScript.
3. **Tailwind v4 cascade rule:** all custom classes in `globals.css` go inside `@layer components { … }`. Unlayered CSS overrides utilities (this already broke the ice-cube layout once).
4. **Fonts are self-hosted only:** `next/font/google` (downloaded at build) or `next/font/local` from `src/fonts/`. **Never put fonts inside `src/app/`** (it crashed Turbopack).
5. **No domain anywhere in the UI.** Remove `uniisbuilding.xyz` from the footer.
6. **Brand name / wordmark:** `UniBuilds.` in Satoshi Bold, solid `#0B0C0E`, the same as the intro.
7. **Responsive across every device:** 360px phones → 768px tablets → 1024/1280px laptops → 1440px+ desktops. Nothing mobile-only.
8. Respect `prefers-reduced-motion` on every animation.

---

## 1. Design tokens to use (from `design-system.md`)

### Type roles
| Role | Font | Where |
| :--- | :--- | :--- |
| Wordmark & section titles | **Satoshi** 700 (500 for sub-titles) | `UniBuilds.`, "Campus leaderboard", "Top shipped" |
| **Glyphs** (campus marks, big numerals, footer wordmark) | **Bricolage Grotesque, variable** (`wght` 200–800, `wdth` 75–100, `opsz` 12–96) | Campus hero glyph, leaderboard school abbreviations, footer mega-glyph |
| Alternate glyph (static, extra wide) | **Syne** 800 | Optional: campus cards on `/campuses`, empty states |
| Body / UI | **Figtree** 400–600 | Everything else |
| Numbers & counts | **Manrope** 600–700, `tabular-nums` | Upvotes, product counts, ranks |
| Indices / metadata | **DM Mono** 400–500, `tabular-nums` | `01`, `02`, "#1 ranked", read time |

**Why Bricolage for the main glyph:** it's a *variable* font with width + weight + optical-size axes. We can animate those axes (thin and condensed → heavy and wide), which Syne can't do. Syne stays as the static wide alternate.

> Implementation: load Bricolage via `next/font/google` with `axes: ["wdth", "opsz"]` and **no `weight` array** (a variable font can't have both). Expose it as `--font-glyph`.

### Colors (unchanged, monochrome-first)
- Canvas `#F7F7F8` · Card `#FFFFFF` · Recessed `#EFEFF2` · Hover `#FAFAFC` · Dark editorial `#111214` · Dock `#1C1E22`
- Ink `#0B0C0E` / `#3F4450` / `#6B7280` / `#9CA3AF`
- Hairlines `#E8E8EC` / dividers `#F0F1F4`
- Accent `#1D4ED8` (active link, focus, upvoted) · Positive `#059669` · Destructive `#C83E4D`
- **Campus color rule:** a school's own color may appear **only** as a tiny 6px dot or a 2px underline on its campus page. It never fills large surfaces.

### Radius, elevation and motion
- Inputs / tabs / buttons `12px` · Cards `16px` · Sheets `24px` · Pills / avatars / dock `9999px`
- Card ring: `1px #EFEFF2` + `0 1px 2px rgba(11,12,14,.03)`
- Motion: `150ms` feedback, `5s` story progress, `34s` / `38s` opposite marquees (pause on hover)

---

## 2. Icon system (fix the mixed icons)

**Problem:** the reference mixes stroke weights, filled and outlined styles, and random colored tiles.

**Decision:** use **one** icon family, **Phosphor Icons** (`@phosphor-icons/react`):
- **Regular** weight (1.5px stroke look) everywhere by default.
- **Fill** weight **only** for the active state (dock tab, selected nav, upvoted arrow).
- Sizes: `20px` in nav and dock, `18px` inline, `16px` in metadata.
- **Category icon tiles** (product rows/cards): a `40×40` recessed `#EFEFF2` tile, `12px` radius, icon in `#3F4450`. **No rainbow tiles.** Color comes only from real product logos (`public/logos/`), shown with `object-contain` on white.

| Use | Phosphor icon |
| :--- | :--- |
| Discover | `Compass` |
| Campuses | `Buildings` |
| Submit | `PlusSquare` (dock center, emphasized) |
| Leaderboard | `ChartBar` / `Trophy` |
| Profile | `UserCircle` |
| Upvote | `ArrowFatUp` (fill when upvoted, `#1D4ED8`) |
| Finance / Education / Navigation / Commerce / Utilities / Social | `Wallet` / `GraduationCap` / `MapPin` / `Storefront` / `Wrench` / `UsersThree` |
| External / open | `ArrowUpRight` |

Icons in a single map file: `src/lib/icons.js` exports `CATEGORY_ICONS` and `NAV_ITEMS`.

---

## 3. Global app shell

### 3.1 Top bar (all breakpoints)
- Height `56px` mobile / `64px` desktop, sticky, `bg-white/80` + `backdrop-blur-xl`, bottom hairline only after scrolling (`data-scrolled`).
- **Left:** `UniBuilds.` wordmark (Satoshi 700, 18px / 20px).
- **Center (≥768px):** a **segmented pill nav** instead of underlined text links. The container is `#EFEFF2` with `12px` radius; the active item is a white pill with a card ring that slides between items (one shared absolutely-positioned element animated with `transform`, 150ms). Items: Discover · Campuses · Builders · Leaderboard.
- **Right:**
  - ≥768px: `Submit` button (black `#0B0C0E`, white text, `PlusSquare` icon) + avatar (32px).
  - <768px: avatar only.
  - Optional: a `⌘K` search trigger (icon button) on desktop.

### 3.2 Mobile floating dock (<768px only)
Keep the dark floating dock idea, but refine it:
- `#1C1E22`, height `60px`, `bottom-4`, centered, `rounded-full`, shadow from the design system.
- 5 items: Discover, Campuses, **Submit (center)**, Leaderboard, Profile.
- **Active item:** a `50×46` white squircle (`16px` radius) with a **Fill** icon in `#0B0C0E`, plus a tiny label under the icon (10px Figtree 600), shown for the active item only.
- Inactive: Regular icon, `#9CA3AF`.
- Respect the iOS safe area: `pb-[env(safe-area-inset-bottom)]`.
- The page gets `pb-28` on mobile so content never hides behind the dock.

### 3.3 Layout grid
- Container `max-w-6xl` (1152px), padding `px-4` (sm `px-6`, lg `px-8`).
- Section rhythm: `py-10` mobile / `py-16` desktop between sections.
- Section header pattern (reused): Satoshi title + Figtree muted subtitle on the left, action link on the right (`All builders →` in `#1D4ED8`). On mobile the action moves under the subtitle.

---

## 4. Discover page (`/discover`)

> `/` stays the ice-cube intro for signed-out users. Discover is the main signed-in/browse page.

Order of sections:

### 4.1 Top Stories (improve the dark carousel)
- Dark editorial card `#111214`, `24px` radius, full container width.
- **Desktop:** 2-column layout. The left side has the quote in **Satoshi 700** (28–36px, white) plus a DM Mono meta row (`TUNDE · OAU · 3 MIN READ`). The right side has the builder portrait, cropped tall, with a subtle bottom gradient.
- **Mobile:** the portrait sits as a 72px rounded square above the quote, and the quote is 22px.
- **Progress bars:** segmented, at the top; each fills over `5s`, then advances. Pause on hover/press-and-hold (Instagram-style). Prev/next arrows on desktop; swipe on touch.
- **Glyph touch:** a huge faint campus abbreviation (`OAU`) in Bricolage at 6% white opacity bleeds off the right edge behind the portrait.

### 4.2 Campus Leaderboard (upgrade from a plain list)
- Header plus a segmented toggle: `Products` / `Upvotes` (same pill component as the nav).
- **Podium row for the top 3** (≥640px: 3 cards in a row; mobile: horizontal snap scroll). Each card has:
  - A big rank numeral `01` in Bricolage (light weight, 64px, `#E8E8EC`) in the corner.
  - The school abbreviation in Bricolage 800 (`FUTA`), with the full name in Figtree muted.
  - Metric in Manrope (`6 products`), plus a trend chip (▲ green / ▼ destructive, Manrope 600 12px).
  - The #1 card gets a dark `#111214` treatment so the leader stands out.
- **Rows 4+:** a clean table card, rows `64px`. Columns: DM Mono rank · Bricolage abbreviation + muted full name (truncate) · Manrope metric + trend · `ArrowUpRight`. Hover `#FAFAFC`; the whole row links to `/campus/[slug]`.
- Final row: dashed-border CTA **"Put your campus on the map →"** linking to `/submit?newCampus=1`.

### 4.3 Top Shipped (marquee upgrade)
- Two marquee rows moving in opposite directions (`34s` / `38s`), pause on hover, edge fade masks (`mask-image: linear-gradient(...)`).
- Product chip: white card with a ring, `16px` radius, `40px` logo tile (real logo or recessed category icon) · name (Figtree 600) · `CAMPUS · Category` (12px muted) · upvote count (Manrope, `ArrowFatUp`).
- Reduced motion: becomes a static horizontal scroll row.
- Header action: `+ Submit product`.

### 4.4 Meet the Builders
- Grid: 1 column on mobile (or horizontal snap cards), 2 on tablet, 3 on desktop (≥1024px).
- Builder card:
  - Avatar 56px (`16px` radius) + `ArrowUpRight` in the top-right.
  - Name in Satoshi 700 · `FUTA · @handle` in muted text, where the campus is a small pill with the campus color dot.
  - Quote in Figtree, 2-line clamp.
  - Footer row above a divider: "Built **Campus Pay** +3 more", plus up to 3 overlapping product logo tiles.
  - Hover: lift 2px + ring darkens to `#E2E4E9` (150ms).

### 4.5 Footer (fully redesigned, see §6)

---

## 5. Campus page (`/campus/[slug]`): glyph effects

This is the signature page. Every school gets the same template; the **glyph** is what makes each one feel unique.

### 5.1 Hero glyph: "Variable Rise"
- The abbreviation (`FUTA`, `UNILAG`, `OAU`, `LAUTECH`, `UI`, `CU`) rendered in **Bricolage Grotesque variable**, **fit to container width** (see the FitGlyph component in §7). Short names like `UI` get capped at a max font-size so they don't become absurdly tall.
- **Fill:** a vertical ink gradient `#0B0C0E` from 18% → 8% → 3% opacity (text uses `background-clip: text`), plus a **fine halftone dot pattern** overlay (SVG pattern mask, 3px dots) for texture.
- **Crop:** the glyph is clipped at ~72% of its height and sits on a `#E5E7EB` hairline, so it looks like it's rising out of the page.
- **Load animation (once):** each letter animates from `wght 200, wdth 75` → `wght 800, wdth 100` with a 60ms stagger, 700ms each, `cubic-bezier(.2,.8,.2,1)`. Use CSS `font-variation-settings` transitions on per-letter `<span>`s (no JS loop).
- **Pointer proximity (desktop, hover-capable only):** letters near the cursor gain weight (`wght` up to 900) and fall back when the cursor leaves. Use one `pointermove` listener + `requestAnimationFrame`, write CSS variables (`--w`) per letter, with no React re-renders. Disable on touch and reduced motion.
- **Campus accent:** a 2px underline segment under the hairline in the school's color, 48px wide, left-aligned.

### 5.2 Identity block (below the glyph)
- Full name in **Satoshi 700** (28px mobile / 40px desktop).
- `Akure, Ondo · Technology for Self Reliance` in Figtree muted.
- Landmark/community chips as small recessed pills (`Obanla`, `South Gate`, `FUTA Techies`, `GDG FUTA`).
- **Stats strip** (right side on desktop, a 3-column grid on mobile): `#1` RANKED · `6` PRODUCTS · `759` UPVOTES. Numbers in Manrope 700 24px, labels in DM Mono 11px uppercase `#8C93A3`.
- Top row: `← All campuses` (ghost) on the left, black **Submit to FUTA** button on the right (on mobile it becomes a full-width sticky button above the dock).

### 5.3 Category filter
- Horizontally scrollable pill row: `All 6 · Finance 2 · Education 1 · …`. The active pill is black with white text, and counts are in Manrope.
- Filtering uses the URL `?category=finance` (shareable + SEO friendly). Wrap the reader in `<Suspense>` (Cache Components).

### 5.4 Product list
- Rows separated by hairlines (not boxed cards), `py-5`:
  - DM Mono index `01` · 48px logo tile · **name** (Satoshi 600 18px) · one-line description · meta (`Navigation · by Ayoola Omoniyi · Alt to Google Maps`).
  - Right side: **upvote button** (40px tall, ring, `ArrowFatUp` + Manrope count; when upvoted the icon is filled and text is `#1D4ED8`) + `ArrowUpRight` link.
- On mobile, the meta wraps under the description and the upvote button stays on the right.
- Empty category state: a faint Syne glyph of the category name plus "Nothing shipped here yet. Be the first →".

### 5.5 Campus page bottom
- "Builders from FUTA" avatar row → `/builders?campus=futa`.
- "Communities" chips (FUTA Techies, GDG FUTA) with external links.
- Footer.

### 5.6 SEO
- `generateMetadata`: `"{Short} student-built products · UniBuilds"`, description from campus tagline + product count.
- `generateStaticParams` from campus data.
- JSON-LD `CollegeOrUniversity` + `ItemList` of products.

---

## 6. Footer (new)

- Background `#FFFFFF` with a top hairline. Desktop is a 3-zone layout:
  1. **Left:** `UniBuilds.` wordmark + one-line mission ("Discover what students are shipping across campuses.") + **Put your campus on the map** button.
  2. **Middle:** link columns: *Explore* (Discover, Campuses, Builders, Leaderboard) · *Contribute* (Submit product, Nominate a builder, Add a campus) · *Communities* (FUTA Techies, GDG FUTA, DSC UNILAG, OAU Tech Circle, LAUTECH Devs).
  3. **Bottom:** `© 2026 UniBuilds` · `Built by students` in DM Mono 11px.
- **Mega glyph:** the full-width `UniBuilds.` in Bricolage variable, fit-to-width, cropped at ~60% height at the very bottom edge, gradient ink 10% → 2%. It uses the same hover-proximity weight effect as the campus glyph on desktop.
- **Mobile:** columns become accordions (or a stacked 2-col grid), the mega glyph stays, and add bottom padding for the dock.
- **Remove:** the domain text and the "Intro screen" link.

---

## 7. Code plan (for the implementing model)

### 7.1 Routes
```text
src/app/
├── page.js                     # existing ice-cube intro (keep)
├── (app)/
│   ├── layout.jsx              # AppShell: TopBar + MobileDock + Footer
│   ├── discover/page.jsx
│   ├── campuses/page.jsx       # simple grid placeholder for now
│   └── campus/[slug]/page.jsx  # await params; generateStaticParams; generateMetadata
```

### 7.2 Components
```text
src/components/
├── shell/
│   ├── TopBar.jsx              # 'use client' (scroll state, active route via usePathname)
│   ├── SegmentedNav.jsx        # sliding pill indicator (also reused for toggles)
│   ├── MobileDock.jsx          # 'use client'
│   └── Footer.jsx
├── glyph/
│   ├── FitGlyph.jsx            # 'use client' fit-to-width + per-letter spans + proximity effect
│   └── glyph.css → (put styles in globals.css @layer components)
├── discover/
│   ├── StoriesCarousel.jsx     # 'use client'
│   ├── LeaderboardPodium.jsx
│   ├── LeaderboardTable.jsx
│   ├── ProductMarquee.jsx
│   └── BuilderCard.jsx
├── campus/
│   ├── CampusHero.jsx
│   ├── CampusStats.jsx
│   ├── CategoryFilter.jsx      # 'use client', URL searchParams
│   └── ProductRow.jsx
└── ui/
    ├── SectionHeader.jsx
    ├── UpvoteButton.jsx        # 'use client', optimistic toggle (local state for now)
    ├── LogoTile.jsx            # real logo or category icon fallback
    ├── Pill.jsx
    └── Avatar.jsx
```

### 7.3 Data (mock now, Supabase later)
`src/data/campuses.js`, `src/data/products.js`, `src/data/builders.js`, `src/data/stories.js`, plus `src/lib/queries.js` exposing `getCampuses()`, `getCampus(slug)`, `getProductsByCampus(slug, category)`, `getLeaderboard(metric)`, `getBuilders()`, `getStories()`. All pages call **only** these functions so swapping to Supabase later touches one file.

Campus shape: `{ slug, short, name, city, state, tagline, color, landmarks[], communities[] }`.

### 7.4 FitGlyph technical spec
- Props: `text`, `maxFontSize`, `cropRatio` (default `0.72`), `interactive` (bool).
- Measure with `ResizeObserver` on the container. Compute `fontSize = containerWidth / measuredWidthAt100px * 100`, clamped by `maxFontSize`.
- Render each character as `<span style="--w:800">`; CSS: `font-variation-settings: "wght" var(--w), "wdth" var(--wd, 100)`; `transition: font-variation-settings 300ms`.
- The intro animation is a CSS class toggled after mount (`data-ready`).
- The proximity effect is one listener + rAF that writes `--w` based on the horizontal distance to each letter's center (cache rects on resize). Skip it when `matchMedia('(hover: none)')` or reduced motion is true.
- Wrapper: `overflow: hidden; height: calc(fontSize * cropRatio)` + bottom hairline.
- Must render the text server-side (for SEO/no-JS) with the fit applied on the client; avoid layout shift by reserving height with `aspect-ratio` or a CSS `clamp()` fallback.

### 7.5 Fonts (`src/app/layout.js`)
- Keep Satoshi (local), Figtree, Manrope, DM Mono.
- Switch Bricolage to variable with `axes: ["wdth", "opsz"]`, variable `--font-glyph`.
- Keep Syne (800 only) as `--font-glyph-alt`.
- Register in `@theme inline`: `--font-title`, `--font-glyph`, `--font-glyph-alt`, `--font-numbers`, `--font-mono`, so utilities like `font-title` and `font-glyph` work.

### 7.6 Dependencies
- `@phosphor-icons/react` (import from `@phosphor-icons/react/dist/ssr` in Server Components).
- No animation library needed; CSS + rAF only.

---

## 8. Build phases & acceptance criteria

| Phase | Deliverable | Done when |
| :--- | :--- | :--- |
| 1 | Tokens, fonts, icon map, `(app)` layout with TopBar, SegmentedNav, MobileDock, Footer | Nav works at 360 / 768 / 1280 / 1440px; dock only below 768px; no domain in UI |
| 2 | Discover: Stories, Leaderboard podium + table, Marquee, Builders grid | Matches spec; marquee pauses on hover; reduced motion = static |
| 3 | FitGlyph + Campus page for all 6 campuses | Glyph fits width on every size, letter animation runs once, proximity effect desktop-only, `?category=` filters, metadata + static params generated |
| 4 | Polish & QA | `npm.cmd run build` passes; no horizontal scroll at 360px; Lighthouse mobile ≥ 90 perf / 100 SEO; keyboard focus rings visible (`#1D4ED8`) |

---

## 9. Designer checklist

- [ ] Frames: Discover and Campus (FUTA + a short name `UI` + a long name `LAUTECH`) at 375 / 768 / 1280 / 1440
- [ ] Segmented nav + mobile dock, all states (default, hover, active, focus)
- [ ] Icon sheet using Phosphor Regular/Fill only
- [ ] FitGlyph spec: crop line, gradient stops, halftone density, animation timing
- [ ] Leaderboard podium (#1 dark variant) + table rows + "Put your campus on the map" row
- [ ] Footer with mega glyph (desktop + mobile)
- [ ] Empty states (campus with 0 products, category with 0 products)
