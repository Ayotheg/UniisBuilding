import Link from "next/link";
import LegalDocShell from "@/components/legal/LegalDocShell";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How UniBuilds collects, uses, and protects your account, profile, and submission information.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalDocShell
      active="privacy"
      title="Privacy Policy"
      subtitle="UniBuilds is a campus directory for discovering student-built software, tools, startups, builders, and tech communities. Here is what we collect, how we use it, and the control you have."
    >
      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          1. Information We Collect
        </h2>
        <p>We only collect what is needed to run UniBuilds:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Account Information:
            </strong>{" "}
            When you sign in with Google, we receive your name, email address,
            and profile photo. Your email address is kept private and is never
            shown on public pages.
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Builder Profile Information:
            </strong>{" "}
            Information you choose to add or edit in{" "}
            <Link href="/profile" className="text-[#1D4ED8] underline underline-offset-2">
              /profile
            </Link>
            , including your <code className="font-mono text-[13px]">@handle</code>,
            university/campus, short bio, optional custom profile photo, and
            optional social links (X/Twitter, GitHub, LinkedIn, website).
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Submissions &amp; Activity:
            </strong>{" "}
            Products you submit (name, tagline, description, live URL, logo,
            category, co-builder tags), communities or campuses you submit for
            review, products you upvote, and builder story nominations you send
            to our editorial team (which may include a WhatsApp number provided
            for interview outreach).
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Essential Session &amp; View Data:
            </strong>{" "}
            Strictly necessary cookies to keep you signed in, and lightweight
            session-based deduplication to count story views. We do not run
            third-party ad trackers or sell your personal data.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          2. How We Use Your Information
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Authenticate your account and display your builder profile,
            products, and campus rankings.
          </li>
          <li>
            Review and approve submitted products, communities, and university
            listings.
          </li>
          <li>
            Prevent abuse and keep rankings fair (for example, preventing
            duplicate or self-upvotes).
          </li>
          <li>
            Send account-related notifications (such as product approval alerts)
            and optional platform updates/newsletters when you opt in.
          </li>
          <li>
            Contact nominated builders for editorial interviews when submitted
            for a Builder Story.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          3. Email Updates &amp; Newsletter
        </h2>
        <p>
          We use{" "}
          <a
            href="mailto:hello@unibuilds.live"
            className="text-[#1D4ED8] underline underline-offset-2"
          >
            hello@unibuilds.live
          </a>{" "}
          for platform notifications, product updates, and our newsletter. You
          stay in control of marketing and update emails: you can turn{" "}
          <strong className="font-semibold text-[#0B0C0E]">
            Weekly Digest &amp; Updates
          </strong>{" "}
          on or off at any time in your{" "}
          <Link href="/profile" className="text-[#1D4ED8] underline underline-offset-2">
            /profile
          </Link>{" "}
          notification settings, or click unsubscribe in any email we send.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          4. Public vs. Private Information
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Public by default:
            </strong>{" "}
            Approved products, campus pages, and public builder profiles (name,{" "}
            <code className="font-mono text-[13px]">@handle</code>, photo,
            campus, bio, social links, and shipped products).
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">Private:</strong>{" "}
            Your email address, notification preferences, and moderation notes
            are never displayed publicly.
          </li>
          <li>
            <strong className="font-semibold text-[#0B0C0E]">
              Profile visibility:
            </strong>{" "}
            You can hide your profile from public builder listings at any time
            by turning off{" "}
            <strong className="font-semibold text-[#0B0C0E]">
              Public builder profile
            </strong>{" "}
            in{" "}
            <Link href="/profile" className="text-[#1D4ED8] underline underline-offset-2">
              /profile
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          5. Infrastructure &amp; Security
        </h2>
        <p>
          We use secure third-party cloud infrastructure providers for
          authentication, data storage, media hosting, and web delivery. We
          apply access controls and encryption in transit to protect your
          information.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          6. Data Retention &amp; Deleting Your Account
        </h2>
        <p>
          You can edit your profile or delete any product you submitted at any
          time directly in the app. You can also{" "}
          <strong className="font-semibold text-[#0B0C0E]">
            permanently delete your account
          </strong>{" "}
          at any time from{" "}
          <Link href="/profile" className="text-[#1D4ED8] underline underline-offset-2">
            /profile
          </Link>{" "}
          &rarr; Delete account. Deleting your account removes your account
          credentials, builder profile, uploaded images, and associated
          submissions and upvotes.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          7. Your Rights
        </h2>
        <p>
          In line with the Nigeria Data Protection Act (NDPA 2023) and
          applicable international data protection laws, you have the right to
          access, correct, or delete your personal data, opt out of email
          updates, or ask questions by emailing{" "}
          <a
            href="mailto:hello@unibuilds.live"
            className="text-[#1D4ED8] underline underline-offset-2"
          >
            hello@unibuilds.live
          </a>
          .
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-title text-[19px] font-bold tracking-[-0.02em] text-[#0B0C0E]">
          8. Updates to This Policy
        </h2>
        <p>
          We may update this policy as UniBuilds grows, and any material changes
          will be reflected on this page.
        </p>
      </section>
    </LegalDocShell>
  );
}
