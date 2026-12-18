# Discover Redesign Plan: "Top Shipped" and "Meet the Builders" (App-Native Feel)

> **Audience:** The model implementing this.
> **Goal:** Replace the landing-page marquee and the static builder card grid on `/discover` with two native-app patterns. They should feel alive, react to the user's campus, and work at 360px → 1440px.
> **Branch:** Work on `integration/fe-be-sync` (or branch from it). Do **not** touch `src/backend/**`, `src/app/api/**`, or `supabase/**`.

---

## 0. Ground Rules (Read First)

1. **Next.js 16.5.2 + `cacheComponents: true`.** Read `node_modules/next/dist/docs/` before using any Next API (per `AGENTS.md`). Client components that call `Math.random()` / `Date.now()` during render must be wrapped in `<Suspense>` or moved into effects.
2. **JavaScript only** (`.js` / `.jsx`).
3. **Tailwind v4:** all custom CSS classes go inside `@layer components { … }` in `src/app/globals.css`. `@keyframes` can stay top-level.
4. **Data only through the contract bridge:** read from `src/lib/queries.js` (server) and `useUserProfile()` from `src/lib/userProfileStore.js` (client). Never import `@supabase/*` in components.
5. **Live upvotes:** always render `<UpvoteButton initialCount productSlug productName compact />`. The `productSlug` prop is required so it hits `POST /api/products/[slug]/upvote`.
6. **No `<button>` nested inside `<Link>`/`<a>`.** Make the row a `<div>`, put the `Link` around icon + text, and keep the upvote button as a sibling.
7. **Icons:** Phosphor only (`@phosphor-icons/react` for client, `/dist/ssr` for server). Regular by default, Fill for active.
8. **Avatars:** use `IllustratedAvatar` + `getAvatarPresetId(handle)`. Never use real photos.
9. **Motion:** 150–250ms, transform/opacity only, and everything respects `prefers-reduced-motion`.
10. **Modals/sheets:** `z-[70]` (the mobile dock is `z-50`).
11. **No horizontal pill strips** that users have to discover by scrolling sideways. Horizontal scrolling is allowed **only** for paged cards or avatar rails that show a visible "peek" of the next item.

---

## 1. Data Shapes Available (Already Returned by `queries.js`)

**Product** (`getProducts()`, already sorted by `upvotes` desc):
`{ slug, name, tagline, category, campusSlug, campusShort, campusColor, upvotes, logo, darkLogoWell, url, builderName, builderHandle, altTo }`

**Builder** (`getBuilders()`):
`{ handle, name, campusSlug, campusShort, campusColor, quote, featuredProduct, moreCount, initials, products: Product[] }`

**Profile** (`useUserProfile()`): `{ profile: { campusSlug, role, upvotedProductSlugs, … }, hydrated, authenticated }`

Category labels come from `getCategories()` (`finance | education | navigation | commerce | utilities | social`).

---

## 2. Section A: "Top Shipped" → App Store–Style Ranked Chart

### Pattern (Apple App Store "Top Charts" / Product Hunt leaderboard)
A **paged horizontal carousel** where each page is a card holding **3 ranked rows**. On mobile the next page peeks in from the right, and page dots underneath stay in sync with the scroll position. On desktop it becomes a static 3-column grid (ranks 1–9), with no scrolling.

### File: `src/components/discover/TopShippedChart.jsx` (`"use client"`)
**Props:** `products` (array, sorted by upvotes), `categories`.

**Header controls (single row, no overflow):**
- Left: a segmented scope toggle built with the existing `SegmentedNav` (`items` + `onChange`):
  - `All campuses`
  - `{profile.campusShort}`, shown only when `profile.campusSlug` is set. Resolve the short name from the products list, or pass `campuses` as a prop. **Default to the user's campus when it exists**, so the chart feels personal.
- Right: a compact sort toggle using `SegmentedNav`: `Top` (upvotes desc) | `A–Z`. Optional: `Rising` only if real `approvedAt` data exists. **Never fake trend data.**
- If the user's campus has fewer than 3 products, show an inline hint row: *"Only {n} shipped at {CAMPUS} so far, showing all campuses"* and fall back to all products.

**Paging logic:**
- `chunk(filteredSorted, 3)` gives `pages`. Cap it at 5 pages (15 items).
- **Mobile (<1024px):** `div.no-scrollbar.flex.snap-x.snap-mandatory.overflow-x-auto.-mx-4.px-4.gap-3`. Each page is `w-[86%] sm:w-[48%] shrink-0 snap-start`.
- **Desktop (≥1024px):** `lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:mx-0 lg:px-0`. Render only the first 3 pages (ranks 1–9).
- **Page dots** (mobile only, `lg:hidden`): one dot per page. The active dot is `w-4 bg-[#0B0C0E]` and inactive dots are `w-1.5 bg-[#D5D8E0]`, with a 150ms width transition. Sync the active dot with an `IntersectionObserver` (threshold 0.6) on each page card. Tapping a dot calls `scrollIntoView({ inline: "start", behavior: "smooth" })`.

**Page card styling:** `card-ring rounded-3xl bg-white p-1.5` with `divide-y divide-[#F0F1F4]` between rows.

**Row (`ChartRow`), height ~64px:**
```
[rank] [squircle icon 44px] [name / campus · category]          [UpvoteButton compact]
```
- **Rank:** `font-numbers tabular-nums w-6 text-center`. Ranks 1–3 are `text-[15px] font-bold text-[#0B0C0E]`; all others are `text-[13px] text-[#8C93A3]`.
- **Icon:** reuse `LogoTile` (`size="md"`), or a 44px Samsung-style squircle (`rounded-[30%]`).
- **Text:** name `font-title text-[14.5px] font-bold truncate`. Subline `text-[12px] text-[#6B7280]` showing a campus color dot + `CAMPUS · Category`.
- **Link target:** `/campus/{campusSlug}`.
- **Already upvoted:** if `profile.upvotedProductSlugs` includes the slug, the `UpvoteButton` already renders the filled state. Nothing extra is needed.

**Making it feel alive (real signals only):**
- **Staggered entrance:** each row fades and rises in (`.animate-rise`, delay = `index * 40ms`). Re-trigger the animation when the scope or sort changes by keying the list on `${scope}-${sort}`.
- **Optimistic upvote:** the count bumps immediately when tapped. Add a small "count flip" animation in `UpvoteButton` (scale 1 → 1.15 → 1 over 200ms) when `upvoted` toggles. This is the only edit allowed in `UpvoteButton.jsx`; keep its API unchanged.
- **Header meta line:** `"{n} live products · {m} campuses"`, computed from the data.

**Empty state:** a card with "Nothing shipped yet at {CAMPUS}" and a black `Submit a product` button linking to `/discover#submit` (until `/submit` exists).

---

## 3. Section B: "Meet the Builders" → Stories-Style Avatar Rail + Spotlight Card

### Pattern (Instagram / Threads avatar rail + master–detail card)
A **horizontal rail of avatar rings** (familiar app affordance; the last avatar is half cut off to hint at scrolling). Tapping an avatar swaps the **Spotlight card** below it to that builder. The spotlight **auto-advances every 6s** with a visible progress ring until the user interacts, which makes it feel alive.

### File: `src/components/discover/BuildersSpotlight.jsx` (`"use client"`)
**Props:** `builders`.

**Smart ordering:** if `profile.campusSlug` is set, builders from that campus come first, and each of them gets a tiny "Your campus" tag in the spotlight card.

**Rail:**
- Container: `no-scrollbar flex gap-3 overflow-x-auto -mx-4 px-4 pb-1 snap-x`. On `lg`, it switches to `justify-start` with no negative margin.
- Item: a `button` (`snap-start`, `w-[68px]`, `shrink-0`), laid out as a vertical stack:
  - **Ring wrapper:** `relative h-[64px] w-[64px] rounded-full p-[2.5px]`.
    - Selected: background is a conic-gradient progress ring driven by CSS var `--p` (0→100%): `conic-gradient(#0B0C0E calc(var(--p)*1%), #E8E8EC 0)`. Advance it with a CSS keyframe (6s linear) that's paused when auto-play is paused. Fallback: a solid `#0B0C0E` ring.
    - Not selected: `bg-[#E8E8EC]`, plus a `campusColor` ring tint on hover.
    - Inner: `rounded-full bg-white p-[2px]` → `IllustratedAvatar size="lg"` (56px).
    - Campus dot: `absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-white`, background `campusColor`.
  - **Label:** first name, `text-[11.5px] font-medium truncate`, `#0B0C0E` when selected and `#6B7280` otherwise.
- `aria-pressed` on the selected item, plus `aria-label="{name}, {campus}"`.

**Auto-advance logic:**
- `setInterval`/`setTimeout` of 6000ms moves to the next builder (looping).
- Pause on hover, focus inside, or `document.hidden`. **Stop permanently** after the first manual tap. Disable entirely under `prefers-reduced-motion`.
- When the selected item changes, scroll it into view with `scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" })`, scoped to the rail. **Do not** scroll the page vertically.
- Use `key={selected.handle}` on the spotlight card for a crossfade (`.animate-rise`).

**Spotlight card** (`card-ring rounded-3xl bg-white p-5 sm:p-6`). Mobile is 1 column; desktop (`md:`) is 2 columns (`md:grid-cols-12`):
- **Left (`md:col-span-7`):**
  - `IllustratedAvatar size="lg"` · name (`font-title text-[19px] font-bold`) · `@handle` (DM Mono 12px) · campus `Pill` with dot · optional "Your campus" tag (`bg-[#1D4ED8]/10 text-[#1D4ED8]`).
  - Quote: `text-[15px] leading-relaxed text-[#3F4450]`, wrapped in curly quotes, max 3 lines.
  - Stat chips row: `{shippedCount} shipped` · `{totalUpvotes} upvotes`. Compute both from `builder.products` (sum of `upvotes`) and render them in `font-numbers`.
- **Right (`md:col-span-5`):** a recessed tray `rounded-2xl bg-[#F4F5F8] p-1.5`, labeled "Shipped" (DM Mono 10.5px uppercase), with up to 3 mini rows inside a white sleeve:
  - `LogoTile size="sm"` · product name · `UpvoteButton compact productSlug`. Link the row to `/campus/{campusSlug}`, keeping the button as a sibling, not nested.
- **Footer:** a `View {CAMPUS}` link button (black) and a subtle `All builders` link pointing to `/campuses`, until a `/builders` page exists.

**Empty state:** if `builders.length === 0`, show the existing "Be the first featured builder" pattern from `CampusEcosystem.jsx`.

---

## 4. Shared CSS to Add (`src/app/globals.css`)

**Top-level keyframes:**
```css
@keyframes rise-in { from { opacity: 0; transform: translate3d(0, 6px, 0); } to { opacity: 1; transform: none; } }
@keyframes ring-progress { from { --p: 0; } to { --p: 100; } }
@keyframes count-pop { 0% { transform: scale(1); } 50% { transform: scale(1.15); } 100% { transform: scale(1); } }
@property --p { syntax: "<number>"; inherits: false; initial-value: 0; }
```

**Inside `@layer components`:**
```css
.animate-rise { animation: rise-in 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.ring-progress { animation: ring-progress 6s linear forwards; }
.ring-progress[data-paused="true"] { animation-play-state: paused; }
.animate-count-pop { animation: count-pop 200ms ease-out; }
@media (prefers-reduced-motion: reduce) {
  .animate-rise, .ring-progress, .animate-count-pop { animation: none; }
}
```

---

## 5. Wiring (`src/app/(app)/discover/page.jsx`)

- Remove the `ProductMarquee` and `BuilderCard` imports and usage. Leave both files on disk; delete them in a follow-up once confirmed unused (`BuilderCard` may still be referenced elsewhere, so grep first).
- Fetch `getCategories()` as well.
- Replace section 3 with:
  ```jsx
  <section id="submit" className="scroll-mt-20 space-y-5">
    <SectionHeader title="Top shipped" subtitle="Ranked by student upvotes" actionLabel="Submit product" actionHref="/campuses" actionVariant="subtle" />
    <TopShippedChart products={products} categories={categories} campuses={campuses} />
  </section>
  ```
- Replace section 4 with:
  ```jsx
  <section id="builders" className="scroll-mt-20 space-y-5">
    <SectionHeader title="Meet the builders" subtitle="Students shipping from lecture halls and hostels" actionLabel="All campuses" actionHref="/campuses" />
    <BuildersSpotlight builders={builders} />
  </section>
  ```
- Keep the `id="submit"` and `id="builders"` anchors. The mobile dock and `CampusPromptModal` depend on `#submit` (the popup triggers when `#submit` enters the viewport).
- Both new client components read `useUserProfile()`. Wrap each in `<Suspense>` with a skeleton fallback (3-row card skeleton / avatar-rail skeleton) to stay safe under Cache Components.

---

## 6. Acceptance Criteria

| # | Check |
| :- | :- |
| 1 | No marquee animation remains on `/discover` |
| 2 | Mobile 360px: chart pages snap, the next page visibly peeks, and dots sync on swipe and tap |
| 3 | Desktop ≥1024px: chart shows ranks 1–9 in 3 static columns with no horizontal scroll |
| 4 | Scope toggle defaults to the user's campus when it's set, and falls back to all campuses with a hint when the campus has fewer than 3 products |
| 5 | Upvoting from the chart or spotlight hits `/api/products/[slug]/upvote` (check the network tab) and the count pops |
| 6 | Builder rail auto-advances every 6s with a progress ring, pauses on hover or when the tab is hidden, and stops after the first tap |
| 7 | Selecting a builder never scrolls the page vertically |
| 8 | `prefers-reduced-motion`: no auto-advance and no entrance animations |
| 9 | No `<button>` inside `<a>` (React hydration warnings stay clean) |
| 10 | `npm.cmd run build` passes and every route still prerenders |

---

## 7. Suggested Build Order

1. Add the CSS keyframes and classes (§4).
2. Build `TopShippedChart.jsx` with static paging first, then add scope/sort, dots sync, and animations.
3. Build `BuildersSpotlight.jsx`: rail, then spotlight card, then auto-advance and progress ring.
4. Add the count-pop micro-interaction to `UpvoteButton.jsx` without changing its props.
5. Wire into `discover/page.jsx` with Suspense skeletons (§5).
6. Run `npm.cmd run build`, then test at 360 / 768 / 1280 / 1440px.
