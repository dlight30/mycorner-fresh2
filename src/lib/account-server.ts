import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { expCategory, expUsername, hasExperience, type Kind, type Profile } from "@/lib/profile";

/** One auth check and one profile read per request, shared by the layout and the page. React's `cache` lasts for a single request only,
 *  so nothing is ever reused across visits or people. Before this, the dashboard layout and every page each repeated both calls. */
export const loadAccount = cache(async () => {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { sb, user: null, profile: null };
  const { data: profile } = await sb.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
  return { sb, user, profile: (profile as Profile | null) ?? null };
});
/** Signed-in user with a profile. Does not care which experience they have. */
export async function requireAccount() {
  const { sb, user, profile } = await loadAccount();
  if (!user) redirect("/login");
  if (!profile) redirect("/onboarding");
  return { sb, user, profile };
}
/** Same profile, but `username` and `category` are the ones that belong to the given experience, so pages that build public links stay correct for both. */
export const scopedProfile = (p: Profile, k: Kind): Profile => ({ ...p, username: expUsername(p, k), category: expCategory(p, k) });
/** Requires the user to have activated this experience; otherwise sends them to the activation page (never creates anything silently). */
export async function requireExperience(kind: Kind) {
  const a = await requireAccount();
  if (!hasExperience(a.profile, kind)) redirect(`/hq/activate?kind=${kind}`);
  return { ...a, profile: scopedProfile(a.profile, kind) };
}
