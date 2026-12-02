import SettingsForm from "@/components/SettingsForm";
import SettingsTabs from "@/components/SettingsTabs";
import { PageHead } from "@/components/dash";
import { requireAccount } from "@/lib/account-server";
import type { Profile } from "@/lib/profile";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { user, profile: data } = await requireAccount();
  return (
    <div className="space-y-10">
      <SettingsTabs />
      <PageHead eyebrow="Settings" title="Account" lede={`Signed in as ${user!.email}`} />
      <div className="hq-rise" style={{ ["--d" as string]: "120ms" }}><SettingsForm p={data as Profile} /></div>
    </div>
  );
}
