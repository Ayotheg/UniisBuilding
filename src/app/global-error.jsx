"use client";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F7F8] text-[#0B0C0E] font-sans antialiased flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#EFEFF2] bg-white p-8 text-center shadow-sm space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
              Something went wrong
            </h1>
            <p className="text-[14px] leading-relaxed text-[#6B7280]">
              UniBuilds hit an unexpected snag. Reload to get back on track.
            </p>
          </div>
          <div className="flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => reset()}
              className="h-10 rounded-xl bg-[#0B0C0E] px-5 text-[13.5px] font-medium text-white hover:bg-[#1E2026] cursor-pointer"
            >
              Try again
            </button>
            <a
              href="/discover"
              className="inline-flex h-10 items-center rounded-xl border border-[#E2E4E9] bg-[#FAFAFC] px-5 text-[13.5px] font-medium text-[#0B0C0E] hover:bg-[#EFEFF2]"
            >
              Go to Discover
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
