import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";
import { getStories } from "@/lib/queries";
import SectionHeader from "@/components/ui/SectionHeader";
import Pill from "@/components/ui/Pill";
import Avatar from "@/components/ui/Avatar";
import BackButton from "@/components/ui/BackButton";
import StoryViewCounter from "@/components/stories/StoryViewCounter";

export const metadata = {
  title: "Top Builder Stories",
  description:
    "Spotlights and interviews with student engineers, designers, and founders shipping real campus products.",
};

export default async function StoriesIndexPage() {
  const stories = await getStories();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 md:space-y-8 md:py-10 lg:px-8">
      <BackButton fallbackHref="/discover" label="Back" />

      <SectionHeader
        title="Builder stories"
        subtitle="Inside the dorm rooms and faculty corridors where campus tools get shipped"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {stories.map((story) => (
          <Link
            key={story.slug}
            href={`/stories/${story.slug}`}
            className="card-ring group flex flex-col justify-between overflow-hidden rounded-3xl bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D5D8E0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Pill dotColor={story.campusColor}>{story.campusShort}</Pill>
                <div className="flex items-center gap-2.5">
                  <StoryViewCounter
                    slug={story.slug}
                    initialViews={story.views ?? 0}
                  />
                  <span className="text-[#D5D8E0]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-[#8C93A3]">
                    {story.readTime}
                  </span>
                </div>
              </div>

              <h2 className="font-title text-[19px] font-bold leading-snug tracking-[-0.025em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                {story.title || `“${story.quote}”`}
              </h2>

              <p className="line-clamp-2 text-[13.5px] leading-relaxed text-[#6B7280]">
                “{story.quote}”
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#F0F1F4] pt-3.5 text-[13px]">
              <span className="flex min-w-0 items-center gap-2 font-medium text-[#3F4450]">
                <Avatar
                  src={story.avatarUrl}
                  name={story.authorFullName || story.author}
                  initials={story.initials}
                  bg={story.portraitBg}
                  size="sm"
                  className="!h-6 !w-6 !text-[10px]"
                />
                <span className="truncate">
                  {story.authorFullName || story.author}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#1D4ED8]">
                <span>Read</span>
                <ArrowUpRight
                  size={14}
                  weight="regular"
                  className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
