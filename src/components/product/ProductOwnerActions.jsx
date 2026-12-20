"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash, X } from "@phosphor-icons/react";
import { useUserProfile, fetchUserProfile } from "@/lib/userProfileStore";

/**
 * Shown on `/product/[slug]` ONLY to the builder who submitted the product (or an admin).
 * Allows permanently deleting the product with typed `DELETE` confirmation.
 */
export default function ProductOwnerActions({
  productSlug,
  productName,
  builderHandle,
  campusSlug,
}) {
  const router = useRouter();
  const { profile, authenticated, hydrated } = useUserProfile();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !deleting) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, deleting]);

  if (!hydrated || !authenticated) return null;

  const isOwner =
    Boolean(profile?.handle) &&
    Boolean(builderHandle) &&
    profile.handle.toLowerCase() === builderHandle.toLowerCase();
  const isAdmin = profile?.role === "admin";

  if (!isOwner && !isAdmin) return null;

  const handleDelete = async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: "DELETE" }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || "Could not delete product.");
        setDeleting(false);
        return;
      }

      await fetchUserProfile({ force: true }).catch(() => {});
      setModalOpen(false);
      router.replace(
        data?.campusSlug
          ? `/campus/${data.campusSlug}`
          : campusSlug
            ? `/campus/${campusSlug}`
            : "/discover"
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(err?.message || "Could not delete product.");
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-end border-t border-[#F0F1F4] pt-4">
        <button
          type="button"
          onClick={() => {
            setErrorMsg("");
            setConfirmText("");
            setModalOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.08] px-3.5 text-[13px] font-medium text-[#C83E4D] transition-colors duration-150 hover:bg-[#C83E4D]/15 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C83E4D]"
        >
          <Trash size={15} weight="bold" />
          <span>Delete product</span>
        </button>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Delete ${productName}`}
          onClick={() => !deleting && setModalOpen(false)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-5 sm:p-6 shadow-xl sm:rounded-3xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C83E4D]/12 text-[#C83E4D]">
                  <Trash size={20} weight="duotone" />
                </span>
                <div>
                  <h2 className="font-title text-[18px] font-bold text-[#0B0C0E]">
                    Delete {productName}?
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280]">
                    This permanently removes the product from UniBuilds.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
              >
                <X size={18} weight="regular" />
              </button>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[#3F4450]">
              All upvotes and co-builder links attached to{" "}
              <strong className="font-semibold text-[#0B0C0E]">
                {productName}
              </strong>{" "}
              will be permanently deleted and cannot be undone.
            </p>

            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-medium text-[#525866]">
                Type <strong className="font-mono text-[#0B0C0E]">DELETE</strong>{" "}
                to confirm
              </span>
              <input
                type="text"
                autoComplete="off"
                placeholder="DELETE"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={deleting}
                className="h-10 w-full rounded-xl border border-[#E2E4E9] bg-white px-3 font-mono text-[16px] sm:text-[13.5px] text-[#0B0C0E] focus:border-[#C83E4D] focus:outline-none"
              />
            </label>

            {errorMsg && (
              <div className="rounded-xl border border-[#C83E4D]/25 bg-[#C83E4D]/[0.07] px-3.5 py-2.5 text-[13px] text-[#9F1239]">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setModalOpen(false)}
                className="h-10 flex-1 rounded-xl bg-[#EFEFF2] text-[13.5px] font-medium text-[#3F4450] hover:text-[#0B0C0E] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleting || confirmText.trim().toUpperCase() !== "DELETE"
                }
                onClick={handleDelete}
                className="h-10 flex-1 rounded-xl bg-[#C83E4D] text-[13.5px] font-semibold text-white hover:bg-[#B02E3C] disabled:opacity-45 cursor-pointer"
              >
                {deleting ? "Deleting…" : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
