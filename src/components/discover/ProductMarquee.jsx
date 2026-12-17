import Link from "next/link";
import { ArrowFatUp } from "@/lib/icons";
import LogoTile from "@/components/ui/LogoTile";

function ProductChip({ product }) {
  const categoryLabel =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  return (
    <Link
      href={`/campus/${product.campusSlug}`}
      className="card-ring group mx-2 inline-flex shrink-0 items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D5D8E0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
    >
      <LogoTile
        logo={product.logo}
        name={product.name}
        category={product.category}
        darkLogoWell={product.darkLogoWell}
        size="md"
      />

      <div className="min-w-0 pr-2">
        <p className="truncate text-[14px] font-semibold text-[#0B0C0E] leading-tight">
          {product.name}
        </p>
        <p className="mt-0.5 text-[12px] text-[#6B7280] leading-tight">
          {product.campusShort} · {categoryLabel}
        </p>
      </div>

      <span className="ml-auto inline-flex items-center gap-1 rounded-lg bg-[#F7F7F8] px-2 py-1 font-numbers tabular-nums text-[12px] font-semibold text-[#3F4450]">
        <ArrowFatUp size={12} weight="regular" className="text-[#6B7280]" />
        <span>{product.upvotes}</span>
      </span>
    </Link>
  );
}

export default function ProductMarquee({ products = [] }) {
  const half = Math.ceil(products.length / 2);
  const rowA = products.slice(0, half);
  const rowB = products.slice(half);

  return (
    <div className="marquee-group marquee-mask space-y-3 overflow-x-auto sm:overflow-hidden py-1 no-scrollbar">
      {/* Row 1: left */}
      <div className="marquee-track-left">
        {[...rowA, ...rowA].map((product, idx) => (
          <ProductChip key={`a-${product.slug}-${idx}`} product={product} />
        ))}
      </div>

      {/* Row 2: right */}
      <div className="marquee-track-right">
        {[...rowB, ...rowB].map((product, idx) => (
          <ProductChip key={`b-${product.slug}-${idx}`} product={product} />
        ))}
      </div>
    </div>
  );
}
