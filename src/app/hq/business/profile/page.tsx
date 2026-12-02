import BusinessProfileForm from "@/components/BusinessProfileForm";
import { BIZ_CATEGORIES, type BP } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
export default async function Page() {
  const { user, profile, biz } = await requireBusinessUser();
  const initial: BP = biz ?? { user_id: user.id, name: "", category: BIZ_CATEGORIES.includes(profile.category) ? profile.category : "", description: "", logo_path: null, cover_path: null, location: null, contact_email: user.email ?? "", phone: null, whatsapp: null, socials: {}, opening_hours: null, currency: "NGN" };
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">{biz ? "Business profile" : "Set up your business"}</h1><BusinessProfileForm initial={initial} isNew={!biz} userId={user.id} /></div>);
}
