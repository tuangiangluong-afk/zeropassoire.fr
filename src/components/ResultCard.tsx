"use client";
import {
  TrendingDown,
  TrendingUp,
  FileCheck,
  Check,
  Printer,
  AlertTriangle,
  Clock,
  Hammer,
  BadgePercent,
  CheckCircle2,
} from "lucide-react";
import type { SimulateurResult, StatutType, LogementType } from "@/lib/pricing";

const eur = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " €";

export default function ResultCard({
  result,
  state,
  children,
}: {
  children?: React.ReactNode;
  result: SimulateurResult;
  state: {
    classe: string;
    surface: number;
    statut?: StatutType;
    type?: LogementType;
    cp?: string;
  };
}) {
  const gainYear = result.gainFactureMensuel * 12;


  function handlePrint() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  return (
    <div className="simulation-result space-y-6">
      {/* 1. HERO RESULT BANNER */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-800 via-brand-900 to-stone-900 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-200">
            <CheckCircle2 size={14} /> Scénario indicatif · 2026
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition print:hidden"
            title="Imprimer ou enregistrer en PDF cette estimation"
          >
            <Printer size={14} /> Imprimer / PDF
          </button>
        </div>

        <div className="flex items-baseline gap-4 flex-wrap">
          <div className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Objectif {result.nouvelleClasse}
          </div>
          <div className="text-emerald-200 text-lg">
            Hypothèse de travaux <span className="line-through text-stone-400">Classe {state.classe}</span> &rarr;{" "}
            <span className="font-bold text-white">Classe {result.nouvelleClasse}</span>
          </div>
        </div>

        <p className="mt-2 text-sm text-stone-300">
          Pour votre {state.type === "appartement" ? "appartement" : "maison"} de {state.surface} m²
          {state.cp ? ` (${state.cp})` : ""}
        </p>

        {/* 4 Stats Grid */}
        <div className="mt-8 grid sm:grid-cols-2 gap-4 pt-6 border-t border-white/10">
          <StatBox
            icon={<TrendingUp className="text-stone-300" size={18} />}
            label="Travaux estimés HT"
            value={`${eur(result.coutTravauxMin)} – ${eur(result.coutTravauxMax)}`}
            sub="Avant déduction des aides"
          />
          <StatBox
            icon={<BadgePercent className="text-emerald-400" size={18} />}
            label="Aide estimée"
            value={eur(result.primeMpr + result.primeCee)}
            sub="MaPrimeRénov’ sur le coût central"
            highlight="text-emerald-300"
          />
          <StatBox
            icon={<TrendingDown className="text-amber-300" size={18} />}
            label="Budget après aide, hors TVA"
            value={`${eur(result.resteAMinerMin)} – ${eur(result.resteAMinerMax)}`}
            sub="Si le projet est éligible"
            highlight="text-amber-200 font-bold"
          />
          <StatBox
            icon={<FileCheck className="text-emerald-300" size={18} />}
            label="Économies potentielles"
            value={`+${eur(result.gainFactureMensuel)} / mois`}
            sub={`Soit ${eur(gainYear)} / an économisés`}
            highlight="text-emerald-300"
          />
        </div>
      </div>

      <p className="text-sm text-stone-700">Estimation hors TVA, sous réserve d’un audit et de l’accord de l’Anah. Ni le gain de classe ni l’aide ne sont garantis. <a className="underline" href="#detail-travaux">Voir le détail des travaux</a></p>
      {children}
      {gainYear > 0 && (
      <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <Clock size={22} />
        </div>
        <div>
          <div className="font-display font-bold text-base text-emerald-900">
            Amortissement estimé · {result.rentabilite.amortissementMois <= 24 ? `${result.rentabilite.amortissementMois} mois` : `${result.rentabilite.amortissementAnnees} ans`}
          </div>
          <p className="text-sm text-emerald-900/90 mt-0.5 leading-relaxed">
            {result.rentabilite.phrase}
          </p>
        </div>
      </div>

      )}
      {/* 3. ALERTE CALENDRIER LÉGAL & SANCTIONS */}
      <div
        className={`p-5 rounded-2xl border-2 flex items-start gap-4 ${
          result.echeanceLegale.urgence === "haute"
            ? "bg-red-50 border-red-300 text-red-950"
            : "bg-amber-50 border-amber-300 text-amber-950"
        }`}
      >
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            result.echeanceLegale.urgence === "haute"
              ? "bg-red-600 text-white"
              : "bg-amber-500 text-white"
          }`}
        >
          <AlertTriangle size={22} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-bold text-base">
              {result.echeanceLegale.statut}
            </span>
            <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-white/70">
              Loi Climat &amp; Résilience
            </span>
          </div>
          <p className="text-sm mt-1 leading-relaxed">
            {result.echeanceLegale.description}
          </p>
          {result.echeanceLegale.sanction && (
            <div className="mt-2 text-xs font-semibold text-red-800 bg-red-100/70 p-2 rounded-lg">
              ⚠️ Risque légal pour le bailleur : {result.echeanceLegale.sanction}
            </div>
          )}
        </div>
      </div>

      <div id="detail-travaux" className="card scroll-mt-24">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Hammer size={18} className="text-brand-700" />
            <h4 className="font-display font-bold text-lg text-stone-900">
              Postes de travaux inclus dans ce chiffrage
            </h4>
          </div>
          <span className="text-xs text-stone-500">
            Adapté : {state.type === "appartement" ? "Appartement / Copropriété" : "Maison individuelle"}
          </span>
        </div>
        <p className="text-sm text-stone-600 mb-4">
          Exemple de travaux pour viser la classe {result.nouvelleClasse}. Vérifiez les surfaces à isoler et les équipements adaptés avec un professionnel.
        </p>
        <div className="space-y-3">
          {result.postes.map((p, idx) => (
            <div
              key={p.id || idx}
              className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <Check size={18} className="text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-sm text-stone-900">{p.label}</div>
                  <div className="text-xs text-stone-500 mt-0.5">{p.description}</div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-sm text-stone-800">{eur(p.coutEstime)}</div>
                <div className="text-[10px] text-stone-500">HT estimé</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. DÉTAIL DES AIDES OFFICIELLES */}
      <div className="card">
        <h4 className="font-display font-bold text-stone-900 mb-3">
          Décomposition des subventions publiques mobilisables
        </h4>
        <div className="text-sm space-y-2.5 text-stone-700">
          <Row
            label="MaPrimeRénov' (parcours accompagné rénovation globale)"
            value={eur(result.primeMpr)}
          />
        </div>
        <div className="mt-4 rounded-xl bg-stone-100 p-3 text-sm text-stone-700">
          Le scénario suppose deux gestes d’isolation et un gain d’au moins deux classes. Les CEE ne sont pas ajoutés séparément. Vérifiez votre projet auprès de <a className="underline" href="https://france-renov.gouv.fr/aides/maprimerenov-renovation-ampleur">France Rénov’</a>.
        </div>
      </div>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  highlight?: string;
}) {
  return (
    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
      <div className="flex items-center gap-2 text-stone-300 text-xs mb-1">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${highlight || "text-white"}`}>
        {value}
      </div>
      <div className="text-[11px] text-stone-400 mt-0.5">{sub}</div>
    </div>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <span className="text-stone-800">{label}</span>
      <span className="tabular-nums font-semibold text-stone-900">{value}</span>
    </div>
  );
}
