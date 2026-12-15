import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Scale, Calculator, ShieldCheck } from "lucide-react";
import Simulator from "@/components/Simulator";

export const metadata: Metadata = {
  title: "Simulateur travaux DPE E, F ou G | Budget et MaPrimeRénov’",
  description:
    "Estimez votre budget de rénovation et MaPrimeRénov’ selon la surface, le DPE et vos revenus. Résultat gratuit et imprimable, sans e-mail ni téléphone.",
  alternates: { canonical: "https://www.zeropassoire.fr/simulateur" },
  openGraph: {
    title: "Simulateur indépendant de sortie de passoire énergétique 2026",
    description: "Chiffrez en 40 secondes votre reste à charge, votre aide potentielle et votre saut de classe DPE.",
    url: "https://www.zeropassoire.fr/simulateur",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Simulateur Zéro Passoire" }],
  },
};

const BASE_URL = "https://www.zeropassoire.fr";

const SIMULATOR_FAQS = [
  { q: "Que comprend le budget après aide ?", a: "Le simulateur chiffre des postes de travaux hors taxes, puis applique une hypothèse MaPrimeRénov’ aux travaux potentiellement éligibles. Ajoutez la TVA et les frais non prévus au moment de comparer vos devis." },
  { q: "Comment passer d’un DPE F ou G à une meilleure classe ?", a: "Le résultat propose un scénario selon votre logement et son chauffage. Faites vérifier l’isolation, la ventilation et le dimensionnement du chauffage par un professionnel. Seul un nouveau DPE permettra de connaître la classe obtenue." },
  { q: "Peut-on ajouter une prime CEE à cette estimation ?", a: "Le scénario modélise le parcours accompagné. Les certificats d’économies d’énergie y sont valorisés par l’Anah. Le calcul ne déduit donc aucune prime CEE supplémentaire." },
  { q: "Dois-je laisser mon téléphone ?", a: "Non. L’estimation et l’impression sont accessibles sans coordonnées. Le téléphone est demandé uniquement si vous choisissez un rappel." },
];

export default function SimulateurPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${BASE_URL}/simulateur#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: BASE_URL },
      { "@type": "ListItem", position: 2, name: "Simulateur", item: `${BASE_URL}/simulateur` },
    ],
  };

  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${BASE_URL}/simulateur#app`,
    name: "Simulateur Zéro Passoire 2026",
    url: `${BASE_URL}/simulateur`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
      url: `${BASE_URL}/simulateur`,
    },
    featureList: [
      "Calcul des aides MaPrimeRénov' 2026 selon profil fiscal Anah",
      "Budget indicatif HT après aide",
      "Décomposition des postes de travaux maison et appartement",
      "Calcul de l'amortissement du reste à charge par les économies d'énergie",
      "Vérification des échéances légales d'interdiction de location 2025/2028/2034",
    ],
    provider: { "@id": `${BASE_URL}/#organization` },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${BASE_URL}/simulateur#faq`,
    mainEntity: SIMULATOR_FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${BASE_URL}/simulateur#webpage`,
    url: `${BASE_URL}/simulateur`,
    name: "Simulateur Zéro Passoire — coût de sortie de passoire énergétique 2026",
    description:
      "Simulateur indépendant basé sur les taux de MaPrimeRénov’ pour une rénovation d’ampleur. Estimation immédiate, gratuite et sans inscription.",
    inLanguage: "fr-FR",
    isPartOf: { "@id": `${BASE_URL}/#website` },
    about: { "@id": `${BASE_URL}/#organization` },
    breadcrumb: { "@id": `${BASE_URL}/simulateur#breadcrumb` },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "h1 + p", ".card h3"],
    },
    hasPart: [
      { "@id": `${BASE_URL}/simulateur#app` },
      { "@id": `${BASE_URL}/simulateur#faq` },
    ],
    primaryImageOfPage: `${BASE_URL}/opengraph-image.png`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Hero & Simulator Engine */}
      <section className="py-12 sm:py-16 bg-stone-50 border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-300 px-3.5 py-1 text-xs font-semibold text-emerald-800 mb-3">
              Simulateur indépendant &middot; France métropolitaine
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-stone-900 mb-3 tracking-tight">
              Combien coûte votre sortie de passoire&nbsp;?
            </h1>
            <p className="text-stone-600 max-w-xl mx-auto text-base sm:text-lg leading-relaxed">
              Estimez le coût des travaux et votre budget après MaPrimeRénov’. <strong>Résultat immédiat, sans coordonnées.</strong>
            </p>
          </div>
          <Simulator />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-10 text-stone-700 space-y-4">
        <h2 className="font-display text-2xl font-bold text-stone-900">Comment lire votre estimation de travaux</h2>
        <p>Pour un projet de rénovation d’ampleur, nous appliquons le taux de votre catégorie aux dépenses éligibles HT, plafonnées à 30 000 € pour deux classes gagnées ou 40 000 € pour trois classes et plus.</p>
        <p>Les taux utilisés sont de 80 % pour le profil bleu, 60 % pour le jaune, 45 % pour le violet et 10 % pour le rose. Par exemple, avec 36 000 € HT éligibles et un profil violet, le scénario à deux classes donne 13 500 € d’aide potentielle, contre 16 200 € à trois classes.</p>
        <p>Le calcul suppose un logement éligible et des travaux conformes. Un audit doit confirmer le gain énergétique et les surfaces à isoler. La fourchette de prix fait varier les coûts de −7 % à +12 % autour du coût central. Comparez les devis TTC avant de fixer votre budget.</p>
        <p className="flex flex-wrap gap-4 text-brand-800 underline">
          <a href="https://www.anah.gouv.fr/document/guide-des-aides-financieres-0226">Guide Anah 2026</a>
          <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F35083">Conditions du parcours accompagné</a>
          <Link href="/methode">Notre méthode</Link>
        </p>
      </section>

      {/* Internal Linking & Pillars Cluster */}
      <section className="py-16 bg-stone-50 border-b border-stone-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="mb-10">
            <div className="inline-flex items-center gap-2 text-brand-700 text-xs font-semibold uppercase tracking-widest mb-2">
              <BookOpen size={14} /> Maillage stratégique
            </div>
            <h2 className="font-display text-3xl font-bold text-stone-900">
              Guides et réglementations pour approfondir votre simulation
            </h2>
            <p className="mt-2 text-stone-600">
              Ne prenez aucune décision de chantier sans avoir consulté les textes de loi et les guides techniques de référence.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Link
              href="/guides/interdiction-location-passoire-thermique"
              className="p-6 rounded-2xl bg-white border border-stone-200 hover:border-brand-600 transition shadow-sm group flex flex-col justify-between"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-md mb-3">
                  <Scale size={12} /> Bailleurs & Contentieux
                </div>
                <h3 className="font-display text-lg font-bold text-stone-900 group-hover:text-brand-700 transition mb-2">
                  Interdiction de location des passoires
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Calendrier des baux en métropole, décence énergétique et recours des locataires.
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-stone-100 flex items-center text-xs font-semibold text-brand-700 gap-1">
                Consulter la jurisprudence <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            <Link
              href="/guides/aides-financieres-sortie-passoire-2026"
              className="p-6 rounded-2xl bg-white border border-stone-200 hover:border-brand-600 transition shadow-sm group flex flex-col justify-between"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md mb-3">
                  <Calculator size={12} /> Fiscalité & Primes 2026
                </div>
                <h3 className="font-display text-lg font-bold text-stone-900 group-hover:text-brand-700 transition mb-2">
                  Barèmes MaPrimeRénov' & CEE 2026
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Plafonds de ressources RFR Île-de-France et Province, fiches CEE 6e période, TVA 5,5 % et prêt à taux zéro (Éco-PTZ) jusqu'à 50 000 € sur 20 ans.
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-stone-100 flex items-center text-xs font-semibold text-brand-700 gap-1">
                Voir tous les barèmes <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            <Link
              href="/guides/sortir-de-passoire-energetique-2026"
              className="p-6 rounded-2xl bg-white border border-stone-200 hover:border-brand-600 transition shadow-sm group flex flex-col justify-between"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-md mb-3">
                  <ShieldCheck size={12} /> Technique & Chantiers
                </div>
                <h3 className="font-display text-lg font-bold text-stone-900 group-hover:text-brand-700 transition mb-2">
                  Le parcours complet de travaux
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Physique thermique des déperditions, 4 archétypes constructifs (pierre pré-1948, pavillons 1970), majorité en copropriété et les 7 fraudes DGCCRF à déjouer.
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-stone-100 flex items-center text-xs font-semibold text-brand-700 gap-1">
                Découvrir le parcours <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Simulator FAQ */}
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl font-bold text-stone-900">
              Questions fréquentes sur les calculs du simulateur
            </h2>
            <p className="mt-2 text-stone-600 text-sm">
              Hypothèses, limites et données demandées.
            </p>
          </div>

          <div className="space-y-4">
            {SIMULATOR_FAQS.map((faq, idx) => (
              <details key={idx} className="faq-item group">
                <summary className="cursor-pointer font-semibold text-stone-900 flex justify-between items-center py-4">
                  <span>{faq.q}</span>
                </summary>
                <div className="pt-2 pb-4 text-stone-600 text-sm leading-relaxed border-t border-stone-100 mt-2">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
