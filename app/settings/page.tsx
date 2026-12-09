import type { Metadata } from "next";
import SettingsView from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings | Doctor Bank AI",
  description: "Manage your Doctor Bank AI account, Google Gemini models, theme, and security.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
