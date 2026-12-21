import Link from "next/link";
import {
  ArrowUpRight,
  TerminalWindow,
  CirclesThreePlus,
  RocketLaunch,
  UsersThree,
  Plus,
} from "@phosphor-icons/react/dist/ssr";
import Avatar from "@/components/ui/Avatar";
import LogoTile from "@/components/ui/LogoTile";

function getCommunityMeta(name = "") {
  const lower = name.toLowerCase();
  if (lower.includes("hub") || lower.includes("accelerat") || lower.includes("lab")) {
    return { Icon: RocketLaunch, kind: "Startup & Innovation Hub" };
  }
  if (lower.includes("gdg") || lower.includes("dsc") || lower.includes("google")) {
    return { Icon: CirclesThreePlus, kind: "Google Developer Group" };
  }
  if (
    lower.includes("dev") ||
    lower.includes("tech") ||
    lower.includes("ecx") ||
    lower.includes("circle")
  ) {
    return { Icon: TerminalWindow, kind: "Student Builder Guild" };
  }
  return { Icon: UsersThree, kind: "Campus Tech Community" };
}

export default function CampusEcosystem({ campus, builders = [] }) {
  // Only show verified shippers (>= 1 approved product), ranked by merit
  const rankedBuilders = builders
    .filter((b) => (b.products?.length ?? 0) > 0)
    .sort((a, b) => {
    if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) {
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    }
    const aUpvotes = (a.products || []).reduce((s, p) => s + (p.upvotes || 0), 0);
    const bUpvotes = (b.products || []).reduce((s, p) => s + (p.upvotes || 0), 0);
    if (bUpvotes !== aUpvotes) return bUpvotes - aUpvotes;
    return (b.products?.length ?? 0) - (a.products?.length ?? 0);
  });

  const MAX_VISIBLE_BUILDERS = 5;
  const visibleBuilders = rankedBuilders.slice(0, MAX_VISIBLE_BUILDERS);
  const hasMoreBuilders = rankedBuilders.length > MAX_VISIBLE_BUILDERS;
  const campusBuildersHref = `/builders?campus=${encodeURIComponent(campus.slug)}`;

  return (
    <section
      aria-label={`${campus.short} builders and communities`}
      className="grid grid-cols-1 gap-5 pt-4 lg:grid-cols-12 lg:gap-6"
    >
      {/* Left Bento Panel: Builders from Campus */}
      <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/70 p-2">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-3.5 pt-2.5 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-title text-[17px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                Builders at {campus.short}
              </h2>
              <span className="rounded-full bg-white px-2 py-0.5 font-numbers tabular-nums text-[11px] font-semibold text-[#525866] shadow-2xs">
                {rankedBuilders.length}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Student engineers & founders shipping live tools on campus
            </p>
          </div>

          <Link
            href={campusBuildersHref}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#3F4450] shadow-2xs transition-colors duration-150 hover:text-[#0B0C0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span>All</span>
            <ArrowUpRight size={13} weight="regular" />
          </Link>
        </div>

        {/* Inner White Roster Sleeve */}
        {visibleBuilders.length > 0 ? (
          <div className="divide-y divide-[#F0F1F4] overflow-hidden rounded-[20px] border border-[#E8E9EF] bg-white">
            {visibleBuilders.map((builder) => {
              const shippedCount = builder.products?.length ?? 0;

              return (
                <Link
                  key={builder.handle}
                  href={`/builder/${builder.handle}`}
                  className="group flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      src={builder.avatarUrl}
                      name={builder.name}
                      initials={builder.initials}
                      bg={builder.avatarBg}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-title text-[15px] font-bold tracking-[-0.015em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                          {builder.name}
                        </p>
                        <span className="hidden sm:inline font-mono text-[11.5px] text-[#8C93A3]">
                          @{builder.handle}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[12.5px] text-[#6B7280]">
                        Built{" "}
                        <span className="font-medium text-[#3F4450]">
                          {builder.featuredProduct}
                        </span>
                        {shippedCount > 1 && (
                          <span className="text-[#8C93A3]">
                            {" "}
                            · {shippedCount} shipped
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Overlapping shipped product squircle badges */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    {builder.products?.length > 0 && (
                      <div className="flex -space-x-1.5">
                        {builder.products.slice(0, 3).map((prod) => (
                          <LogoTile
                            key={prod.slug}
                            logo={prod.logo}
                            name={prod.name}
                            category={prod.category}
                            darkLogoWell={prod.darkLogoWell}
                            size="sm"
                            className="ring-2 ring-white"
                          />
                        ))}
                      </div>
                    )}
                    <ArrowUpRight
                      size={15}
                      weight="regular"
                      className="text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
                    />
                  </div>
                </Link>
              );
            })}

            {/* View full campus builders list when more than 5 */}
            {hasMoreBuilders && (
              <Link
                href={campusBuildersHref}
                className="group flex items-center justify-between gap-2 bg-[#FAFAFC] px-4 py-3 text-[13px] font-medium text-[#0B0C0E] transition-colors duration-150 hover:bg-[#F4F5F8]"
              >
                <span>
                  View all {rankedBuilders.length} {campus.short} builders
                </span>
                <ArrowUpRight
                  size={14}
                  weight="regular"
                  className="text-[#6B7280] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0C0E]"
                />
              </Link>
            )}

            {/* Subtle claim footer row */}
            <Link
              href={`/submit?campus=${campus.slug}`}
              className="group flex items-center justify-between gap-2 bg-[#FAFAFC]/70 px-4 py-2.5 text-[12.5px] font-medium text-[#6B7280] transition-colors duration-150 hover:bg-[#FAFAFC] hover:text-[#0B0C0E]"
            >
              <span>Building something at {campus.short}?</span>
              <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
                <Plus size={12} weight="bold" />
                <span>Claim builder spot</span>
              </span>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#DDE0E8] bg-white px-5 py-8 text-center">
            <Avatar
              initials={campus.short.slice(0, 2).toUpperCase()}
              bg={campus.color || "#0B0C0E"}
              size="md"
              className="opacity-90"
            />
            <p className="mt-3 font-title text-[15px] font-bold text-[#0B0C0E]">
              Be the first featured builder at {campus.short}
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] text-[#6B7280]">
              Submit a live campus product to claim your builder profile on this
              board.
            </p>
            <Link
              href={`/submit?campus=${campus.slug}`}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[12.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
            >
              <Plus size={14} weight="bold" />
              <span>Submit a product</span>
            </Link>
          </div>
        )}
      </div>

      {/* Right Bento Panel: Communities & Hubs */}
      <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#E8E9EF] bg-[#F1F2F6]/70 p-2">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-3.5 pt-2.5 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-title text-[17px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
                Communities & Hubs
              </h2>
              <span className="rounded-full bg-white px-2 py-0.5 font-numbers tabular-nums text-[11px] font-semibold text-[#525866] shadow-2xs">
                {campus.communities.length}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Clubs, dev circles & startup hubs on campus
            </p>
          </div>
        </div>

        {/* Inner White Communities Sleeve */}
        {campus.communities.length > 0 ? (
          <div className="divide-y divide-[#F0F1F4] overflow-hidden rounded-[20px] border border-[#E8E9EF] bg-white">
            {campus.communities.map((comm) => {
              const { Icon, kind } = getCommunityMeta(comm.name);
              return (
                <a
                  key={comm.name}
                  href={comm.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFC] focus:outline-none focus-visible:bg-[#FAFAFC]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Samsung-squircle community emblem */}
                    <span className="samsung-squircle-stage relative flex h-10 w-10 shrink-0 items-center justify-center text-[#181A1F]">
                      <Icon size={19} weight="duotone" />
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-white"
                        style={{ backgroundColor: campus.color }}
                      />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate font-title text-[14.5px] font-bold tracking-[-0.015em] text-[#0B0C0E] group-hover:text-[#1D4ED8] transition-colors duration-150">
                        {comm.name}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[#6B7280]">
                        {kind}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#F4F5F8] px-2.5 text-[11.5px] font-medium text-[#3F4450] transition-colors duration-150 group-hover:bg-[#0B0C0E] group-hover:text-white">
                    <span>Visit</span>
                    <ArrowUpRight size={12} weight="bold" />
                  </span>
                </a>
              );
            })}

            {/* Subtle add-community footer row */}
            <Link
              href={`/submit?type=community&campus=${campus.slug}`}
              className="group flex items-center justify-between gap-2 bg-[#FAFAFC]/70 px-4 py-2.5 text-[12.5px] font-medium text-[#6B7280] transition-colors duration-150 hover:bg-[#FAFAFC] hover:text-[#0B0C0E]"
            >
              <span>Lead a student club?</span>
              <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
                <Plus size={12} weight="bold" />
                <span>Add community</span>
              </span>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#DDE0E8] bg-white px-5 py-8 text-center">
            <span className="samsung-squircle-stage flex h-11 w-11 items-center justify-center text-[#181A1F]">
              <UsersThree size={20} weight="duotone" />
            </span>
            <p className="mt-3 font-title text-[15px] font-bold text-[#0B0C0E]">
              No communities listed at {campus.short} yet
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] text-[#6B7280]">
              Lead a tech club, GDG chapter, or startup hub? Put your community
              link here.
            </p>
            <Link
              href={`/submit?type=community&campus=${campus.slug}`}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0C0E] px-3.5 text-[12.5px] font-medium text-white transition-colors duration-150 hover:bg-[#1E2026]"
            >
              <Plus size={14} weight="bold" />
              <span>Add community</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
