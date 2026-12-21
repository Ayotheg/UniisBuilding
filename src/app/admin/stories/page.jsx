import { Suspense } from "react";
import { getAllBuilders, getCampuses, getProducts } from "@/lib/queries";
import ChiefEditorStudio from "@/components/editor/ChiefEditorStudio";

export const metadata = {
  title: "Editorial Studio",
  description: "Draft and publish Top Builder Stories on UniBuilds.",
  robots: { index: false, follow: false },
};

export default async function AdminStoriesPage() {
  const [campuses, builders, products] = await Promise.all([
    getCampuses(),
    getAllBuilders(),
    getProducts(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F7F8] p-6">
          <div className="mx-auto max-w-6xl h-96 animate-pulse rounded-3xl bg-white/70" />
        </div>
      }
    >
      <ChiefEditorStudio
        campuses={campuses}
        builders={builders}
        products={products}
      />
    </Suspense>
  );
}
