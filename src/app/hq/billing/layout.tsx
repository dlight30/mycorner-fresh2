import SettingsTabs from "@/components/SettingsTabs";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<div className="space-y-10"><SettingsTabs />{children}</div>);
}
