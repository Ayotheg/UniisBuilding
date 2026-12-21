import TopBar from "@/components/shell/TopBar";
import MobileDock from "@/components/shell/MobileDock";
import Footer from "@/components/shell/Footer";
import CampusPromptModal from "@/components/onboarding/CampusPromptModal";

export default function AppShellLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#F7F7F8] text-[#0B0C0E]">
      <TopBar />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileDock />
      <CampusPromptModal />
    </div>
  );
}
