import BackButton from "@/components/ui/BackButton";

export default function LegalDocShell({
  title,
  subtitle,
  children,
}) {
  return (
    <div className="-mb-16 w-full min-h-[calc(100vh-4rem)] bg-white">
      <div className="mx-auto max-w-2xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12 lg:px-8 space-y-8">
        <div>
          <BackButton fallbackHref="/discover" label="Back" />
        </div>

        <article className="space-y-8">
          <header className="space-y-3 border-b border-[#F0F1F4] pb-7">
            <h1 className="font-title text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-[#0B0C0E]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[15.5px] leading-relaxed text-[#6B7280]">
                {subtitle}
              </p>
            )}
          </header>

          <div className="space-y-7 text-[15px] leading-[1.75] text-[#3F4450]">
            {children}
          </div>

          <footer className="border-t border-[#F0F1F4] pt-6 text-[13px] text-[#525866] flex flex-wrap items-center justify-between gap-2">
            <span>Questions or requests?</span>
            <a
              href="mailto:hello@unibuilds.live"
              className="font-mono text-[12.5px] font-medium text-[#0B0C0E] underline decoration-[#D5D8E0] underline-offset-4 hover:decoration-[#0B0C0E]"
            >
              hello@unibuilds.live
            </a>
          </footer>
        </article>
      </div>
    </div>
  );
}
