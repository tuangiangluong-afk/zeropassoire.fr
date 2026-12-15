"use client";
import { track } from "./Attribution";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles, MapPin, Building2, Home, UserCheck, KeyRound } from "lucide-react";
import DpeSelector, { type DpeClass } from "@/components/DpeSelector";
import ResultCard from "@/components/ResultCard";
import LeadCaptureCard from "@/components/LeadCaptureCard";
import {
  simulate,
  type SimulateurInput,
  type SimulateurResult,
  type StatutType,
} from "@/lib/pricing";

const STEPS = ["Classe DPE", "Logement & Statut", "Profil fiscal", "Localisation", "Résultat"] as const;

interface SimState {
  classe: DpeClass | null;
  statut: StatutType;
  surface: number;
  type: "maison" | "appartement";
  chauffage: SimulateurInput["chauffage"];
  revenus: SimulateurInput["menageIncomeBracket"];
  cp: string;
}

export default function Simulator() {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<SimState>({
    classe: null,
    statut: "occupant",
    surface: 85,
    type: "maison",
    chauffage: "fioul",
    revenus: "intermediaire",
    cp: "",
  });
  const [result, setResult] = useState<SimulateurResult | null>(null);
  const heading = useRef<HTMLDivElement>(null);
  const surfaceValid = state.surface >= 15 && state.surface <= 450;
  const cpValid = /^(?:0[1-9]|[1-8]\d|9[0-5])\d{3}$/.test(state.cp);
  useEffect(() => {
    if (step > 0) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
      track("simulator_step", { step: STEPS[step] });
    }
  }, [step]);

  // Deep link from guides: /simulateur?classe=G skips step 0.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("classe")?.toUpperCase();
    if (c === "E" || c === "F" || c === "G") {
      setState((s) => ({ ...s, classe: c as DpeClass }));
      setStep(1);
    }
  }, []);

  function set<K extends keyof SimState>(k: K, v: SimState[K]) {
    setState((s) => ({ ...s, [k]: v }));
  }

  function next() {
    if (step === 0 && !state.classe) return;
    if ((step === 1 && !surfaceValid) || (step === 3 && !cpValid)) return;
    const newStep = step + 1;
    setStep(newStep);
    if (newStep === 4) {
      const input: SimulateurInput = {
        classe: state.classe as SimulateurInput["classe"],
        surface: state.surface,
        cp: state.cp,
        chauffage: state.chauffage,
        type: state.type,
        statut: state.statut,
        menageIncomeBracket: state.revenus,
      };
      const res = simulate(input);
      setResult(res);
      track("simulator_completed", { classe: input.classe, type: input.type, statut: input.statut });
    }
  }

  function back() {
    setStep(Math.max(0, step - 1));
  }

  function restart() {
    setStep(0);
    setResult(null);
    setState({
      classe: null,
      statut: "occupant",
      surface: 85,
      type: "maison",
      chauffage: "fioul",
      revenus: "intermediaire",
      cp: "",
    });
  }

  return (
    <div ref={heading} tabIndex={-1} className="simulation card scroll-mt-24 outline-none p-0 overflow-hidden shadow-lg border border-stone-200 bg-white">
      {/* Progress header */}
      <div className="px-6 py-4 bg-stone-100/70 border-b border-stone-200">
        <div className="flex items-center justify-between text-xs text-stone-600 mb-2">
          <span className="font-semibold text-stone-800">
            Étape {step + 1} / {STEPS.length} &middot; {STEPS[step]}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
            <Sparkles size={12} /> Estimation 2026
          </span>
        </div>
        <div className="h-1.5 bg-stone-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-700 transition-all duration-500 ease-out"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {step === 0 && (
          <StepWrapper
            title="Quelle est la classe énergétique actuelle de votre bien ?"
            hint="Indiquée sur votre DPE. Ce simulateur couvre les logements classés E, F ou G en métropole."
          >
            <DpeSelector value={state.classe} onChange={(v) => set("classe", v)} />
            <p className="mt-4 text-xs text-stone-500 leading-relaxed">
              Pour les baux de résidence principale concernés en métropole, le calendrier de décence énergétique exclut les logements <strong>G</strong> depuis le 01/01/2025,
              les <strong>F</strong> en 2028 et les <strong>E</strong> en 2034.
            </p>
          </StepWrapper>
        )}

        {step === 1 && (
          <StepWrapper
            title="Votre profil et votre logement"
            hint="Le type de bien et votre statut déterminent les travaux réalisables et les seuils légaux applicables."
          >
            <div className="space-y-6">
              {/* Statut occupant vs bailleur */}
              <div>
                <div className="text-sm font-semibold text-stone-800 mb-2">Votre statut vis-à-vis de ce bien</div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => set("statut", "occupant")}
                    className={
                      "flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-xl border-2 text-left transition " +
                      (state.statut === "occupant"
                        ? "border-brand-700 bg-brand-50 text-brand-900"
                        : "border-stone-300 bg-white text-stone-700 hover:border-stone-400")
                    }
                  >
                    <UserCheck size={20} className={state.statut === "occupant" ? "text-brand-700" : "text-stone-500"} />
                    <div>
                      <div className="font-semibold text-sm">Propriétaire occupant</div>
                      <div className="text-xs text-stone-500">Vous habitez le logement</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => set("statut", "bailleur")}
                    className={
                      "flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-xl border-2 text-left transition " +
                      (state.statut === "bailleur"
                        ? "border-brand-700 bg-brand-50 text-brand-900"
                        : "border-stone-300 bg-white text-stone-700 hover:border-stone-400")
                    }
                  >
                    <KeyRound size={20} className={state.statut === "bailleur" ? "text-brand-700" : "text-stone-500"} />
                    <div>
                      <div className="font-semibold text-sm">Propriétaire bailleur</div>
                      <div className="text-xs text-stone-500">Vous louez ou allez louer</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Type de bien */}
              <div>
                <div className="text-sm font-semibold text-stone-800 mb-2">Type de bâtiment</div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => set("type", "maison")}
                    className={
                      "flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-xl border-2 text-left transition " +
                      (state.type === "maison"
                        ? "border-brand-700 bg-brand-50 text-brand-900"
                        : "border-stone-300 bg-white text-stone-700 hover:border-stone-400")
                    }
                  >
                    <Home size={20} className={state.type === "maison" ? "text-brand-700" : "text-stone-500"} />
                    <div>
                      <div className="font-semibold text-sm">Maison individuelle</div>
                      <div className="text-xs text-stone-500">Toiture et façade privatives</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => set("type", "appartement")}
                    className={
                      "flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-xl border-2 text-left transition " +
                      (state.type === "appartement"
                        ? "border-brand-700 bg-brand-50 text-brand-900"
                        : "border-stone-300 bg-white text-stone-700 hover:border-stone-400")
                    }
                  >
                    <Building2 size={20} className={state.type === "appartement" ? "text-brand-700" : "text-stone-500"} />
                    <div>
                      <div className="font-semibold text-sm">Appartement / Copro</div>
                      <div className="text-xs text-stone-500">Isolation par l'intérieur</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Surface & chauffage */}
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Surface habitable (m²)">
                  <input
                    type="number"
                    min={15}
                    max={450}
                    value={state.surface || ""}
                    onChange={(e) => set("surface", Number(e.target.value) || 0)}
                    className="w-full rounded-xl border-2 border-stone-300 px-4 py-3 font-semibold text-stone-900 focus:border-brand-600 focus:outline-none"
                  />
                  {!surfaceValid && <span className="text-sm text-red-800">Entre 15 et 450 m²</span>}
                </Field>
                <Field label="Mode de chauffage actuel">
                  <select
                    value={state.chauffage}
                    onChange={(e) => set("chauffage", e.target.value as SimState["chauffage"])}
                    className="w-full rounded-xl border-2 border-stone-300 px-4 py-3 bg-white text-stone-900 font-medium focus:border-brand-600 focus:outline-none"
                  >
                    <option value="fioul">Chaudière fioul</option>
                    <option value="gaz">Chaudière gaz</option>
                    <option value="electrique">Convecteurs électriques</option>
                    <option value="granule">Chaudière / poêle granulés</option>
                    <option value="pac">Pompe à chaleur ancienne</option>
                    <option value="bois">Cheminée / insert bois</option>
                  </select>
                </Field>
              </div>
            </div>
          </StepWrapper>
        )}

        {step === 2 && (
          <StepWrapper
            title="Votre profil fiscal MaPrimeRénov' 2026"
            hint="Choisissez votre catégorie de revenus ou testez une hypothèse. Elle dépend de votre foyer et de votre région."
          >
            <div className="space-y-3">
              {[
                {
                  val: "tres_modeste",
                  nom: "Bleu — Très modeste",
                  dot: "#2563eb",
                  plafond: "Taux simulé de 80 % sur les dépenses éligibles",
                },
                {
                  val: "modeste",
                  nom: "Jaune — Modeste",
                  dot: "#eab308",
                  plafond: "Taux simulé de 60 % sur les dépenses éligibles",
                },
                {
                  val: "intermediaire",
                  nom: "Violet — Intermédiaire",
                  dot: "#9333ea",
                  plafond: "Taux simulé de 45 % sur les dépenses éligibles",
                },
                {
                  val: "superieur",
                  nom: "Rose — Supérieur",
                  dot: "#ec4899",
                  plafond: "Taux simulé de 10 % sur les dépenses éligibles",
                },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => set("revenus", p.val as SimState["revenus"])}
                  className={
                    "w-full text-left rounded-xl border-2 px-5 py-4 transition flex items-start gap-3.5 " +
                    (state.revenus === p.val
                      ? "border-brand-700 bg-brand-50/70 shadow-sm"
                      : "border-stone-300 bg-white hover:border-stone-400")
                  }
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: p.dot }}
                  />
                  <div className="flex-1">
                    <div className="font-semibold text-stone-900">{p.nom}</div>
                    <div className="text-xs text-stone-600 mt-0.5">{p.plafond}</div>
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-stone-500">
              <a href="https://france-renov.gouv.fr/aides/maprimerenov-renovation-ampleur" className="underline" target="_blank" rel="noopener">Vérifiez votre catégorie sur France Rénov’</a> avant de retenir un montant.
            </p>
          </StepWrapper>
        )}

        {step === 3 && (
          <StepWrapper
            title="Localisation du bien (Code postal)"
            hint="Ce scénario concerne la France métropolitaine. Le code postal permet de situer votre projet en cas de demande de rappel."
          >
            <Field label="Code postal (5 chiffres)">
              <div className="relative">
                <MapPin className="absolute left-4 top-3.5 text-stone-400" size={20} />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="Ex. 69003 ou 75011"
                  value={state.cp}
                  onChange={(e) => set("cp", e.target.value.replace(/\D/g, ""))}
                  className="w-full rounded-xl border-2 border-stone-300 pl-12 pr-4 py-3 font-mono text-lg font-bold text-stone-900 focus:border-brand-600 focus:outline-none"
                />
              </div>
            </Field>

            {state.cp.length === 5 && !cpValid && <p role="alert" className="mt-2 text-red-800">Indiquez un code postal de France métropolitaine.</p>}
          </StepWrapper>
        )}

        {step === 4 && result && state.classe && (
          <div className="space-y-6">
            <ResultCard result={result} state={{ ...state, classe: state.classe }}>
              <LeadCaptureCard
                state={{ classe: state.classe, surface: state.surface, cp: state.cp, chauffage: state.chauffage,
                  type: state.type, statut: state.statut, menageIncomeBracket: state.revenus }}
                result={result}
              />
            </ResultCard>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200 print:hidden">
                  <button type="button" onClick={back} className="btn-secondary text-sm">
                    <ArrowLeft size={16} /> Modifier une réponse
                  </button>
                  <button
                    type="button"
                    onClick={restart}
                    className="text-sm text-stone-600 hover:text-brand-700 underline underline-offset-4"
                  >
                    Refaire une nouvelle simulation
                  </button>
                </div>
          </div>
        )}

        {step < 4 && (
          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-200">
            <div>
              {step > 0 && (
                <button
                  type="button"
                  onClick={back}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
                >
                  <ArrowLeft size={16} /> Retour
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={next}
              disabled={
                (step === 0 && !state.classe) ||
                (step === 1 && !surfaceValid) || (step === 3 && !cpValid)
              }
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {step === 3 ? "Voir mon estimation" : "Continuer"}
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StepWrapper({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xl sm:text-2xl font-display font-bold text-stone-900 mb-2">{title}</div>
      {hint && <p className="text-sm text-stone-600 mb-6 leading-relaxed">{hint}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-sm font-semibold text-stone-800 mb-2">{label}</div>
      {children}
    </label>
  );
}
