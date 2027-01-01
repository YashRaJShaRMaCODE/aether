import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Mark } from "@/components/mark";
import { Rise } from "@/components/reveal";
import { signInWithGoogle, signOut } from "../actions";
import { member, userClient } from "@/lib/supabase";
import EmailForm from "./email-form";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await member()) redirect("/chat");
  const { data: { user } } = await (await userClient()).auth.getUser();
  const { error } = await searchParams;

  return (
    <main className="auth">
      <Image alt="" className="auth-back" fill priority sizes="100vw" src="/stills/exchange.webp" />
      <Rise className="auth-box">
        <Link className="mark" href="/"><Mark /> Aether</Link>
        {user ? (
          <>
            <h1 className="display">Not yet.</h1>
            <p className="note">{user.email} isn&apos;t on the invitation list. Ask the owner to add you, then sign in again.</p>
            <form action={signOut} style={{ marginTop: 24 }}><button className="btn" type="submit">Use another account</button></form>
          </>
        ) : (
          <>
            <h1 className="display">Welcome.</h1>
            <p className="note">Aether is private. Sign in with an invited account.</p>
            <form action={signInWithGoogle} style={{ marginTop: 28 }}>
              <button className="btn btn-solid" style={{ width: "100%", height: 48 }} type="submit">
                <svg aria-hidden="true" height="18" viewBox="0 0 48 48" width="18"><path d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" fill="#FFC107" /><path d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" fill="#FF3D00" /><path d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" fill="#4CAF50" /><path d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" fill="#1976D2" /></svg>
                Continue with Google
              </button>
            </form>
            <div className="auth-or">or</div>
            <EmailForm />
            {error && <p className="note err" role="alert" style={{ marginTop: 16 }}>That sign-in didn&apos;t complete. Please try again.</p>}
          </>
        )}
      </Rise>
    </main>
  );
}
