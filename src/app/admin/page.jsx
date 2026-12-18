import { Suspense } from "react";
import AdminModerationQueue from "@/components/admin/AdminModerationQueue";

export const metadata = {
  title: "Admin Moderation",
  description: "Approve or reject submitted campus products on UniBuilds.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F7F8] p-6">
          <div className="mx-auto max-w-4xl h-80 animate-pulse rounded-3xl bg-white/80" />
        </div>
      }
    >
      <AdminModerationQueue />
    </Suspense>
  );
}
