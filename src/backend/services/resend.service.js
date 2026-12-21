/**
 * Resend Audience Sync Service
 *
 * Syncs users who explicitly opt in/out of "Product updates & weekly digest"
 * in `/profile` with your Resend Audience via the Resend REST API.
 *
 * Required env vars (Vercel / .env.local):
 * - RESEND_API_KEY
 * - RESEND_AUDIENCE_ID
 *
 * Gracefully no-ops when env vars are not configured yet.
 */

const RESEND_API_BASE = "https://api.resend.com";

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const audienceId = process.env.RESEND_AUDIENCE_ID?.trim() || "";
  return {
    apiKey,
    audienceId,
    configured: Boolean(apiKey && audienceId),
  };
}

function splitName(fullName = "") {
  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return {
    firstName: parts[0] || undefined,
    lastName: parts.length > 1 ? parts.slice(1).join(" ") : undefined,
  };
}

export async function addContactToResendAudience({ email, name }) {
  const { apiKey, audienceId, configured } = getResendConfig();
  if (!configured || !email) {
    return { skipped: true };
  }

  const { firstName, lastName } = splitName(name);

  try {
    const res = await fetch(
      `${RESEND_API_BASE}/audiences/${encodeURIComponent(audienceId)}/contacts`,
      {
        method: "POST",
        signal: AbortSignal.timeout(4000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          ...(firstName ? { first_name: firstName } : {}),
          ...(lastName ? { last_name: lastName } : {}),
          unsubscribed: false,
        }),
      }
    );

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        `[UniBuilds] Resend add contact warning (${res.status}):`,
        body
      );
      return { ok: false, status: res.status };
    }

    return { ok: true };
  } catch (err) {
    console.error(
      "[UniBuilds] Resend add contact failed:",
      err?.message || err
    );
    return { ok: false };
  }
}

export async function removeContactFromResendAudience(email) {
  const { apiKey, audienceId, configured } = getResendConfig();
  if (!configured || !email) {
    return { skipped: true };
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    const res = await fetch(
      `${RESEND_API_BASE}/audiences/${encodeURIComponent(audienceId)}/contacts/${encodeURIComponent(cleanEmail)}`,
      {
        method: "DELETE",
        signal: AbortSignal.timeout(4000),
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    // 404 simply means the contact wasn't on the audience list
    if (!res.ok && res.status !== 404) {
      const body = await res.text().catch(() => "");
      console.error(
        `[UniBuilds] Resend remove contact warning (${res.status}):`,
        body
      );
      return { ok: false, status: res.status };
    }

    return { ok: true };
  } catch (err) {
    console.error(
      "[UniBuilds] Resend remove contact failed:",
      err?.message || err
    );
    return { ok: false };
  }
}

/**
 * Sends a 1-to-1 Welcome Email using a published Resend Dashboard Template.
 * Triggered once when a brand-new user signs in for the first time.
 *
 * Required env vars:
 * - RESEND_API_KEY
 * - RESEND_FROM_EMAIL (e.g. "UniBuilds <hello@unibuilds.dev>")
 * - RESEND_WELCOME_TEMPLATE_ID (Template ID from Resend -> Templates)
 */
export async function sendWelcomeEmail({ email, name }) {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "";
  const templateId = process.env.RESEND_WELCOME_TEMPLATE_ID?.trim() || "";

  if (!apiKey || !fromEmail || !templateId || !email) {
    return { skipped: true };
  }

  const { firstName } = splitName(name);

  try {
    const res = await fetch(`${RESEND_API_BASE}/emails`, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email.trim().toLowerCase()],
        template: {
          id: templateId,
          variables: {
            name: firstName || "Builder",
          },
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        `[UniBuilds] Resend welcome email warning (${res.status}):`,
        body
      );
      return { ok: false, status: res.status };
    }

    return { ok: true };
  } catch (err) {
    console.error(
      "[UniBuilds] Resend welcome email failed:",
      err?.message || err
    );
    return { ok: false };
  }
}

/**
 * Sends a 1-to-1 Product Approved Email using a published Resend Dashboard Template.
 * Triggered when an admin approves a product in `/admin` (respecting `notify_approvals`).
 *
 * Required env vars:
 * - RESEND_API_KEY
 * - RESEND_FROM_EMAIL (e.g. "UniBuilds <hello@unibuilds.dev>")
 * - RESEND_APPROVAL_TEMPLATE_ID (Template ID from Resend -> Templates)
 */
export async function sendProductApprovedEmail({
  email,
  name,
  productName,
  productSlug,
  campusName,
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "";
  const templateId = process.env.RESEND_APPROVAL_TEMPLATE_ID?.trim() || "";

  if (!apiKey || !fromEmail || !templateId || !email || !productName) {
    return { skipped: true };
  }

  const { firstName } = splitName(name);
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://unibuilds.dev"
  ).replace(/\/+$/, "");
  const productUrl = productSlug
    ? `${siteUrl}/product/${encodeURIComponent(productSlug)}`
    : `${siteUrl}/discover`;

  try {
    const res = await fetch(`${RESEND_API_BASE}/emails`, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email.trim().toLowerCase()],
        template: {
          id: templateId,
          variables: {
            name: firstName || "Builder",
            product_name: String(productName).trim(),
            product_url: productUrl,
            campus_name: campusName ? String(campusName).trim() : "UniBuilds",
          },
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        `[UniBuilds] Resend approval email warning (${res.status}):`,
        body
      );
      return { ok: false, status: res.status };
    }

    return { ok: true };
  } catch (err) {
    console.error(
      "[UniBuilds] Resend approval email failed:",
      err?.message || err
    );
    return { ok: false };
  }
}
