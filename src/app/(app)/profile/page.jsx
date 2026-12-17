import ProfileView from "@/components/profile/ProfileView";

export const metadata = {
  title: "My Profile",
  description:
    "Manage your UniBuilds avatar, university, submitted products, and notification preferences.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
