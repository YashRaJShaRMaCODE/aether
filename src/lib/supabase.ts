import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Client acting as the signed-in visitor; row-level security applies. */
export async function userClient() {
  const store = await cookies();
  return createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
      },
    },
  });
}

/** Cookie-less client for API-key requests; it can only call the key functions the database exposes. */
export const anon = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

/** The signed-in member, or null when signed out or not on the invite list. */
export async function member() {
  const sb = await userClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return null;
  const { data } = await sb.from("allowed_emails").select("is_admin").eq("email", user.email.toLowerCase()).maybeSingle();
  if (!data) return null;
  return { id: user.id, email: user.email, name: (user.user_metadata?.full_name as string | undefined) ?? user.email, avatar: user.user_metadata?.avatar_url as string | undefined, isAdmin: data.is_admin, sb };
}
