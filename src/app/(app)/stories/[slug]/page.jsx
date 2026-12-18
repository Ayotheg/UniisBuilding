import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getStories, getStoryBySlug } from "@/lib/queries";
import Avatar from "@/components/ui/Avatar";
import BackButton from "@/components/ui/BackButton";
import LogoTile from "@/components/ui/LogoTile";
import UpvoteButton from "@/components/ui/UpvoteButton";
import Pill from "@/components/ui/Pill";
import StoryViewCounter from "@/components/stories/StoryViewCounter";

/**
 * Strip unsafe script/iframe tags and inline event handlers from stored HTML
 * before rendering Tiptap content on the server.
 */
function sanitizeStoryHtml(rawHtml = "") {
  if (!rawHtml) return "";
  return rawHtml
    .replace(/<(script|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|input)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export async function generateStaticParams() {
  const stories = await getStories();
  if (!stories.length) return [{ slug: "__placeholder__" }];
  return stories.map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const story = await getStoryBySlug(slug);
  if (!story) {
    return { title: "Story not found" };
  }

  return {
    title: story.title || `${story.author} (${story.campusShort})`,
    description: story.quote,
    openGraph: {
      title: story.title || story.quote,
      description: story.quote,
      type: "article",
    },
  };
}

export default async function StoryDetailPage({ params }) {
  const { slug } = await params;
  const story = await getStoryBySlug(slug);
  if (!story) notFound();

  const safeHtml = sanitizeStoryHtml(story.contentMd);
  const featuredProduct = story.product;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.title || story.quote,
    description: story.quote,
    author: {
      "@type": "Person",
      name: story.authorFullName || story.author,
    },
    publisher: {
      "@type": "Organization",
      name: "UniBuilds",
    },
  };

  return (
    <article className="mx-auto max-w-2xl px-4 py-8 sm:px-6 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Clean Top Row: Back + Campus Pill only */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <BackButton fallbackHref="/stories" label="Back" />

        <Link href={`/campus/${story.campusSlug}`} className="shrink-0">
          <Pill dotColor={story.campusColor}>{story.campusShort}</Pill>
        </Link>
      </div>

      {/* Editorial Headline */}
      <header className="space-y-5">
        <h1 className="font-title text-[26px] sm:text-[36px] font-bold leading-[1.14] tracking-[-0.03em] text-[#0B0C0E]">
          {story.title || `“${story.quote}”`}
        </h1>

        {/* Builder Attribution + Read Time & Views */}
        <div className="flex items-center justify-between gap-3 border-y border-[#E8E8EC] py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar
              src={story.avatarUrl}
              name={story.authorFullName || story.author}
              initials={story.initials}
              bg={story.portraitBg || "#181A1F"}
              size="md"
            />
            <div className="min-w-0">
              {story.builderHandle ? (
                <Link
                  href={`/builder/${story.builderHandle}`}
                  className="block truncate font-title text-[15px] font-bold text-[#0B0C0E] hover:text-[#1D4ED8] transition-colors duration-150"
                >
                  {story.authorFullName || story.author}
                </Link>
              ) : (
                <p className="truncate font-title text-[15px] font-bold text-[#0B0C0E]">
                  {story.authorFullName || story.author}
                </p>
              )}
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-[#6B7280]">
                <span className="whitespace-nowrap font-mono text-[11.5px] text-[#8C93A3]">
                  {story.readTime}
                </span>
                <span className="text-[#CBD0DC]" aria-hidden="true">
                  ·
                </span>
                <StoryViewCounter
                  slug={story.slug}
                  initialViews={story.views ?? 0}
                  track={true}
                  showLabel={true}
                />
              </div>
            </div>
          </div>

          {featuredProduct && (
            <a
              href={featuredProduct.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[13px] font-medium text-white hover:bg-[#1E2026]"
            >
              <span>Try {featuredProduct.name}</span>
              <ArrowUpRight size={14} weight="bold" />
            </a>
          )}
        </div>
      </header>

      {/* Story Body (Tiptap HTML) */}
      {safeHtml ? (
        <div
          className="story-prose mt-8"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      ) : (
        <div className="story-prose mt-8">
          <blockquote>
            <p>“{story.quote}”</p>
          </blockquote>
        </div>
      )}

      {/* Synced Featured Campus Product Callout at Bottom of Article */}
      {featuredProduct && (
        <aside
          aria-label="Featured campus product"
          className="mt-10 rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/80 p-2"
        >
          <div className="px-3.5 pt-2 pb-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#8C93A3]">
            Product featured in this story
          </div>
          <div className="flex flex-col gap-4 rounded-[20px] border border-[#E8E9EF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <LogoTile
                logo={featuredProduct.logo}
                name={featuredProduct.name}
                category={featuredProduct.category}
                darkLogoWell={featuredProduct.darkLogoWell}
                size="lg"
              />
              <div className="min-w-0">
                <Link
                  href={`/product/${featuredProduct.slug}`}
                  className="inline-flex items-center gap-1 font-title text-[17px] font-bold text-[#0B0C0E] hover:text-[#1D4ED8]"
                >
                  <span>{featuredProduct.name}</span>
                  <ArrowUpRight size={15} weight="regular" />
                </Link>
                <p className="mt-0.5 line-clamp-1 text-[13.5px] text-[#6B7280]">
                  {featuredProduct.tagline}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <UpvoteButton
                initialCount={featuredProduct.upvotes}
                productSlug={featuredProduct.slug}
                productName={featuredProduct.name}
              />
            </div>
          </div>
        </aside>
      )}
    </article>
  );
}
