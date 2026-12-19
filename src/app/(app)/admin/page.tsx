import { redirect } from "next/navigation";
import { member } from "@/lib/supabase";
import { removeMember } from "@/app/actions";
import InviteForm from "./invite-form";

export const metadata = { title: "Members" };

export default async function Admin() {
  const me = (await member())!;
  if (!me.isAdmin) redirect("/chat");
  const { data } = await me.sb.from("allowed_emails").select("email, is_admin, added_at").order("added_at");

  return (
    <div className="page">
      <div className="page-inner">
        <p className="eyebrow">Admin</p>
        <h1 className="display">Members</h1>
        <p className="lede">Only these people can sign in. Removing someone also switches off their API keys.</p>
        <InviteForm />
        <div className="rows">
          {(data ?? []).map((m) => (
            <div className="row" key={m.email} style={{ gridTemplateColumns: "1fr auto auto" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{m.email}</span>
              <span className="sub">{m.is_admin ? "Admin" : "Member"}</span>
              {m.email === me.email.toLowerCase() ? <span className="sub">You</span> : (
                <form action={removeMember}>
                  <input name="email" type="hidden" value={m.email} />
                  <button className="btn btn-sm btn-danger" type="submit">Remove</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
