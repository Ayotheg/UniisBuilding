import { Suspense } from "react";
import { getAllBuilders, getCampuses } from "@/lib/queries";
import SectionHeader from "@/components/ui/SectionHeader";
import BackButton from "@/components/ui/BackButton";
import BuildersDirectory from "@/components/builders/BuildersDirectory";

export const metadata = {
  title: "Builders",
  description:
    "Explore student engineers, designers, and founders shipping real products across university campuses.",
};

export default async function BuildersPage() {
  const [builders, campuses] = await Promise.all([
    getAllBuilders(),
    getCampuses(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 md:space-y-8 md:py-10 lg:px-8">
      <BackButton fallbackHref="/discover" label="Back" />

      <SectionHeader
        title="Builders"
        subtitle="Students shipping software, tools, and startups across campuses"
      />

      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-3xl bg-[#EFEFF2]/70" />
        }
      >
        <BuildersDirectory builders={builders} campuses={campuses} />
      </Suspense>
    </div>
  );
}
