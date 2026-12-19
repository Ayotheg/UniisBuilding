import { getCampuses } from "@/lib/queries";
import BackButton from "@/components/ui/BackButton";
import SectionHeader from "@/components/ui/SectionHeader";
import ClaimCampusDirectory from "@/components/campus/ClaimCampusDirectory";

export const metadata = {
  title: "Put Your Campus on the Map",
  description:
    "Search Nigerian universities to see which campuses are already live on UniBuilds or put your university on the map.",
};

export default async function ClaimCampusPage() {
  const campuses = await getCampuses();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 md:space-y-8 md:py-10 lg:px-8">
      <BackButton fallbackHref="/campuses" label="Back" />

      <SectionHeader
        title="Put your campus on the map"
        subtitle="Search for your university—see if it's already live or claim it in one tap"
      />

      <ClaimCampusDirectory liveCampuses={campuses} />
    </div>
  );
}
