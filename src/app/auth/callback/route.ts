import { NextResponse } from "next/server";
import { userClient } from "@/lib/supabase";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const sb = await userClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/chat", url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=1", url.origin));
}
