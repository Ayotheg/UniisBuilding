import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@/lib/icons";
import {
  getBuilders,
  getCampus,
  getCampuses,
  getCategories,
  getProductsByCampus,
} from "@/lib/queries";
import CampusHero from "@/components/campus/CampusHero";
import CampusProductFeed from "@/components/campus/CampusProductFeed";
import Avatar from "@/components/ui/Avatar";

export async function generateStaticParams() {
  const campuses = await getCampuses();
  return campuses.map((campus) => ({ slug: campus.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const campus = await getCampus(slug);
  if (!campus) {
    return { title: "Campus not found" };
  }

  return {
    title: `${campus.short} student-built products`,
    description: `${campus.name} (${campus.tagline}) — discover ${campus.productCount} live student-built products with ${campus.totalUpvotes} peer upvotes.`,
  };
}

export default async function CampusDetailPage({ params }) {
  const { slug } = await params;
  const campus = await getCampus(slug);
  if (!campus) notFound();

  const [products, builders] = await Promise.all([
    getProductsByCampus(slug),
    getBuilders(slug),
  ]);
  const categories = getCategories();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollegeOrUniversity",
        name: campus.name,
        alternateName: campus.short,
        description: campus.tagline,
        address: {
          "@type": "PostalAddress",
          addressLocality: campus.city,
          addressRegion: campus.state,
          addressCountry: "NG",
        },
      },
      {
        "@type": "ItemList",
        name: `${campus.short} student-built products`,
        numberOfItems: products.length,
        itemListElement: products.map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "SoftwareApplication",
            name: product.name,
            description: product.tagline,
            applicationCategory: product.category,
            url: product.url,
          },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 md:space-y-14 md:py-12 lg:px-8">
      {/* Structured Data (JSON-LD) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Signature Glyph Hero + Identity + Stats */}
      <CampusHero campus={campus} />

      {/* Category Filter + Hairline Product List (Suspense-wrapped for searchParams) */}
      <Suspense
        fallback={
          <div className="h-40 animate-pulse rounded-2xl bg-[#EFEFF2]/60" />
        }
      >
        <CampusProductFeed
          campusShort={campus.short}
          products={products}
          allCategories={categories}
        />
      </Suspense>

      {/* Bottom: Builders from Campus + Communities */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#E8E8EC] pt-10 md:grid-cols-2">
        {/* Builders from Campus */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
              Builders from {campus.short}
            </h2>
            <Link
              href="/discover#builders"
              className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              <span>All builders</span>
              <ArrowUpRight size={14} weight="regular" />
            </Link>
          </div>

          {builders.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              {builders.map((builder) => (
                <div
                  key={builder.handle}
                  className="card-ring inline-flex items-center gap-2.5 rounded-2xl bg-white px-3 py-2"
                >
                  <Avatar
                    initials={builder.initials}
                    bg={builder.avatarBg}
                    size="sm"
                  />
                  <div>
                    <p className="text-[13.5px] font-semibold leading-tight text-[#0B0C0E]">
                      {builder.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#8C93A3]">
                      @{builder.handle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-[#6B7280]">
              Student builders from {campus.short} will appear here as they
              claim their profiles.
            </p>
          )}
        </div>

        {/* Campus Communities */}
        <div className="space-y-4">
          <h2 className="font-title text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
            Communities
          </h2>

          <div className="flex flex-wrap gap-2.5">
            {campus.communities.map((comm) => (
              <a
                key={comm.name}
                href={comm.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card-ring group inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[13.5px] font-medium text-[#3F4450] transition-colors duration-150 hover:border-[#D5D8E0] hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: campus.color }}
                  aria-hidden="true"
                />
                <span>{comm.name}</span>
                <ArrowUpRight
                  size={14}
                  weight="regular"
                  className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
                />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
