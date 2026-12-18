import { ArrowUpRight } from "@/lib/icons";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";

export default function ProductRow({ product, index }) {
  const categoryLabel =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  return (
    <article className="group flex items-start justify-between gap-4 py-5 transition-colors duration-150 sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-5">
        {/* DM Mono index */}
        <span className="hidden w-6 shrink-0 font-mono tabular-nums text-[12px] text-[#8C93A3] sm:inline-block">
          {String(index + 1).padStart(2, "0")}
        </span>

        {/* 48px Logo Tile */}
        <LogoTile
          logo={product.logo}
          name={product.name}
          category={product.category}
          darkLogoWell={product.darkLogoWell}
          size="lg"
        />

        {/* Name + Description + Meta */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-title text-[17px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E] transition-colors duration-150 group-hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
            >
              {product.name}
            </a>
          </div>
          <p className="text-[14px] text-[#3F4450] leading-snug">
            {product.tagline}
          </p>
          <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
            <span>{categoryLabel}</span>
            <span className="mx-1.5 text-[#D1D5DB]">·</span>
            <span>by {product.builderName}</span>
            {product.altTo && (
              <>
                <span className="mx-1.5 text-[#D1D5DB]">·</span>
                <span>Alt to {product.altTo}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Right: Upvote + External Link */}
      <div className="flex shrink-0 items-center gap-2.5">
        <UpvoteButton
          initialCount={product.upvotes}
          productSlug={product.slug}
          productName={product.name}
        />

        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${product.name}`}
          className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#8C93A3] transition-all duration-150 hover:bg-[#EFEFF2] hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ArrowUpRight
            size={18}
            weight="regular"
            className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </a>
      </div>
    </article>
  );
}
