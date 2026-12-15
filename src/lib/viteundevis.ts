import { isIP } from "node:net";

interface Quote {
  prenom: string;
  nom: string;
  address: string;
  zip: string;
  city: string;
  category: string;
  timing: string;
  email: string;
  phone: string;
  projectZip: string;
  apartment: boolean;
  description: string;
  clientIp: string;
  consent: string;
  page: string;
}

export async function pushLeadToViteUnDevis(lead: Quote, key: string | null) {
  const tel = lead.phone.replace(/[ .-]/g, "").replace(/^(?:\+|00)33/, "0");
  if (!key || !lead.consent || !isIP(lead.clientIp) || /^(127\.|::1$)/.test(lead.clientIp) ||
      /test|@example\.(com|org|net)$|\.invalid$/i.test(lead.email) ||
      !/^0[1-9]\d{8}$/.test(tel) || /000000|^010000/.test(tel)) {
    return { outcome: "skipped" };
  }
  const body = new URLSearchParams({
    key, site_name: "zeropassoire.fr", format_return: "json",
    nom: lead.nom, prenom: lead.prenom, email: lead.email, tel,
    adresse1: lead.address, cp: lead.zip, ville: lead.city,
    cp_projet: lead.projectZip, ville_projet: lead.projectZip, pays: "fr",
    tp: "1", situation: "1", type_bien: lead.apartment ? "1" : "2",
    delais: lead.timing, cat_id: lead.category, description: lead.description,
    consent_texte: lead.consent, consent_date: new Date().toISOString().slice(0,19).replace("T", " "),
    consent_ip: lead.clientIp, consent_url: "https://www.zeropassoire.fr" + lead.page,
  });
  try {
    const response = await fetch("https://www.viteundevis.com/api/get.php", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "partenaire-apivud-" + key }, body,
    });
    if (!response.ok) return { outcome: "error", http: response.status };
    const data = await response.json();
    const codes = data.code_retour.map((item: {code: unknown}) => String(item.code));
    if (!codes.length || !codes.every((code: string) => /^\d{3}$/.test(code))) return { outcome: "error" };
    if (codes.includes("109")) return { outcome: "duplicate", codes };
    if (codes.some((code: string) => code !== "200")) return { outcome: "rejected", codes };
    const id = Number(data.devis_data?.devis_id);
    return Number.isSafeInteger(id) && id > 0
      ? { outcome: "accepted", devis_id: id, codes } : { outcome: "error", codes };
  } catch {
    return { outcome: "error" };
  }
}
