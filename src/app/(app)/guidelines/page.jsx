import Link from "next/link";
import LegalDocShell from "@/components/legal/LegalDocShell";

export const metadata = {
  title: "Community & Submission Guidelines",
  description:
    "How to get your student-built product or campus tech community approved on UniBuilds, and how campus rankings work.",
};

export default function GuidelinesPage() {
  return (
    <LegalDocShell
      active="guidelines"
      title="Community & Submission Guidelines"
      subtitle="A quick guide to getting your product or campus tech community approved smoothly on UniBuilds."
    >
      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          What Gets Approved
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Real student builds:
            </strong>{" "}
            Web apps, mobile apps, browser extensions, developer tools, AI
            tools, hardware/IoT projects, or startups built by university
            students (or recent campus teams).
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              A working live link:
            </strong>{" "}
            Your URL should load cleanly (live app, landing page, app store
            link, or public demo).
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Clear presentation:
            </strong>{" "}
            A sharp 1-line tagline, honest description, clean logo, and accurate
            campus selection.
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Co-builders:
            </strong>{" "}
            Built it as a team? Tag your co-builders by{" "}
            <code className="font-mono text-[13px]">@username</code> (even
            across different universities) so the product appears on
            everyone&apos;s profile.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          What Gets Rejected
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Broken links, empty placeholders, or &ldquo;coming soon&rdquo; pages
            with nothing shipped yet.
          </li>
          <li>
            Spam, phishing, crypto/betting promos, adult/NSFW content, or
            plagiarized clones.
          </li>
          <li>Fake accounts or coordinated upvote manipulation.</li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          Campus Communities
        </h2>
        <p>
          Verified student tech clubs (e.g., GDG on Campus, NACOS chapters,
          AI/Design/Web3 clubs, builder circles) can submit their official
          invite or hub link at{" "}
          <Link
            href="/submit?type=community"
            className="text-[#1D4ED8] underline underline-offset-2"
          >
            /submit?type=community
          </Link>
          . Approved communities appear on their university&apos;s campus page.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          How Rankings Work
        </h2>
        <p>
          Campus leaderboards rank universities by{" "}
          <strong className="font-semibold text-[#0B0C0E]">
            approved shipped products
          </strong>{" "}
          and{" "}
          <strong className="font-semibold text-[#0B0C0E]">
            peer upvotes
          </strong>
          . The green ▲, red ▼, and neutral — movement indicators reflect real{" "}
          <strong className="font-semibold text-[#0B0C0E]">
            7-day rank changes
          </strong>{" "}
          based on products shipped and upvotes earned over the past week.
        </p>
      </section>
    </LegalDocShell>
  );
}
