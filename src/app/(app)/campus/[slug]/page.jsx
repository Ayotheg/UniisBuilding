import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  getBuilders,
  getCampus,
  getCampuses,
  getCategories,
  getProductsByCampus,
} from "@/lib/queries";
import CampusHero from "@/components/campus/CampusHero";
import CampusProductFeed from "@/components/campus/CampusProductFeed";
import CampusEcosystem from "@/components/campus/CampusEcosystem";

export async function generateStaticParams() {
  const campuses = await getCampuses();
  if (!campuses.length) return [{ slug: "__placeholder__" }];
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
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

      {/* Bottom: Builders & Communities Bento Sleeve */}
      <CampusEcosystem campus={campus} builders={builders} />
    </div>
  );
}
