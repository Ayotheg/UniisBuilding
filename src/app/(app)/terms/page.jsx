import Link from "next/link";
import LegalDocShell from "@/components/legal/LegalDocShell";

export const metadata = {
  title: "Terms of Service",
  description: "Terms and rules for using UniBuilds, submitting products, and participating in campus rankings.",
};

export default function TermsOfServicePage() {
  return (
    <LegalDocShell
      active="terms"
      title="Terms of Service"
      subtitle="By accessing or using UniBuilds, you agree to these terms."
    >
      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          1. What UniBuilds Is
        </h2>
        <p>
          UniBuilds is a public directory and editorial platform showcasing
          student-built products, builders, and tech communities across
          universities. You can browse as a guest or sign in to create a builder
          profile, submit products or communities, and upvote builds.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          2. Your Account
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>You are responsible for activity under your account.</li>
          <li>
            Choose a respectful{" "}
            <code className="font-mono text-[13px]">@handle</code> and do not
            impersonate another student, builder, university, or tech community.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          3. Submissions &amp; Content Ownership
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              You keep ownership
            </strong>{" "}
            of the products, logos, descriptions, and links you submit.
          </li>
          <li>
            By submitting content to UniBuilds, you grant us a non-exclusive,
            royalty-free license to display, format, and feature your submission
            across UniBuilds pages, campus leaderboards, and editorial stories
            (with attribution to you and any tagged co-builders).
          </li>
          <li>
            You confirm that you built (or have permission to list) the product
            or community you submit, and that your submission does not infringe
            anyone else&apos;s intellectual property or contain malicious links,
            scams, or illegal content.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          4. Fair Ranking &amp; Anti-Manipulation
        </h2>
        <p>
          UniBuilds rankings reflect genuine student and community support. You
          agree not to use bots, scripts, or multiple/fake accounts to inflate
          upvotes or views, or attempt to bypass self-upvote protections. We
          reserve the right to remove manipulated upvotes, unapprove listings,
          or suspend accounts that abuse the ranking system.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          5. Moderation &amp; Removal
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Submitted products, communities, and new university requests are
            reviewed before appearing publicly.
          </li>
          <li>
            We may reject, adjust categorization of, or remove any submission
            that violates these Terms or our{" "}
            <Link
              href="/guidelines"
              className="text-[#1D4ED8] underline underline-offset-2"
            >
              Community Guidelines
            </Link>
            .
          </li>
          <li>
            Builders may permanently delete their own submitted products or
            their entire account at any time.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          6. External Links &amp; Disclaimer
        </h2>
        <p>
          UniBuilds links to external websites, apps, and community groups built
          and operated by students and third parties. We do not control or
          guarantee the availability, security, or accuracy of external sites.
          UniBuilds is provided &ldquo;as is&rdquo; without warranties of any
          kind.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          7. Contact
        </h2>
        <p>
          For takedown requests, copyright concerns, or general questions, reach
          out to{" "}
          <a
            href="mailto:hello@unibuilds.live"
            className="text-[#1D4ED8] underline underline-offset-2"
          >
            hello@unibuilds.live
          </a>
          .
        </p>
      </section>
    </LegalDocShell>
  );
}
