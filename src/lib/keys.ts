import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { anon } from "./supabase";

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** A new secret key. Only its hash is stored, so it is shown to the owner once. */
export function newKey() {
  const key = `ae-${randomBytes(24).toString("base64url")}`;
  return { key, prefix: key.slice(0, 10), hash: hashKey(key) };
}

/** Resolves a Bearer key to its owner (and stamps last use), or null. Members who were removed get null. */
export async function keyOwner(header: string | null) {
  const key = header?.match(/^Bearer\s+(ae-\S+)$/i)?.[1];
  if (!key) return null;
  const hash = hashKey(key);
  const { data } = await anon().rpc("use_api_key", { p_hash: hash });
  const row = (data as { key_id: string; user_id: string }[] | null)?.[0];
  return row ? { hash, keyId: row.key_id, userId: row.user_id } : null;
}

export function recordApi(hash: string, model: string | undefined, usage?: { prompt_tokens?: number; completion_tokens?: number }) {
  return anon().rpc("record_api_usage", { p_hash: hash, p_model: model ?? "", p_prompt: usage?.prompt_tokens ?? 0, p_completion: usage?.completion_tokens ?? 0 });
}
