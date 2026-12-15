"use client";
import { CALLBACK_CONSENT, WORKS, TIMING } from "@/lib/callback";
import { useEffect, useState } from "react";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { readFirstTouch, sessionId, track } from "@/components/Attribution";
import type { SimulateurInput, SimulateurResult } from "@/lib/pricing";

export default function LeadCaptureCard({ state, result }: { state: SimulateurInput; result: SimulateurResult }) {
  const quoteUrl = process.env.NEXT_PUBLIC_VITEUNDEVIS_URL;
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    fetch("/api/leads").then(r => r.json()).then(data => setAvailable(data.callback === true))
      .catch(() => setAvailable(false));
  }, []);
  const [callback, setCallback] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const fields = new FormData(e.currentTarget);
    const phone = String(fields.get("phone") ?? "").replace(/[ .-]/g, "");
    if (callback && !/^(?:0|(?:\+|00)33)[1-9]\d{8}$/.test(phone)) {
      setError("Vérifiez votre numéro français pour le rappel.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const attribution = readFirstTouch();
      const r = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.get("email"), quote: callback ? {
            prenom: fields.get("prenom"), nom: fields.get("nom"), address: fields.get("address"),
            zip: fields.get("zip"), city: fields.get("city"), category: fields.get("category"), timing: fields.get("timing"),
          } : undefined,
          phone: callback ? phone : null,
          simulation: { input: state, result, attribution, page: location.pathname },
          consent_callback: callback, consent_newsletter: false, utm: attribution, session_id: sessionId(),
        }),
      });
      const data = await r.json();
      if (r.status === 400) {
        setError("Vérifiez vos coordonnées et les informations du projet.");
        return;
      }
      if (!r.ok || !data.ok) throw new Error();
      const status = !callback ? "" : data.partner === "accepted" ? "Demande transmise à ViteUnDevis. "
        : data.partner === "duplicate" ? "ViteUnDevis a déjà reçu cette demande. "
        : data.partner === "rejected" || data.partner === "skipped" ? "Demande de rappel non acceptée. "
        : "Transmission à ViteUnDevis non confirmée. ";
      setMessage(status +
        (data.emailSent ? "Votre synthèse a été envoyée par e-mail." : "Envoi par e-mail indisponible. Utilisez « Imprimer / PDF » pour garder votre estimation."));
    } catch {
      setError("Enregistrement impossible pour le moment. Votre estimation reste disponible et imprimable.");
      track("lead_error", { callback });
    } finally { setSubmitting(false); }
  }

  const inputStyle = "mt-1 block w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-base font-normal focus:ring-2 focus:ring-brand-700";
  return (
    <section className="rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:p-6 print:hidden">
      {quoteUrl?.startsWith("https://") && (
        <div className="mb-5 border-b border-brand-200 pb-4">
          <a className="btn-primary w-full" href={quoteUrl} target="_blank" rel="sponsored nofollow noopener noreferrer"
            onClick={() => track("partner_click", { partner: "viteundevis", placement: "result" })}>
            Comparer les devis sur ViteUnDevis
          </a>
          <p className="mt-2 text-xs">Lien rémunéré possible. Aucune réponse du simulateur n’est ajoutée au lien.</p>
        </div>
      )}
      <h3 className="font-display font-bold text-xl text-brand-900">Garder mon estimation</h3>
      {message ? (
        <p role="status" className="mt-3 flex gap-2 text-sm"><CheckCircle2 className="shrink-0" size={18}/>{message}</p>
      ) : (
        <form onSubmit={submit} onFocus={() => { if (!started) { setStarted(true); track("lead_started"); } }} className="mt-3 space-y-4">
          <label className="block text-sm font-semibold">Votre e-mail pour recevoir la synthèse
            <input className={inputStyle} type="email" name="email" autoComplete="email" maxLength={254} required placeholder="vous@exemple.fr" />
          </label>
          {available && <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input className="mt-1 h-5 w-5 shrink-0 accent-brand-700" type="checkbox" checked={callback}
              onChange={(e) => { setCallback(e.target.checked); setError(""); track("callback_choice", { selected: e.target.checked }); }} />
            <span><strong>Je souhaite aussi être rappelé pour des devis.</strong> {CALLBACK_CONSENT} Ce choix est facultatif.</span>
          </label>}
          {callback && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm font-semibold">
              <label>Travaux souhaités
                <select className={inputStyle} name="category" required defaultValue="">
                  <option value="" disabled>Choisir les travaux</option>
                  {Object.entries(WORKS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <label>Quand souhaitez-vous commencer ?
                <select className={inputStyle} name="timing" required defaultValue="">
                  <option value="" disabled>Choisir un délai</option>
                  {Object.entries(TIMING).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <label>Prénom<input name="prenom" className={inputStyle} autoComplete="given-name" required maxLength={60} /></label>
              <label>Nom<input name="nom" className={inputStyle} autoComplete="family-name" required maxLength={60} /></label>
              <label className="sm:col-span-2">Adresse actuelle<input name="address" className={inputStyle} autoComplete="address-line1" required minLength={3} maxLength={180} /></label>
              <label>Code postal actuel<input name="zip" className={inputStyle} autoComplete="postal-code" defaultValue={state.statut === "occupant" ? state.cp : ""} inputMode="numeric" pattern="[0-9]{5}" required /></label>
              <label>Ville actuelle<input name="city" className={inputStyle} autoComplete="address-level2" required maxLength={100} /></label>
              <label>Téléphone<input name="phone" className={inputStyle} autoComplete="tel" type="tel" required placeholder="06 12 34 56 78" /></label>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" size={17} /> : <Mail size={17}/>}
            {callback ? "Recevoir la synthèse et demander un rappel" : "Recevoir ma synthèse par e-mail"}
          </button>
          <p className="text-xs text-stone-600">Service gratuit. Une mise en relation peut nous rémunérer. <a className="underline" href="/politique-confidentialite">Données et consentement</a></p>
        </form>
      )}
    </section>
  );
}
