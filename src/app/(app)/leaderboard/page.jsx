import { getCampuses } from "@/lib/queries";
import BackButton from "@/components/ui/BackButton";
import LeaderboardSection from "@/components/discover/LeaderboardSection";

export const metadata = {
  title: "Campus Leaderboard",
  description:
    "Live rankings of Nigerian universities by student-built products shipped and peer upvotes earned on UniBuilds.",
};

export default async function LeaderboardPage() {
  const campuses = await getCampuses();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 md:space-y-8 md:py-10 lg:px-8">
      <BackButton fallbackHref="/discover" label="Back" />

      <LeaderboardSection campuses={campuses} searchable={true} />
    </div>
  );
}
