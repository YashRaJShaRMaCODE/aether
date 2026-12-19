import { keyOwner } from "@/lib/keys";
import { catalog, modes } from "@/lib/omni";

export async function GET(req: Request) {
  if (!(await keyOwner(req.headers.get("authorization")))) {
    return Response.json({ error: { message: "Missing or invalid Aether key." } }, { status: 401 });
  }
  const named = modes.map((m) => ({ id: m.label.toLowerCase().replace(" ", "-"), object: "model", owned_by: "aether" }));
  const rest = (await catalog()).map((id) => ({ id, object: "model", owned_by: id.split("/")[0] }));
  return Response.json({ object: "list", data: [...named, ...rest] });
}
