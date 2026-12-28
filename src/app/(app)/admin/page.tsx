import { redirect } from "next/navigation";
import { member } from "@/lib/supabase";
import { removeMember } from "@/app/actions";
import ConfirmButton from "@/components/confirm-button";
import InviteForm from "./invite-form";

export const metadata = { title: "Members" };

export default async function Admin() {
  const me = (await member())!;
  if (!me.isAdmin) redirect("/chat");
  const { data, error } = await me.sb.from("allowed_emails").select("email, is_admin, added_at").order("added_at");
  if (error) throw error;

  return (
    <div className="page">
      <div className="page-inner">
        <h1 className="display">Members</h1>
        <p className="lede">Only these people can sign in. Removing someone also switches off their API keys.</p>
        <InviteForm />
        <div className="rows">
          {(data ?? []).map((m) => (
            <div className="row" key={m.email} style={{ gridTemplateColumns: "1fr auto auto" }}>
              <span className="email">{m.email}</span>
              <span className="sub">{m.is_admin ? "Admin" : "Member"}</span>
              {m.email === me.email.toLowerCase() ? <span className="sub">You</span> : (
                <form action={removeMember}>
                  <input name="email" type="hidden" value={m.email} />
                  <ConfirmButton ask="Remove them?" label={`Remove ${m.email}`}>Remove</ConfirmButton>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
