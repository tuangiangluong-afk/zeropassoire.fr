import { NextRequest, NextResponse } from "next/server";
import { partnerKey } from "@/lib/partner-key";
import { CALLBACK_CONSENT, WORKS, TIMING } from "@/lib/callback";
import { simulate } from "@/lib/pricing";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { sendLeadEmail } from "@/lib/email";
import { pushLeadToViteUnDevis } from "@/lib/viteundevis";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.\-]*\d{2}){4}$/;

const ProjectSchema = z.object({
  cp: z.string().regex(/^(?:0[1-9]|[1-8]\d|9[0-5])\d{3}$/),
  type: z.enum(["maison", "appartement"]), statut: z.enum(["occupant", "bailleur"]),
  surface: z.number().min(15).max(450), classe: z.enum(["E", "F", "G"]),
  chauffage: z.enum(["electrique", "gaz", "fioul", "granule", "pac", "bois"]),
  menageIncomeBracket: z.enum(["tres_modeste", "modeste", "intermediaire", "superieur"]),
});

export async function GET() {
  return NextResponse.json({ callback: Boolean(await partnerKey()) }, {
    headers: { "Cache-Control": "no-store" },
  });
}

const QuoteSchema = z.object({
  prenom: z.string().trim().min(1).max(60),
  nom: z.string().trim().min(1).max(60),
  address: z.string().trim().min(3).max(180),
  zip: z.string().regex(/^\d{5}$/),
  city: z.string().trim().min(1).max(100),
  category: z.enum(Object.keys(WORKS) as (keyof typeof WORKS)[]),
  timing: z.enum(Object.keys(TIMING)),
});

const LeadInputSchema = z.object({
  quote: QuoteSchema.optional(),
  name: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().max(254).toLowerCase().regex(EMAIL_RE, "invalid_email"),
  phone: z
    .string()
    .trim()
    .regex(PHONE_RE, "invalid_phone")
    .nullable()
    .optional()
    .or(z.literal("")),
  simulation: z.record(z.string(), z.unknown()),
  consent_callback: z.boolean().optional().default(false),
  consent_newsletter: z.boolean().optional().default(false),
  session_id: z.string().max(120).nullable().optional(),
  utm: z
    .object({
      utm_source: z.string().max(120).optional(),
      source: z.string().max(120).optional(),
      utm_medium: z.string().max(120).optional(),
      medium: z.string().max(120).optional(),
      utm_campaign: z.string().max(160).optional(),
      campaign: z.string().max(160).optional(),
      gclid: z.string().max(120).optional(),
      fbclid: z.string().max(120).optional(),
    })
    .nullable()
    .optional(),
});

// In-memory sliding window rate limiter : 5 soumissions par IP toutes les 15 minutes.
const ipHits = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string, maxRequests = 5, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  // Nettoyage régulier pour éviter la fuite mémoire
  if (ipHits.size > 2000) {
    for (const [key, val] of ipHits.entries()) {
      if (now > val.resetAt) ipHits.delete(key);
    }
  }

  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  // Extraction IP client
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "rate_limit_exceeded", message: "Trop de requêtes. Veuillez patienter avant de soumettre à nouveau." },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parseResult = LeadInputSchema.safeParse(rawBody);
  if (!parseResult.success) {
    const issue = parseResult.error.issues[0];
    return NextResponse.json(
      { error: issue?.message || "invalid_payload", details: parseResult.error.format() },
      { status: 400 }
    );
  }

  const valid = parseResult.data;
  const quote = valid.consent_callback ? valid.quote : undefined;
  const nameRaw = quote ? [quote.prenom, quote.nom].join(" ") : valid.name || null;
  const email = valid.email;
  const phoneRaw = valid.consent_callback && valid.phone ? valid.phone.trim() : null;
  const isContact = valid.simulation.kind === "contact";
  const project = ProjectSchema.safeParse(valid.simulation.input);
  if ((!isContact && !project.success) || (valid.consent_callback && (isContact || !phoneRaw || !quote))) {
    return NextResponse.json({ error: "invalid_project" }, { status: 400 });
  }
  const simulation = !isContact && project.success ? {
    input: project.data, result: { ...simulate(project.data) }, attribution: valid.simulation.attribution,
    page: valid.simulation.page === "/" ? "/" : "/simulateur",
    ...(quote ? { consent_text: CALLBACK_CONSENT, category: quote.category, timing: quote.timing } : {}),
  } : { kind: "contact", page: "/contact", message: String(valid.simulation.message || "").slice(0, 4000) };

  const consentCallback = valid.consent_callback;
  const consentNewsletter = valid.consent_newsletter;
  const sessionId = valid.session_id ? valid.session_id.slice(0, 120) : null;

  const utmSource = (valid.utm?.source || valid.utm?.utm_source)?.slice(0, 120) || null;
  const utmMedium = (valid.utm?.medium || valid.utm?.utm_medium)?.slice(0, 120) || null;
  const utmCampaign = (valid.utm?.campaign || valid.utm?.utm_campaign)?.slice(0, 160) || null;
  const gclid = valid.utm?.gclid?.slice(0, 120) || null;
  const fbclid = valid.utm?.fbclid?.slice(0, 120) || null;

  const client = supabaseAdmin();
  const simulationWithMeta = {
    ...(simulation || {}),
    ...(nameRaw ? { name: nameRaw } : {}),
  };

  const record: Record<string, unknown> = {
    email,
    phone: phoneRaw,
    simulation: simulationWithMeta,
    consent_callback: consentCallback,
    consent_newsletter: consentNewsletter,
    utm_source: utmSource,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
    gclid,
    fbclid,
    session_id: sessionId,
    created_at: new Date().toISOString(),
  };

  if (!client) return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });

  const { data, error } = await client.from("leads").insert(record).select("id").single();
  if (error || !data) {
    console.error("[zeropassoire][supabase][lead]", error?.code);
    return NextResponse.json({ error: "storage_failed" }, { status: 500 });
  }

  async function event(name: string, properties: Record<string, unknown>) {
    const { error } = await client!.from("events").insert({
      session_id: sessionId, event_name: name, properties, created_at: new Date().toISOString(),
    });
    if (error) console.error("Event storage failed", name, error.code);
  }
  const stored = event(isContact ? "contact_submitted" : "lead_submitted", {
    classe: project.data?.classe, consent_callback: consentCallback, page: simulation.page,
  });
  const emailTask = sendLeadEmail({
    email, phone: phoneRaw, simulation: simulationWithMeta, consentCallback, leadId: data.id,
  });
  const dispatch = async () => {
    if (!quote || !phoneRaw || !project.success) return null;
    const input = project.data;
    const result = await pushLeadToViteUnDevis({
      ...quote, email, phone: phoneRaw, projectZip: input.cp, apartment: input.type === "appartement",
      description: WORKS[quote.category] + " pour un logement de " + input.surface + " m², DPE " +
        input.classe + ", chauffage actuel " + input.chauffage + ", propriétaire " + input.statut + ".",
      clientIp, consent: CALLBACK_CONSENT, page: simulation.page,
    }, await partnerKey());
    await event("partner_dispatch", {
      lead_id: data.id, category: quote.category, ...result,
    }).catch(() => console.error("Partner event unavailable"));
    return result.outcome;
  };
  const [delivery, , dispatchResult] = await Promise.allSettled([emailTask, stored, dispatch()]);
  const partner = dispatchResult.status === "fulfilled" ? dispatchResult.value : "error";
  const emailSent = !isContact && delivery.status === "fulfilled" && delivery.value.ok;
  if (!isContact && !emailSent) console.error("Synthesis delivery unavailable", data.id);
  return NextResponse.json({ ok: true, id: data.id, emailSent, partner });
}
