import { Suspense } from "react";
import {
  getBuilders,
  getCampuses,
  getCategories,
  getProducts,
  getStories,
} from "@/lib/queries";
import SectionHeader from "@/components/ui/SectionHeader";
import StoriesCarousel from "@/components/discover/StoriesCarousel";
import LeaderboardSection from "@/components/discover/LeaderboardSection";
import TopShippedChart from "@/components/discover/TopShippedChart";
import BuildersSpotlight from "@/components/discover/BuildersSpotlight";

export const metadata = {
  title: "Discover",
  description:
    "Explore top student-built products, campus leaderboards, and builder stories across universities.",
};

function TopShippedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="flex items-center justify-between">
        <div className="h-9 w-40 animate-pulse rounded-xl bg-[#EFEFF2]" />
        <div className="h-9 w-24 animate-pulse rounded-xl bg-[#EFEFF2]" />
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        {[0, 1, 2].map((col) => (
          <div
            key={col}
            className={`card-ring rounded-3xl bg-white p-1.5 divide-y divide-[#F0F1F4] ${
              col > 0 ? "hidden lg:block" : ""
            }`}
          >
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex h-[66px] items-center justify-between gap-3 px-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-pulse rounded bg-[#EFEFF2]" />
                  <div className="h-11 w-11 animate-pulse rounded-[30%] bg-[#EFEFF2]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 animate-pulse rounded bg-[#EFEFF2]" />
                    <div className="h-2.5 w-20 animate-pulse rounded bg-[#EFEFF2]" />
                  </div>
                </div>
                <div className="h-8 w-14 animate-pulse rounded-xl bg-[#EFEFF2]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function BuildersSpotlightSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="h-16 w-16 animate-pulse rounded-full bg-[#EFEFF2]" />
            <div className="h-2.5 w-12 animate-pulse rounded bg-[#EFEFF2]" />
          </div>
        ))}
      </div>
      <div className="card-ring h-[230px] animate-pulse rounded-3xl bg-white" />
    </div>
  );
}

export default async function DiscoverPage() {
  const [stories, campuses, products, builders] = await Promise.all([
    getStories(),
    getCampuses(),
    getProducts(),
    getBuilders(),
  ]);
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 md:space-y-16 md:py-12 lg:px-8">
      {/* 1. Top Stories */}
      <StoriesCarousel stories={stories} />

      {/* 2. Campus Leaderboard (Podium + Table) */}
      <LeaderboardSection campuses={campuses} />

      {/* 3. Top Shipped (App Store–style ranked 3-row paged chart) */}
      <section id="submit" className="scroll-mt-20 space-y-5">
        <SectionHeader
          title="Top shipped"
          subtitle="Ranked by student upvotes"
          actionLabel="Submit product"
          actionHref="/submit"
          actionVariant="subtle"
        />
        <Suspense fallback={<TopShippedSkeleton />}>
          <TopShippedChart
            products={products}
            categories={categories}
            campuses={campuses}
          />
        </Suspense>
      </section>

      {/* 4. Meet the Builders (Stories-style avatar rail + master–detail spotlight) */}
      <section id="builders" className="scroll-mt-20 space-y-5">
        <SectionHeader
          title="Meet the builders"
          subtitle="Students shipping from lecture halls and hostels"
          actionLabel="All campuses"
          actionHref="/campuses"
        />
        <Suspense fallback={<BuildersSpotlightSkeleton />}>
          <BuildersSpotlight builders={builders} />
        </Suspense>
      </section>
    </div>
  );
}
