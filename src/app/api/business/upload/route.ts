import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getBizUsage } from "@/lib/business-server";
import { IMG_TYPES, MAX_BYTES } from "@/lib/portfolio";

const err = (error: string, status: number) => NextResponse.json({ error }, { status });
const sniff = (b: Uint8Array) => (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e) || (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45);

export async function POST(req: Request) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return err("Sign in to upload.", 401);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file"); const itemId = String(form?.get("itemId") ?? "");
  if (!(file instanceof File) || !itemId) return err("Missing file or item.", 400);
  if (!IMG_TYPES.includes(file.type)) return err("Only JPG, PNG or WebP images are allowed.", 400);
  if (file.size > MAX_BYTES) return err("Images must be 4 MB or smaller.", 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniff(bytes)) return err("That file is not a valid image.", 400);
  const { data: item } = await sb.from("business_items").select("id").eq("id", itemId).eq("user_id", user.id).maybeSingle();
  if (!item) return err("Item not found.", 404);
  const { perItem } = await getBizUsage(sb, user.id);
  const { count } = await sb.from("business_item_images").select("id", { count: "exact", head: true }).eq("item_id", itemId);
  const limitMsg = `Your plan allows ${perItem} images per item. Delete one or upgrade to add more.`;
  if ((count ?? 0) >= perItem) return err(limitMsg, 403);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${itemId}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from("business").upload(path, bytes, { contentType: file.type });
  if (up.error) return err(/policy|row-level/i.test(up.error.message) ? limitMsg : up.error.message, 403);
  const { data: image, error } = await sb.from("business_item_images").insert({ item_id: itemId, user_id: user.id, path, sort_order: count ?? 0 }).select().single();
  if (error) { await sb.storage.from("business").remove([path]); return err(error.message.includes("IMAGE_LIMIT") ? limitMsg : error.message, error.message.includes("IMAGE_LIMIT") ? 403 : 500); }
  return NextResponse.json({ image });
}
