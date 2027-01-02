import Link from "next/link";
import { member } from "@/lib/supabase";
import { PRO_PRICE, daysLeft } from "@/lib/plan";
import NoteForm from "./note-form";

export const metadata = { title: "Astra plan" };

const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

const ROWS = [
  ["Talking to her, opening apps, files, notes, browser", "Yes", "Yes"],
  ["Routines: one line, many jobs", "3", "No limit"],
  ["Repeating reminders: water, tea, breaks", "3", "No limit"],
  ["Routines that start on their own each day", "No", "Yes"],
];

export default async function Plan() {
  const me = (await member())!;
  const [{ data: plan, error }, { data: notes }] = await Promise.all([
    me.sb.from("plans").select("pro_until, trial").maybeSingle(),
    me.sb.from("plan_notes").select("kind, text").eq("user_id", me.id),
  ]);
  if (error) throw error;
  const left = daysLeft(plan?.pro_until);
  const note = (kind: string) => notes?.find((n) => n.kind === kind);

  return (
    <div className="page">
      <div className="page-inner">
        <h1 className="display">{left ? (plan!.trial ? "Pro, on trial" : "Pro") : "Free"}</h1>
        <p className="lede">
          {left ? `${left} ${left === 1 ? "day" : "days"} left, until ${day(plan!.pro_until)}. After that you are on Free: three routines and three reminders keep running, the rest stay saved.`
            : plan ? `Pro ended on ${day(plan.pro_until)}. Everything you saved is still there; three routines and three reminders keep running.`
              : <>Your 14 days of Pro begin the first time Astra on your laptop signs in with a <Link href="/keys">key</Link>. No card needed.</>}
        </p>

        <table className="plan-table">
          <thead><tr><th scope="col">What she does</th><th scope="col">Free</th><th scope="col">Pro</th></tr></thead>
          <tbody>
            {ROWS.map(([what, free, pro]) => <tr key={what}><th scope="row">{what}</th><td>{free}</td><td>{pro}</td></tr>)}
            <tr><th scope="row">Price</th><td>₹0</td><td>₹{PRO_PRICE} a month</td></tr>
          </tbody>
        </table>

        <h2 className="page-h2">{left && !plan!.trial ? "Add another month" : "Keep Pro"}</h2>
        <p className="note">Ask here and we reply to {me.email} with how to pay. Nothing renews on its own, so there is nothing to cancel.</p>
        <NoteForm kind="upgrade" sent={!!note("upgrade")} />

        <h2 className="page-h2">Not for you?</h2>
        <p className="note">Tell us the one thing that stops you. Aether&rsquo;s admins read it, nobody else.</p>
        <NoteForm kind="why_not" sent={!!note("why_not")} text={note("why_not")?.text} />
      </div>
    </div>
  );
}
