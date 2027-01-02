"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { member, userClient } from "@/lib/supabase";
import { newKey } from "@/lib/keys";

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

export async function signInWithGoogle() {
  const sb = await userClient();
  const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${await origin()}/auth/callback` } });
  if (error || !data.url) redirect("/login?error=1");
  redirect(data.url);
}

export async function signInWithEmail(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  const sb = await userClient();
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${await origin()}/auth/callback` } });
  return error ? { error: "Could not send the link. Try again shortly." } : { sent: email };
}

export async function signOut() {
  await (await userClient()).auth.signOut();
  redirect("/");
}

export async function createKey(_: unknown, form: FormData) {
  const me = await member();
  if (!me) return { error: "Sign in first." };
  const name = String(form.get("name") ?? "").trim().slice(0, 40) || "Untitled key";
  const { key, prefix, hash } = newKey();
  const { error } = await me.sb.from("api_keys").insert({ user_id: me.id, name, prefix, hash });
  if (error) return { error: "Could not create the key." };
  revalidatePath("/keys");
  return { key, name };
}

export async function revokeKey(form: FormData) {
  const me = await member();
  if (!me) return;
  await me.sb.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", String(form.get("id"))).eq("user_id", me.id);
  revalidatePath("/keys");
}

export async function deleteConversation(form: FormData) {
  const me = await member();
  if (!me) return;
  await me.sb.from("conversations").delete().eq("id", String(form.get("id")));
  revalidatePath("/chat", "layout");
  redirect("/chat");
}

/** Turns on the read-only link /s/<id> for one of your chats. */
export async function shareConversation(id: string) {
  const me = await member();
  if (!me) return false;
  const { error } = await me.sb.from("conversations").update({ shared: true }).eq("id", id).eq("user_id", me.id);
  return !error;
}

export async function invite(_: unknown, form: FormData) {
  const me = await member();
  if (!me?.isAdmin) return { error: "Only admins can invite." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  const { error } = await me.sb.from("allowed_emails").upsert({ email, is_admin: form.get("admin") === "on" });
  if (error) return { error: "Could not add that email." };
  revalidatePath("/admin");
  return { ok: email };
}

export async function removeMember(form: FormData) {
  const me = await member();
  const email = String(form.get("email"));
  if (!me?.isAdmin || email === me.email.toLowerCase()) return;
  // Their keys stop working at once.
  await me.sb.rpc("revoke_member_keys", { p_email: email });
  await me.sb.from("allowed_emails").delete().eq("email", email);
  revalidatePath("/admin");
}

/** A request for Pro, or the reason someone doesn't want it. Sending again replaces the earlier one. */
export async function planNote(_: unknown, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const me = await member();
  if (!me) return { error: "Sign in first." };
  const kind = form.get("kind") === "upgrade" ? "upgrade" : "why_not";
  const text = String(form.get("text") ?? "").trim().slice(0, 500);
  if (kind === "why_not" && !text) return { error: "Write a line first." };
  const { data: had } = await me.sb.from("plan_notes").update({ text }).eq("user_id", me.id).eq("kind", kind).select("kind");
  if (!had?.length) {
    const { error } = await me.sb.from("plan_notes").insert({ kind, text });
    if (error) return { error: "Could not send it. Try again." };
  }
  revalidatePath("/plan");
  return { ok: true };
}

export async function grantPro(_: unknown, form: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await member();
  if (!me?.isAdmin) return { error: "Only admins can do this." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const { data, error } = await me.sb.rpc("grant_pro", { p_email: email, p_days: Number(form.get("days")) });
  if (error || !data) return { error: "Nothing changed. Check the email: they must have signed in once." };
  revalidatePath("/admin");
  return { ok: email };
}
