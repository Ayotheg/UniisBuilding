import { Suspense } from "react";
import { getCampuses, getCategories } from "@/lib/queries";
import SubmitProductForm from "@/components/submit/SubmitProductForm";

export const metadata = {
  title: "Submit a Product",
  description:
    "Submit a live student-built tool, app, or startup to your university directory on UniBuilds.",
};

export default async function SubmitPage() {
  const campuses = await getCampuses();
  const categories = getCategories();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-10 lg:max-w-5xl lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 h-[460px] animate-pulse rounded-3xl bg-white/80" />
            <div className="hidden lg:block lg:col-span-5 h-[420px] animate-pulse rounded-3xl bg-white/60" />
          </div>
        </div>
      }
    >
      <SubmitProductForm campuses={campuses} categories={categories} />
    </Suspense>
  );
}
