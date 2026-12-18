import {
  getBuilders,
  getCampuses,
  getProducts,
  getStories,
} from "@/lib/queries";
import SectionHeader from "@/components/ui/SectionHeader";
import StoriesCarousel from "@/components/discover/StoriesCarousel";
import LeaderboardSection from "@/components/discover/LeaderboardSection";
import ProductMarquee from "@/components/discover/ProductMarquee";
import BuilderCard from "@/components/discover/BuilderCard";

export const metadata = {
  title: "Discover",
  description:
    "Explore top student-built products, campus leaderboards, and builder stories across universities.",
};

export default async function DiscoverPage() {
  const [stories, campuses, products, builders] = await Promise.all([
    getStories(),
    getCampuses(),
    getProducts(),
    getBuilders(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 md:space-y-16 md:py-12 lg:px-8">
      {/* 1. Top Stories */}
      <StoriesCarousel stories={stories} />

      {/* 2. Campus Leaderboard (Podium + Table) */}
      <LeaderboardSection campuses={campuses} />

      {/* 3. Top Shipped (Opposite-direction marquee) */}
      <section id="submit" className="scroll-mt-20 space-y-6">
        <SectionHeader
          title="Top shipped"
          subtitle="Live products built by students across campuses"
          actionLabel="Submit product"
          actionHref="/campuses"
          actionVariant="subtle"
        />
        <ProductMarquee products={products} />
      </section>

      {/* 4. Meet the Builders */}
      <section id="builders" className="scroll-mt-20 space-y-6">
        <SectionHeader
          title="Meet the builders"
          subtitle="Students shipping tools and startups from lecture halls and hostels"
          actionLabel="All campuses"
          actionHref="/campuses"
        />

        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {builders.map((builder) => (
            <BuilderCard key={builder.handle} builder={builder} />
          ))}
        </div>
      </section>
    </div>
  );
}
