import { createDecipheriv, hkdfSync } from "node:crypto";
import { supabaseAdmin } from "./supabase";

export async function partnerKey(): Promise<string | null> {
  if (process.env.VERCEL_ENV !== "production" ||
      process.env.VITEUNDEVIS_ENABLED === "false" ||
      process.env.VITEUNDEVIS_TEST_MODE === "true") return null;
  const configured = process.env.VITEUNDEVIS_API_KEY?.trim();
  if (configured) return configured;
  const role = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const client = supabaseAdmin();
  if (!role || !client) return null;
  try {
    const { data } = await client.storage.from("zp-private-config").download("vud.json");
    if (!data) return null;
    const box = JSON.parse(await data.text());
    const key = hkdfSync("sha256", role, "zeropassoire.fr", "viteundevis-v1", 32);
    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key), Buffer.from(box.iv, "hex"));
    decipher.setAuthTag(Buffer.from(box.tag, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(box.data, "hex")), decipher.final()]).toString() || null;
  } catch {
    console.error("Configuration ViteUnDevis indisponible");
    return null;
  }
}
