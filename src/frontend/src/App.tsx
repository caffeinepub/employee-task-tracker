import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import AdminTab from "./components/AdminTab";
import DailyEntryTab from "./components/DailyEntryTab";
import DashboardTab from "./components/DashboardTab";
import Navbar from "./components/Navbar";

export type TabId = "entry" | "dashboard" | "admin";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("entry");

  return (
    <div className="min-h-screen bg-background">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="max-w-5xl mx-auto px-4 py-8">
        {activeTab === "entry" && <DailyEntryTab />}
        {activeTab === "dashboard" && <DashboardTab />}
        {activeTab === "admin" && <AdminTab />}
      </main>
      <footer className="mt-16 pb-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          caffeine.ai
        </a>
      </footer>
      <Toaster />
    </div>
  );
}
