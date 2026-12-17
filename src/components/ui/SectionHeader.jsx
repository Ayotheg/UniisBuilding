import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";

export default function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionHref,
  actionVariant = "link", // "link" | "subtle"
  rightSlot = null,
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="font-title text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#0B0C0E] leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-[14px] sm:text-[15px] text-[#6B7280] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {rightSlot ? (
        <div className="shrink-0">{rightSlot}</div>
      ) : actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className={`inline-flex items-center gap-1 text-[14px] font-medium transition-colors duration-150 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg ${
            actionVariant === "subtle"
              ? "text-[#3F4450] hover:text-[#0B0C0E]"
              : "text-[#1D4ED8] hover:text-[#1E40AF]"
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowUpRight size={15} weight="regular" />
        </Link>
      ) : null}
    </div>
  );
}
