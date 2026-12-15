// Scénario indicatif en France métropolitaine. Guide Anah 2026, rénovation d’ampleur.
// https://www.anah.gouv.fr/document/guide-des-aides-financieres-0226
export type DpeClass = "E" | "F" | "G";
export type ChauffageType = "electrique" | "gaz" | "fioul" | "granule" | "pac" | "bois";
export type LogementType = "maison" | "appartement";
export type StatutType = "occupant" | "bailleur";

export interface SimulateurInput {
  classe: DpeClass;
  surface: number;         // m²
  cp: string;              // code postal 5 chiffres
  chauffage: ChauffageType;
  type: LogementType;
  statut?: StatutType;     // occupant ou bailleur
  menageIncomeBracket: "tres_modeste" | "modeste" | "intermediaire" | "superieur";
}

export interface PosteTravauxDetail {
  id: string;
  label: string;
  description: string;
  coutEstime: number;
}

export interface EcheanceLegale {
  annee: string;
  statut: string;
  urgence: "haute" | "moyenne" | "informative";
  description: string;
  sanction?: string;
}

export interface Rentabilite {
  amortissementAnnees: number;
  amortissementMois: number;
  gainAnnuel: number;
  phrase: string;
}

export interface SimulateurResult {
  coutTravauxMin: number;
  coutTravauxMax: number;
  primeMpr: number;
  primeCee: number;
  resteAMinerMin: number;
  resteAMinerMax: number;
  gainFactureMensuel: number;   // euros / mois économisés
  nouvelleClasse: string;
  contexte: {
    zone: 1 | 2 | 3;
    climat: "H1" | "H2" | "H3";
  };
  postes: PosteTravauxDetail[];
  echeanceLegale: EcheanceLegale;
  rentabilite: Rentabilite;
}

const ZONES: Record<string, 1 | 2 | 3> = {
  // zone H1 (nord, océanique) — on snappe par 2 premiers chiffres du CP
  59: 1, 62: 1, 80: 1, 2: 1, 51: 1, 8: 1, 10: 1, 21: 1, 25: 1, 39: 1, 70: 1, 88: 1, 89: 1, 90: 1,
  // zone H3 (méditerranéen) — outlier sud-est
  13: 3, 30: 3, 34: 3, 83: 3, 6: 3, 20: 3, 11: 3, 66: 3,
};

export function zoneFromCp(cp: string): 1 | 2 | 3 {
  const k = cp.slice(0, 2);
  if (k === "75" || k === "92" || k === "93" || k === "94") return 1; // IdF froid
  return ZONES[k] ?? 2;
}

export function climatFromZone(z: 1 | 2 | 3): "H1" | "H2" | "H3" {
  return z === 1 ? "H1" : z === 3 ? "H3" : "H2";
}

// Coût poste isolé (€ HT) avec forfaits modulés selon la surface, médiane chantiers ADEME
const POSTES_REF: Record<string, { label: string; description: string; perM2: number; forfait: number }> = {
  audit_energetique: {
    label: "Audit énergétique réglementaire",
    description: "Modélisation thermique complète du bâti et scénarios certifiés RGE.",
    perM2: 0,
    forfait: 650,
  },
  dpe: {
    label: "DPE de sortie certifié",
    description: "Attestation officielle du nouveau classement énergétique opposable.",
    perM2: 0,
    forfait: 250,
  },
  pompe_a_chaleur_air_eau: {
    label: "Pompe à chaleur air/eau haute performance",
    description: "Remplacement chaudière fossile par PAC bi-bloc dimensionnée selon la surface.",
    perM2: 25,
    forfait: 11500,
  },
  chaudiere_gaz_condensation: {
    label: "Chaudière gaz très haute performance (THPE)",
    description: "Remplacement par chaudière à condensation micro-accumulée (appartement).",
    perM2: 0,
    forfait: 4200,
  },
  isolation_combles: {
    label: "Isolation combles perdus ou toiture (R ≥ 7)",
    description: "Soufflage ou rouleaux laine minérale/bio-sourcée, suppression du pont thermique toiture.",
    perM2: 45,
    forfait: 0,
  },
  isolation_murs_exterieurs: {
    label: "Isolation thermique extérieure (ITE)",
    description: "Bardage ou enduit isolant sur façades exposées, gain confort été/hiver.",
    perM2: 175,
    forfait: 0,
  },
  isolation_interieure_murs: {
    label: "Isolation thermique par l'intérieur (ITI)",
    description: "Doublage isolant haute performance adapté aux appartements et copropriétés.",
    perM2: 80,
    forfait: 0,
  },
  remplacement_fenetres: {
    label: "Menuiseries double vitrage renforcé",
    description: "Fenêtres PVC/Alu gaz argon Uw ≤ 1.3 avec volets isolants.",
    perM2: 110,
    forfait: 0,
  },
  radiateurs_inertie_connectes: {
    label: "Radiateurs à inertie fluide / fonte connectés",
    description: "Chauffe homogène basse consommation avec régulation pièce par pièce.",
    perM2: 35,
    forfait: 800,
  },
  vmc_double_flux: {
    label: "VMC double flux haut rendement",
    description: "Renouvellement d'air avec récupération des calories sortantes à 85 %.",
    perM2: 0,
    forfait: 4800,
  },
  vmc_hygro: {
    label: "VMC hygroréglable type B basse consommation",
    description: "Extraction régulée selon l'humidité ambiante, adaptée aux logements collectifs.",
    perM2: 0,
    forfait: 1600,
  },
};

const MPR_TAUX: Record<SimulateurInput["menageIncomeBracket"], number> = {
  tres_modeste: 0.80, modeste: 0.60, intermediaire: 0.45, superieur: 0.10,
};

function parcoursPour(
  classe: DpeClass,
  type: LogementType,
  chauffage: ChauffageType
): { posteIds: string[]; nouvelleClasse: string } {
  const dejaChauffePropre = chauffage === "pac" || chauffage === "granule";

  if (type === "appartement") {
    const posteChauffageApt = "radiateurs_inertie_connectes";
    switch (classe) {
      case "G":
        return {
          posteIds: [
            "audit_energetique",
            "isolation_interieure_murs",
            "remplacement_fenetres",
            posteChauffageApt,
            "vmc_hygro",
          ],
          nouvelleClasse: "D",
        };
      case "F":
        return {
          posteIds: [
            "dpe",
            "isolation_interieure_murs",
            "remplacement_fenetres",
            posteChauffageApt,
          ],
          nouvelleClasse: "D",
        };
      case "E":
      default:
        return {
          posteIds: [
            "dpe",
            "remplacement_fenetres",
            posteChauffageApt,
          ],
          nouvelleClasse: "C",
        };
    }
  }

  // Maison individuelle : si déjà équipé d'une PAC ou granulés, réorienter vers l'ITE/isolation enveloppe
  if (dejaChauffePropre) {
    switch (classe) {
      case "G":
        return {
          posteIds: [
            "audit_energetique",
            "isolation_murs_exterieurs",
            "isolation_combles",
            "remplacement_fenetres",
            "vmc_double_flux",
          ],
          nouvelleClasse: "C",
        };
      case "F":
        return {
          posteIds: [
            "dpe",
            "isolation_murs_exterieurs",
            "isolation_combles",
            "remplacement_fenetres",
          ],
          nouvelleClasse: "C",
        };
      case "E":
      default:
        return {
          posteIds: ["dpe", "isolation_combles", "remplacement_fenetres"],
          nouvelleClasse: "B",
        };
    }
  }

  // Maison individuelle avec chauffage fossile ou convecteurs
  switch (classe) {
    case "G":
      return {
        posteIds: [
          "audit_energetique",
          "dpe",
          "isolation_combles",
          "remplacement_fenetres",
          "pompe_a_chaleur_air_eau",
        ],
        nouvelleClasse: "C",
      };
    case "F":
      return {
        posteIds: [
          "dpe",
          "isolation_combles",
          "pompe_a_chaleur_air_eau",
          "vmc_double_flux",
        ],
        nouvelleClasse: "C",
      };
    case "E":
    default:
      return {
        posteIds: ["dpe", "isolation_combles", "pompe_a_chaleur_air_eau"],
        nouvelleClasse: "B",
      };
  }
}

function factureMensuelleActuelle(classe: DpeClass, surface: number, chauffage: ChauffageType): number {
  const kwhM2An = classe === "G" ? 430 : classe === "F" ? 340 : 250;
  const priokwh: Record<ChauffageType, number> = {
    electrique: 0.2516,
    gaz: 0.174,
    fioul: 0.185,
    granule: 0.093,
    pac: 0.2516 / 3.2,
    bois: 0.082,
  };
  return Math.round((surface * kwhM2An * priokwh[chauffage]) / 12);
}

function factureApres(nouvelleClasse: string, surface: number, type: LogementType): number {
  const kwhM2An = nouvelleClasse === "B" ? 85 : nouvelleClasse === "C" ? 120 : 170;
  // Maison : PAC (COP 3.4 moyen). Appartement : inertie fluide bien isolée.
  const prixKwhMoyen = type === "maison" ? 0.075 : 0.14;
  return Math.round((surface * kwhM2An * prixKwhMoyen) / 12);
}

function computeEcheanceLegale(classe: DpeClass, statut: StatutType): EcheanceLegale {
  const isBailleur = statut === "bailleur";

  const annee = { G: "2025", F: "2028", E: "2034" }[classe];
  return {
    annee,
    statut: "Location en métropole · DPE " + classe,
    urgence: isBailleur && classe !== "E" ? "haute" : "informative",
    description: "Pour les baux de résidence principale concernés, le seuil de décence énergétique exclut la classe " +
      classe + " à partir du 1er janvier " + annee + ", à la signature, au renouvellement ou à la reconduction du bail." +
      (isBailleur ? "" : " Ce calendrier concerne la location, pas l’occupation de votre résidence."),
  };
}

export function simulate(input: SimulateurInput): SimulateurResult {
  const statut: StatutType = input.statut ?? "occupant";
  const zone = zoneFromCp(input.cp);
  const { posteIds, nouvelleClasse } = parcoursPour(input.classe, input.type, input.chauffage);

  // Deux postes d’isolation distincts pour le scénario de rénovation d’ampleur.
  if (!posteIds.includes("remplacement_fenetres")) posteIds.push("remplacement_fenetres");
  if (input.type === "appartement" && !posteIds.includes("isolation_interieure_murs")) {
    posteIds.push("isolation_interieure_murs");
  }
  const postes: PosteTravauxDetail[] = [];
  let travaux = 0;

  for (const id of posteIds) {
    const ref = POSTES_REF[id];
    if (!ref) continue;
    let cout = 0;
    if (ref.perM2) cout = Math.round(ref.perM2 * input.surface);
    if (ref.forfait) cout += ref.forfait;
    travaux += cout;
    postes.push({
      id,
      label: ref.label,
      description: ref.description,
      coutEstime: cout,
    });
  }

  const gain = input.classe.charCodeAt(0) - nouvelleClasse.charCodeAt(0);
  const plafond = gain >= 3 ? 40_000 : 30_000;
  const eligible = postes.filter(p => !["dpe", "audit_energetique", "radiateurs_inertie_connectes"].includes(p.id))
    .reduce((sum, p) => sum + p.coutEstime, 0);
  const taux = MPR_TAUX[input.menageIncomeBracket];
  const aide = (factor: number) => Math.round(Math.min(plafond, eligible * factor) * taux);
  const primeMpr = aide(1);
  // Les CEE sont valorisés par l’Anah dans ce parcours.
  const primeCee = 0;
  const min = Math.round(travaux * 0.93) - aide(0.93);
  const max = Math.round(travaux * 1.12) - aide(1.12);

  const avant = factureMensuelleActuelle(input.classe, input.surface, input.chauffage);
  const apres = factureApres(nouvelleClasse, input.surface, input.type);
  const gainFactureMensuel = Math.max(0, avant - apres);
  const gainAnnuel = gainFactureMensuel * 12;

  const amortissementMois = gainFactureMensuel ? Math.round((travaux - primeMpr) / gainFactureMensuel) : 0;
  const amortissementAnnees = Math.round(amortissementMois / 12 * 10) / 10;
  const phraseRentabilite = "Projection sur le coût central HT après aide, à prix de l’énergie constants, hors financement et entretien. Les économies réelles dépendent de vos usages.";

  const echeanceLegale = computeEcheanceLegale(input.classe, statut);

  return {
    coutTravauxMin: Math.round(travaux * 0.93),
    coutTravauxMax: Math.round(travaux * 1.12),
    primeMpr,
    primeCee,
    resteAMinerMin: min,
    resteAMinerMax: max,
    gainFactureMensuel,
    nouvelleClasse,
    contexte: { zone, climat: climatFromZone(zone) },
    postes,
    echeanceLegale,
    rentabilite: {
      amortissementAnnees,
      amortissementMois,
      gainAnnuel,
      phrase: phraseRentabilite,
    },
  };
}
