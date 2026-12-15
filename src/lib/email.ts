import { Resend } from "resend";

function getApiKey(): string {
  return process.env.RESEND_API_KEY || "";
}

function getFrom(): string {
  return process.env.RESEND_FROM || "Zéro Passoire <plan@zeropassoire.fr>";
}

function getNotify(): string {
  return process.env.LEAD_NOTIFY_EMAIL || "contact@zeropassoire.fr";
}

export function isEmailReady(): boolean {
  return getApiKey().length > 0;
}

type SimulationPayload = {
  kind?: string;
  message?: string;
  input?: Record<string, unknown>;
  result?: Record<string, unknown>;
  [k: string]: unknown;
};

function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtMoney(v: unknown): string {
  if (typeof v === "number" && Number.isFinite(v)) {
    return v.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " €";
  }
  return escapeHtml(v);
}

function isMoneyKey(k: string): boolean {
  return /cost|prime|aide|montant|charge|prix|total|euro|budget|reste/i.test(k);
}

function renderKV(obj: Record<string, unknown> | undefined): string {
  if (!obj) return "";
  return Object.entries(obj)
    .map(([k, v]) => {
      let display = "";
      if (typeof v === "object" && v !== null) {
        display = escapeHtml(JSON.stringify(v));
      } else if (isMoneyKey(k)) {
        display = fmtMoney(v);
      } else {
        display = escapeHtml(v);
      }
      const safeKey = escapeHtml(k.replace(/_/g, " "));
      return `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee;color:#57534e;font-weight:600;text-transform:capitalize">${safeKey}</td><td style="padding:6px 10px;border-bottom:1px solid #eee;color:#1c1917">${display}</td></tr>`;
    })
    .join("");
}

function buildLeadEmailHtml(email: string, sim: SimulationPayload): string {
  const isContact = sim.kind === "contact";
  const safeEmail = escapeHtml(email);

  if (isContact) {
    const safeMsg = escapeHtml(sim.message || "");
    return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#1c1917">
      <h2 style="color:#065f46;margin:0 0 8px">Nouveau message via zeropassoire.fr</h2>
      <p style="color:#57534e;margin:0 0 16px">De : <strong>${safeEmail}</strong></p>
      <div style="background:#fafaf9;border-left:3px solid #059669;padding:14px 18px;border-radius:6px;white-space:pre-wrap">${safeMsg}</div>
    </div>`;
  }

  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:600px;margin:0 auto;color:#1c1917">
      <div style="background:#065f46;color:#fff;padding:18px 22px;border-radius:8px 8px 0 0">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.85">Zéro Passoire</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px">Votre plan de sortie de passoire énergétique</div>
      </div>
      <div style="border:1px solid #e7e5e4;border-top:0;padding:22px;border-radius:0 0 8px 8px;background:#fff">
        <p style="margin:0 0 14px">Bonjour,</p>
        <p style="margin:0 0 18px">Voici votre scénario de rénovation hors TVA, sous réserve d’un audit et de l’accord de l’Anah. Les montants sont indicatifs.</p>
        ${sim.input ? `<h3 style="font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#57534e;margin:20px 0 6px">Votre situation</h3><table style="width:100%;border-collapse:collapse;font-size:14px">${renderKV(sim.input as Record<string, unknown>)}</table>` : ""}
        ${sim.result ? `<h3 style="font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#57534e;margin:20px 0 6px">Estimation chiffrée</h3><table style="width:100%;border-collapse:collapse;font-size:14px">${renderKV({
          "Travaux HT minimum": fmtMoney(sim.result.coutTravauxMin),
          "Travaux HT maximum": fmtMoney(sim.result.coutTravauxMax),
          "Aide sur le coût central": sim.result.primeMpr,
          "Budget HT après aide minimum": sim.result.resteAMinerMin,
          "Budget HT après aide maximum": sim.result.resteAMinerMax,
          "Classe cible": sim.result.nouvelleClasse,
        })}</table>` : ""}
        <p style="margin:22px 0 4px;font-size:13px;color:#57534e">Une question&nbsp;? Répondez simplement à cet email, on revient vers vous sous 48&nbsp;h ouvrées.</p>
        <p style="margin:14px 0 0;font-size:12px;color:#a8a29e">Zéro Passoire — WELINK TECH · 6 rue des Bateliers, 92110 Clichy · SIREN 984 800 136. Vous ne souhaitez plus recevoir d'emails&nbsp;? Répondez « STOP ».</p>
      </div>
    </div>`;
}

export async function sendLeadEmail(input: {
  email: string;
  phone?: string | null;
  simulation: SimulationPayload;
  consentCallback?: boolean;
  leadId?: number | string;
}): Promise<{ ok: boolean; skipped?: string; error?: string }> {
  if (!isEmailReady()) return { ok: false, skipped: "no_api_key" };
  const apiKey = getApiKey();
  const from = getFrom();
  const notify = getNotify();
  const resend = new Resend(apiKey);
  const isContact = input.simulation?.kind === "contact";
  const subject = isContact
    ? `Zéro Passoire — nouveau message de contact`
    : `Votre plan de sortie de passoire — Zéro Passoire`;

  const message = {
    from, to: input.email, replyTo: notify, subject,
    html: buildLeadEmailHtml(input.email, input.simulation),
  };
  const notification = {
    from, to: notify, subject: isContact ? "Nouveau message Zéro Passoire" : "Nouvelle simulation Zéro Passoire",
    html: `<p>${escapeHtml(input.email)} · ${escapeHtml(input.phone || "—")}</p>
      <p>Rappel demandé : ${input.consentCallback ? "oui" : "non"}</p>
      <pre>${escapeHtml(JSON.stringify(input.simulation, null, 2))}</pre>`,
  };
  async function deliver(payload: typeof notification) {
    try {
      const first = await resend.emails.send(payload);
      if (!first.error) return true;
      const fallback = process.env.RESEND_FALLBACK_FROM;
      if (!fallback) return false;
      const retry = await resend.emails.send({ ...payload, from: fallback });
      return !retry.error;
    } catch { return false; }
  }
  const [sent, notified] = await Promise.all([isContact ? Promise.resolve(false) : deliver(message), deliver(notification)]);
  if (!notified) console.error("Lead notification failed", input.leadId);
  return { ok: isContact ? notified : sent };
}
