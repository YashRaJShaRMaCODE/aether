import { hashKey } from "@/lib/keys";
import { anon } from "@/lib/supabase";

/** Astra asks which plan its key has. A failure is never reported as "free": the app keeps its last answer. */
export async function GET(req: Request) {
  const key = req.headers.get("authorization")?.match(/^Bearer\s+(ae-\S+)$/i)?.[1];
  if (!key) return Response.json({ error: { message: "Missing Aether key." } }, { status: 401 });
  const { data, error } = await anon().rpc("astra_plan", { p_hash: hashKey(key) });
  if (error) return Response.json({ error: { message: "Plan lookup is unavailable. Try later." } }, { status: 503 });
  const plan = (data as { pro_until: string; trial: boolean }[])[0];
  if (!plan) return Response.json({ error: { message: "Invalid Aether key. Create one at /keys." } }, { status: 401 });
  return Response.json({ until: plan.pro_until, trial: plan.trial, page: new URL("/plan", req.url).href }, { headers: { "Cache-Control": "no-store" } });
}
