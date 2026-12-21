import ProfileView from "@/components/profile/ProfileView";
import MobileDock from "@/components/shell/MobileDock";

export const metadata = {
  title: "My Profile",
  description:
    "Manage your UniBuilds avatar, university, submitted products, and notification preferences.",
};

export default function ProfilePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F7F8] text-[#0B0C0E] pb-24 md:pb-10">
      <ProfileView />
      <MobileDock />
    </div>
  );
}
