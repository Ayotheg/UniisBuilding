import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Buildings,
  Tag,
  Sparkle,
  BookOpenText,
} from "@phosphor-icons/react/dist/ssr";
import {
  getBuilders,
  getCampus,
  getProductBySlug,
  getProducts,
  getProductsByCampus,
  getStories,
} from "@/lib/queries";
import BackButton from "@/components/ui/BackButton";
import LogoTile from "@/components/ui/LogoTile";
import Pill from "@/components/ui/Pill";
import Avatar from "@/components/ui/Avatar";
import UpvoteButton from "@/components/ui/UpvoteButton";
import ProductOwnerActions from "@/components/product/ProductOwnerActions";

export async function generateStaticParams() {
  const products = await getProducts();
  if (!products.length) return [{ slug: "__placeholder__" }];
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product not found" };
  }

  return {
    title: `${product.name} — ${product.campusShort}`,
    description: product.description || product.tagline,
    openGraph: {
      title: `${product.name} (${product.campusShort})`,
      description: product.description || product.tagline,
      type: "website",
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [campus, campusProducts, campusBuilders, stories] = await Promise.all([
    getCampus(product.campusSlug),
    getProductsByCampus(product.campusSlug),
    getBuilders(product.campusSlug),
    getStories(),
  ]);

  const builder =
    campusBuilders.find((b) => b.handle === product.builderHandle) || null;
  const relatedStory =
    stories.find((s) => s.productSlug === product.slug) || null;
  const moreFromCampus = campusProducts
    .filter((p) => p.slug !== product.slug)
    .slice(0, 3);

  const categoryLabel =
    product.category.charAt(0).toUpperCase() + product.category.slice(1);

  const cleanHost = (() => {
    try {
      return new URL(product.url).hostname.replace(/^www\./, "");
    } catch {
      return product.url;
    }
  })();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    description: product.description || product.tagline,
    applicationCategory: categoryLabel,
    url: product.url,
    author: {
      "@type": "Person",
      name: product.builderName || builder?.name || "Student Builder",
    },
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 md:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Row: Back + Campus Pill */}
      <div className="flex items-center justify-between gap-3">
        <BackButton
          fallbackHref={
            product.campusSlug ? `/campus/${product.campusSlug}` : "/discover"
          }
          label="Back"
        />

        {product.campusSlug && (
          <Link href={`/campus/${product.campusSlug}`} className="shrink-0">
            <Pill dotColor={product.campusColor}>{product.campusShort}</Pill>
          </Link>
        )}
      </div>

      {/* Main Hero Card */}
      <section className="card-ring rounded-3xl bg-white p-5 sm:p-7 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <LogoTile
              logo={product.logo}
              name={product.name}
              category={product.category}
              darkLogoWell={product.darkLogoWell}
              size="lg"
              className="!h-16 !w-16 !rounded-[28%] shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-title text-[24px] sm:text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#0B0C0E]">
                  {product.name}
                </h1>
              </div>
              <p className="text-[15px] leading-snug text-[#3F4450]">
                {product.tagline}
              </p>
              <p className="truncate font-mono text-[11.5px] text-[#8C93A3]">
                {cleanHost}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:pt-0.5">
            <UpvoteButton
              initialCount={product.upvotes}
              productSlug={product.slug}
              productName={product.name}
            />
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-[#0B0C0E] px-4 text-[13.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <span>Visit live</span>
              <ArrowUpRight size={15} weight="bold" />
            </a>
          </div>
        </div>

        {/* Metadata Chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#F0F1F4] pt-4 text-[12.5px] text-[#525866]">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 py-1.5 font-medium text-[#3F4450]">
            <Tag size={14} weight="duotone" className="text-[#6B7280]" />
            <span>{categoryLabel}</span>
          </span>

          {campus && (
            <Link
              href={`/campus/${campus.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 py-1.5 font-medium text-[#3F4450] transition-colors duration-150 hover:bg-[#EAECEF] hover:text-[#0B0C0E]"
            >
              <Buildings size={14} weight="duotone" className="text-[#6B7280]" />
              <span>{campus.name}</span>
            </Link>
          )}

          {product.altTo && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 py-1.5 text-[#525866]">
              <Sparkle size={14} weight="duotone" className="text-[#6B7280]" />
              <span>
                Replaces <strong className="font-medium text-[#0B0C0E]">{product.altTo}</strong>
              </span>
            </span>
          )}
        </div>

        {/* About Section */}
        <div className="space-y-2.5 border-t border-[#F0F1F4] pt-5">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
            About {product.name}
          </h2>
          {product.description ? (
            <div className="space-y-3 break-words text-[15px] leading-relaxed text-[#3F4450] whitespace-pre-line">
              {product.description}
            </div>
          ) : (
            <p className="text-[15px] leading-relaxed text-[#3F4450]">
              {product.tagline}. Built by{" "}
              <strong className="font-medium text-[#0B0C0E]">
                {product.builderName || builder?.name || "a student builder"}
              </strong>{" "}
              for students at{" "}
              <strong className="font-medium text-[#0B0C0E]">
                {campus?.name || product.campusShort}
              </strong>
              .
            </p>
          )}
        </div>

        {/* Owner / Admin Delete Control */}
        <ProductOwnerActions
          productSlug={product.slug}
          productName={product.name}
          builderHandle={product.builderHandle}
          campusSlug={product.campusSlug}
        />
      </section>

      {/* Builder(s) Attribution Card — Primary Creator + Any Tagged Co-Builders */}
      <section className="card-ring rounded-3xl bg-white p-5 sm:p-6 space-y-3.5">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
          {(product.collaborators?.length || 0) > 0 ? "Built by" : "Built by"}
        </h2>

        <div className="divide-y divide-[#F0F1F4]">
          {/* Primary Builder */}
          <div className="flex items-center justify-between gap-3 pb-3 first:pt-0 last:pb-0">
            <Link
              href={
                product.builderHandle
                  ? `/builder/${product.builderHandle}`
                  : `/campus/${product.campusSlug}`
              }
              className="group flex min-w-0 flex-1 items-center gap-3.5"
            >
              <Avatar
                src={builder?.avatarUrl}
                name={builder?.name || product.builderName || "Builder"}
                initials={builder?.initials}
                bg={builder?.avatarBg || "#181A1F"}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate font-title text-[16px] font-bold text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                  {builder?.name || product.builderName || "Student Builder"}
                </p>
                <p className="truncate text-[13px] text-[#6B7280]">
                  {product.builderHandle ? (
                    <span className="font-mono text-[12px] text-[#8C93A3]">
                      @{product.builderHandle}
                    </span>
                  ) : null}
                  {product.builderHandle && product.campusShort ? " · " : ""}
                  {product.campusShort}
                </p>
              </div>
            </Link>

            {product.builderHandle && (
              <Link
                href={`/builder/${product.builderHandle}`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#F4F5F8] px-3 text-[12px] font-medium text-[#3F4450] transition-colors duration-150 hover:bg-[#EAECEF] hover:text-[#0B0C0E]"
              >
                <span>Profile</span>
                <ArrowUpRight size={12} weight="bold" />
              </Link>
            )}
          </div>

          {/* Tagged Co-Builders (can be from any campus) */}
          {(product.collaborators || []).map((collab) => (
            <div
              key={collab.handle}
              className="flex items-center justify-between gap-3 py-3 last:pb-0"
            >
              <Link
                href={`/builder/${collab.handle}`}
                className="group flex min-w-0 flex-1 items-center gap-3.5"
              >
                <Avatar
                  src={collab.avatarUrl}
                  name={collab.name}
                  initials={collab.initials}
                  bg={collab.avatarBg}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-title text-[15.5px] font-bold text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                      {collab.name}
                    </p>
                    <span className="rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#1D4ED8]">
                      {collab.roleLabel || "Co-builder"}
                    </span>
                  </div>
                  <p className="truncate text-[13px] text-[#6B7280]">
                    <span className="font-mono text-[12px] text-[#8C93A3]">
                      @{collab.handle}
                    </span>
                    {collab.campusShort ? ` · ${collab.campusShort}` : ""}
                  </p>
                </div>
              </Link>

              <Link
                href={`/builder/${collab.handle}`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#F4F5F8] px-3 text-[12px] font-medium text-[#3F4450] transition-colors duration-150 hover:bg-[#EAECEF] hover:text-[#0B0C0E]"
              >
                <span>Profile</span>
                <ArrowUpRight size={12} weight="bold" />
              </Link>
            </div>
          ))}
        </div>

        {builder?.quote && (
          <p className="border-t border-[#F0F1F4] pt-3 text-[13.5px] italic text-[#525866]">
            “{builder.quote}”
          </p>
        )}
      </section>

      {/* Related Top Builder Story (if featured) */}
      {relatedStory && (
        <Link
          href={`/stories/${relatedStory.slug}`}
          className="group flex items-center justify-between gap-4 rounded-3xl bg-[#111214] p-5 text-white transition-colors duration-150 hover:bg-[#17191E]"
        >
          <div className="min-w-0 space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-white/60">
              <BookOpenText size={13} weight="duotone" />
              <span>Builder story · {relatedStory.readTime}</span>
            </span>
            <p className="line-clamp-2 font-title text-[16px] sm:text-[18px] font-bold leading-snug text-white">
              {relatedStory.title || `“${relatedStory.quote}”`}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight size={16} weight="bold" />
          </span>
        </Link>
      )}

      {/* More from this Campus */}
      {moreFromCampus.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-title text-[17px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
              More from {product.campusShort}
            </h2>
            <Link
              href={`/campus/${product.campusSlug}`}
              className="text-[13px] font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              See all
            </Link>
          </div>

          <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-3xl bg-white">
            {moreFromCampus.map((item) => (
              <div
                key={item.slug}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[#FAFAFC]"
              >
                <Link
                  href={`/product/${item.slug}`}
                  className="group flex min-w-0 flex-1 items-center gap-3"
                >
                  <LogoTile
                    logo={item.logo}
                    name={item.name}
                    category={item.category}
                    darkLogoWell={item.darkLogoWell}
                    size="md"
                    className="!rounded-[30%]"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-title text-[14.5px] font-bold text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                      {item.name}
                    </p>
                    <p className="truncate text-[12.5px] text-[#6B7280]">
                      {item.tagline}
                    </p>
                  </div>
                </Link>

                <UpvoteButton
                  initialCount={item.upvotes}
                  productSlug={item.slug}
                  productName={item.name}
                  compact
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
