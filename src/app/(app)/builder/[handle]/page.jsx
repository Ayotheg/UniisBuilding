import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  BookOpenText,
  Globe,
  At,
} from "@phosphor-icons/react/dist/ssr";
import {
  getAllBuilders,
  getBuilderByHandle,
  getStories,
} from "@/lib/queries";
import BackButton from "@/components/ui/BackButton";
import Avatar from "@/components/ui/Avatar";
import Pill from "@/components/ui/Pill";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";

function normalizeExternalUrl(raw, prefix = "https://") {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${prefix}${trimmed.replace(/^@/, "")}`;
}

export async function generateStaticParams() {
  const builders = await getAllBuilders();
  if (!builders.length) return [{ handle: "__placeholder__" }];
  return builders.map((b) => ({ handle: b.handle }));
}

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const builder = await getBuilderByHandle(handle);
  if (!builder) {
    return { title: "Builder not found" };
  }

  return {
    title: `${builder.name} (@${builder.handle})`,
    description:
      builder.quote ||
      `${builder.name} ships student-built products${builder.campusShort ? ` at ${builder.campusShort}` : ""} on UniBuilds.`,
  };
}

export default async function BuilderProfilePage({ params }) {
  const { handle } = await params;
  const [builder, stories] = await Promise.all([
    getBuilderByHandle(handle),
    getStories(),
  ]);

  if (!builder) notFound();

  const products = builder.products || [];
  const totalUpvotes = products.reduce((sum, p) => sum + (p.upvotes || 0), 0);
  const builderStories = stories.filter(
    (s) => (s.builderHandle || "").toLowerCase() === builder.handle.toLowerCase()
  );

  const xUrl = builder.xHandle
    ? `https://x.com/${encodeURIComponent(builder.xHandle.replace(/^@/, ""))}`
    : null;
  const githubUrl = builder.githubHandle
    ? `https://github.com/${encodeURIComponent(builder.githubHandle.replace(/^@/, ""))}`
    : null;
  const linkedinUrl = normalizeExternalUrl(
    builder.linkedinUrl,
    "https://linkedin.com/in/"
  );
  const websiteUrl = normalizeExternalUrl(builder.websiteUrl, "https://");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: builder.name,
    alternateName: `@${builder.handle}`,
    description: builder.quote || undefined,
    affiliation: builder.campusName
      ? { "@type": "CollegeOrUniversity", name: builder.campusName }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 md:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Top Bar: Back + Campus Pill */}
      <div className="flex items-center justify-between gap-3">
        <BackButton
          fallbackHref={
            builder.campusSlug ? `/campus/${builder.campusSlug}` : "/discover"
          }
          label="Back"
        />

        {builder.campusSlug && (
          <Link href={`/campus/${builder.campusSlug}`} className="shrink-0">
            <Pill dotColor={builder.campusColor}>{builder.campusShort}</Pill>
          </Link>
        )}
      </div>

      {/* Builder Identity & Short Bio */}
      <section className="card-ring rounded-3xl bg-white p-5 sm:p-7 space-y-5">
        <div className="flex items-start gap-4">
          <Avatar
            src={builder.avatarUrl}
            name={builder.name}
            initials={builder.initials}
            bg={builder.avatarBg}
            size="xl"
          />

          <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
            <h1 className="truncate font-title text-[24px] sm:text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#0B0C0E]">
              {builder.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#6B7280]">
              <span className="font-mono text-[12.5px] text-[#8C93A3]">
                @{builder.handle}
              </span>
              {builder.campusName && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    href={`/campus/${builder.campusSlug}`}
                    className="truncate hover:text-[#0B0C0E] hover:underline"
                  >
                    {builder.campusName}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Short Bio */}
        {builder.quote && (
          <p className="text-[15px] leading-relaxed text-[#3F4450]">
            {builder.quote}
          </p>
        )}

        {/* Compact Stats */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-[#F0F1F4] pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 py-1.5 text-[12.5px] text-[#525866]">
            <strong className="font-numbers tabular-nums font-bold text-[#0B0C0E]">
              {products.length}
            </strong>
            <span>{products.length === 1 ? "product live" : "products live"}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 py-1.5 text-[12.5px] text-[#525866]">
            <strong className="font-numbers tabular-nums font-bold text-[#0B0C0E]">
              {totalUpvotes}
            </strong>
            <span>{totalUpvotes === 1 ? "peer upvote" : "peer upvotes"}</span>
          </span>
        </div>
      </section>

      {/* Live Products (Created & Co-built across any campus) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-title text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
            Live products
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8C93A3]">
            {products.length} shipped
          </span>
        </div>

        {products.length === 0 ? (
          <div className="card-ring rounded-3xl bg-white px-6 py-10 text-center text-[13.5px] text-[#6B7280]">
            No approved products listed yet.
          </div>
        ) : (
          <div className="card-ring divide-y divide-[#F0F1F4] overflow-hidden rounded-3xl bg-white">
            {products.map((product) => (
              <div
                key={product.slug}
                className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-colors duration-150 hover:bg-[#FAFAFC]"
              >
                <Link
                  href={`/product/${product.slug}`}
                  className="group flex min-w-0 flex-1 items-center gap-3.5"
                >
                  <LogoTile
                    logo={product.logo}
                    name={product.name}
                    category={product.category}
                    darkLogoWell={product.darkLogoWell}
                    size="md"
                    className="!h-11 !w-11 !rounded-[30%]"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-title text-[15px] font-bold tracking-[-0.015em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                        {product.name}
                      </p>
                      {product.builderRole === "Co-builder" && (
                        <span className="rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#1D4ED8]">
                          Co-builder
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] text-[#6B7280]">
                      {product.tagline}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#8C93A3]">
                      {product.campusShort} ·{" "}
                      {product.category.charAt(0).toUpperCase() +
                        product.category.slice(1)}
                    </p>
                  </div>
                </Link>

                <UpvoteButton
                  initialCount={product.upvotes}
                  productSlug={product.slug}
                  productName={product.name}
                  compact
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Builder Stories (if featured) */}
      {builderStories.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-1 font-title text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
            Featured stories
          </h2>
          <div className="space-y-3">
            {builderStories.map((story) => (
              <Link
                key={story.slug}
                href={`/stories/${story.slug}`}
                className="group flex items-center justify-between gap-4 rounded-3xl bg-[#111214] p-5 text-white transition-colors duration-150 hover:bg-[#17191E]"
              >
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-white/60">
                    <BookOpenText size={13} weight="duotone" />
                    <span>{story.readTime}</span>
                  </span>
                  <p className="line-clamp-2 font-title text-[16px] font-bold leading-snug text-white">
                    {story.title || `“${story.quote}”`}
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight size={16} weight="bold" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bottom: Handles & Social Links */}
      <section className="card-ring rounded-3xl bg-white p-5 sm:p-6 space-y-3">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
          Handles & Links
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F4F5F8] px-3 font-mono text-[12.5px] font-medium text-[#0B0C0E]">
            <At size={14} weight="bold" className="text-[#6B7280]" />
            <span>{builder.handle}</span>
          </span>

          {xUrl && (
            <a
              href={xUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8E8EC] bg-white px-3 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC]"
            >
              <span>X · @{builder.xHandle.replace(/^@/, "")}</span>
              <ArrowUpRight size={13} weight="regular" className="text-[#8C93A3]" />
            </a>
          )}

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8E8EC] bg-white px-3 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC]"
            >
              <span>GitHub · {builder.githubHandle.replace(/^@/, "")}</span>
              <ArrowUpRight size={13} weight="regular" className="text-[#8C93A3]" />
            </a>
          )}

          {linkedinUrl && (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8E8EC] bg-white px-3 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC]"
            >
              <span>LinkedIn</span>
              <ArrowUpRight size={13} weight="regular" className="text-[#8C93A3]" />
            </a>
          )}

          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8E8EC] bg-white px-3 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#FAFAFC]"
            >
              <Globe size={14} weight="regular" className="text-[#6B7280]" />
              <span>Website</span>
              <ArrowUpRight size={13} weight="regular" className="text-[#8C93A3]" />
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
