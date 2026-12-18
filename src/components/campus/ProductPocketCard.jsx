import { ArrowUpRight, CATEGORY_ICONS } from "@/lib/icons";
import { Wrench } from "@phosphor-icons/react/dist/ssr";
import UpvoteButton from "@/components/ui/UpvoteButton";

/**
 * Samsung One UI squircle stage containing a sculpted concave-curved pocket pouch
 * with the product logo peeking out of the curved pocket mouth (matching the sketch).
 */
function CurvedPocketIcon({ logo, name, category, darkLogoWell }) {
  const Icon = CATEGORY_ICONS[category] || Wrench;

  return (
    <div className="samsung-squircle-stage relative flex h-[84px] w-[84px] sm:h-[92px] sm:w-[92px] items-center justify-center overflow-hidden">
      {/* Recessed pocket interior back-wall */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[15%] top-[20%] bottom-[15%] rounded-[14px] bg-[#E2E5EE]/80 shadow-inner"
      />

      {/* Product Logo / Icon peeking UP out of the pocket mouth */}
      <div
        className="relative z-10 -translate-y-[7px] flex h-[44px] w-[44px] sm:h-[48px] sm:w-[48px] items-center justify-center overflow-hidden rounded-[30%] border shadow-sm transition-transform duration-200 ease-out group-hover:-translate-y-[12px]"
        style={{
          backgroundColor: logo
            ? darkLogoWell
              ? "#111214"
              : "#FFFFFF"
            : "#FFFFFF",
          borderColor:
            logo && darkLogoWell
              ? "rgba(255,255,255,0.16)"
              : "rgba(226,228,233,0.95)",
        }}
      >
        {logo ? (
          <img
            src={logo}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-[74%] w-[74%] object-contain"
          />
        ) : (
          <Icon size={22} weight="duotone" className="text-[#181A1F]" />
        )}
      </div>

      {/* Front Curved-Lip Pocket Pouch (concave smile curve overlapping lower half of the logo) */}
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full drop-shadow-[0_-3px_5px_rgba(15,23,42,0.09)]"
      >
        {/* Soft white sculpted pocket front with concave U-curve along top lip */}
        <path
          d="M 15 49 Q 50 63 85 49 L 85 78 Q 85 86 77 86 L 23 86 Q 15 86 15 78 Z"
          fill="#FFFFFF"
          stroke="#E3E6EE"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Subtle stitched highlight rim just below the curved lip */}
        <path
          d="M 20 53.5 Q 50 66 80 53.5"
          fill="none"
          stroke="#EFF1F6"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function ProductPocketCard({ product }) {
  const categoryLabel =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  return (
    <article className="samsung-pocket-tile group relative flex flex-col justify-between p-3.5 sm:p-4">
      {/* Top row: subtle open link in top-right corner */}
      <div className="flex items-start justify-between">
        <span className="rounded-full bg-[#F4F5F8] px-2 py-0.5 text-[10.5px] font-medium text-[#6B7280]">
          {categoryLabel}
        </span>

        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${product.name}`}
          className="flex h-6 w-6 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ArrowUpRight size={14} weight="regular" />
        </a>
      </div>

      {/* Center Stage: Samsung Squircle with Curved Pocket & Peeking Logo */}
      <a
        href={product.url}
        target="_blank"
        rel="noopener noreferrer"
        className="my-3.5 flex justify-center focus:outline-none"
        tabIndex={-1}
      >
        <CurvedPocketIcon
          logo={product.logo}
          name={product.name}
          category={product.category}
          darkLogoWell={product.darkLogoWell}
        />
      </a>

      {/* Clean, Tight Hierarchy at Bottom: Title -> 1-line Tagline -> Compact Upvote */}
      <div className="space-y-2.5">
        <div className="space-y-0.5">
          <h3 className="truncate font-title text-[14.5px] sm:text-[15.5px] font-bold tracking-[-0.02em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="focus:outline-none focus-visible:underline"
            >
              {product.name}
            </a>
          </h3>
          <p className="line-clamp-1 text-[12px] text-[#6B7280]">
            {product.tagline}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="truncate text-[11px] text-[#8C93A3]">
            {product.builderName.split(" ")[0]}
          </span>
          <UpvoteButton
            initialCount={product.upvotes}
            productSlug={product.slug}
            productName={product.name}
            compact
          />
        </div>
      </div>
    </article>
  );
}
