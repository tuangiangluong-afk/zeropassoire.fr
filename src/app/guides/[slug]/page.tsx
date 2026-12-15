import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calculator } from "lucide-react";
import MobileStickyBar from "@/components/MobileStickyBar";
import { getAllGuides, getGuideBySlug } from "@/lib/mdx";
import { formatPageTitle, truncateDesc, formatH1, formatH2 } from "@/lib/seo";
import { AUTHOR, PRIMARY_SOURCES } from "@/lib/schema";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site";

const BASE = SITE_URL;

const GUIDE_COVERS: Record<string, string> = {
  "sortir-de-passoire-energetique-2026": "/images/chantier-isolation-ite.webp",
  "aides-financieres-sortie-passoire-2026": "/images/pompe-chaleur-installation.webp",
  "interdiction-location-passoire-thermique": "/images/thermographie-maison.webp",
  "pompe-a-chaleur-air-eau-prix-aides-consommation-2026": "/images/pompe-chaleur-installation.webp",
  "ite-vs-iti-isolation-exterieur-interieur-comparatif": "/images/chantier-isolation-ite.webp",
  "isolation-combles-perdus-amenages-guide-prix-r7": "/images/isolation-combles.webp",
  "changement-fenetres-double-vitrage-gain-dpe-rentabilite": "/images/menuiserie-fenetre.webp",
  "mon-accompagnateur-renov-mar-role-cout-obligation": "/images/audit-conseil.webp",
  "maprimerenov-parcours-accompagne-2026-baremes-plafonds": "/images/audit-conseil.webp",
  "passoire-thermique-bail-en-cours-droits-proprietaire-locataire": "/images/thermographie-maison.webp",
  "audit-energetique-obligatoire-vente-maison-prix-validite": "/images/thermographie-maison.webp",
  "interdiction-location-passoire-thermique-g-2025-2026-vrai-faux-copropriete": "/images/blog/interdiction-location-passoire-thermique-g-2025-2026-vrai-faux-copropriete.png",
};

export async function generateStaticParams() {
  return getAllGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return {};
  const url = `${BASE}/guides/${slug}`;
  const pageTitle = formatPageTitle(guide.title, "Zéro Passoire");
  const pageDesc = truncateDesc(guide.description, 155);
  const coverUrl = GUIDE_COVERS[slug] || "/opengraph-image.png";
  return {
    title: pageTitle,
    description: pageDesc,
    alternates: { canonical: url },
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      url,
      locale: "fr_FR",
      type: "article",
      publishedTime: guide.publishedAt,
      authors: ["Zéro Passoire"],
      images: [{ url: coverUrl, width: 1200, height: 630, alt: guide.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDesc,
      images: [coverUrl],
    },
  };
}

function formatFrDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const url = `${BASE}/guides/${slug}`;
  const schemas: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${url}#article`,
      headline: guide.title,
      description: guide.description,
      datePublished: guide.publishedAt,
      dateModified: CONTENT_UPDATED,
      inLanguage: "fr-FR",
      isAccessibleForFree: true,
      author: AUTHOR,
      citation: [
        "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000043956924",
        "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000050619700",
        "https://france-renov.gouv.fr/aides/simulation",
      ],
      publisher: {
        "@type": "Organization",
        "@id": `${BASE}/#organization`,
        name: "Zéro Passoire",
        url: BASE,
        logo: { "@type": "ImageObject", url: `${BASE}/opengraph-image.png`, width: 1200, height: 630 },
      },
      isPartOf: { "@id": `${BASE}/#website` },
      about: [
        { "@type": "Thing", name: "Sortie de passoire thermique" },
        { "@type": "Thing", name: "Rénovation énergétique" },
        { "@type": "Thing", name: "MaPrimeRénov'" },
      ],
      mentions: [
        { "@type": "Thing", name: "DPE" },
        { "@type": "Thing", name: "Légifrance" },
        { "@type": "Thing", name: "ADEME" },
      ],
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: GUIDE_COVERS[slug] ? `${BASE}${GUIDE_COVERS[slug]}` : `${BASE}/opengraph-image.png`,
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", "h1 + p", ".prose-zeropassoire > h2:first-of-type", ".prose-zeropassoire > h2:first-of-type + p"],
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: BASE },
        { "@type": "ListItem", position: 2, name: "Guides", item: `${BASE}/guides` },
        { "@type": "ListItem", position: 3, name: guide.title, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": url,
      url,
      name: guide.title,
      description: guide.description,
      inLanguage: "fr-FR",
      isPartOf: { "@id": `${BASE}/#website` },
      about: { "@id": `${BASE}/#organization` },
      breadcrumb: { "@id": `${url}#breadcrumb` },
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", "h1 + p", ".prose-zeropassoire > h2:first-of-type", ".prose-zeropassoire > h2:first-of-type + p"],
      },
    },
  ];

  // HowTo schema — auto-generated from H2 headings of the guide (skip FAQ + intro headings).
  const STEP_SKIP = /^(questions? fr[eé]quentes?|introduction|aller plus loin|conclusion|résumé|à retenir)/i;
  const howToSteps = guide.toc
    .filter((h) => h.level === 2 && !STEP_SKIP.test(h.text))
    .map((h, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: h.text,
      text: h.text,
      url: `${url}#${h.id}`,
    }));
  if (howToSteps.length >= 3) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "HowTo",
      "@id": `${url}#howto`,
      name: guide.title,
      description: guide.description,
      inLanguage: "fr-FR",
      totalTime: guide.readTime ? `PT${guide.readTime.replace(/\s*min.*/i, "M")}` : undefined,
      step: howToSteps,
    });
  }

  if (guide.faqs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: guide.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: stripHtml(f.answer) },
      })),
    });
  }

  const allGuides = getAllGuides();
  const currentTokens = new Set(
    slug.split("-").concat((guide.category || "").toLowerCase().split(/\s+/))
  );
  const relatedGuides = allGuides
    .filter((g) => g.slug !== slug)
    .map((g) => {
      let score = 0;
      if (g.category && guide.category && g.category === guide.category) score += 6;
      for (const t of g.slug.split("-")) {
        if (t.length > 3 && currentTokens.has(t)) score += 2;
      }
      return { guide: g, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.guide);

  return (
    <article className="py-16 bg-white">
      {schemas.map((s, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link
          href="/guides"
          className="inline-flex items-center gap-2 text-sm text-stone-600 hover:text-brand-700 mb-6"
        >
          <ArrowLeft size={16} /> Tous les guides
        </Link>
        <div className="text-xs uppercase tracking-widest text-brand-700 font-semibold mb-3">
          {guide.category} &middot; {guide.readTime}
        </div>
        <h1 className="font-display text-4xl font-bold text-stone-900 leading-tight mb-4">
          {formatH1(guide.title)}
        </h1>
        <p className="text-lg text-stone-600 mb-5 leading-relaxed">{guide.description}</p>

        {/* Byline : auteur identifiable, date de publication réelle et date de
            révision distinctes. C'est le minimum E-E-A-T sur un sujet YMYL. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 mb-10 pb-6 border-b border-stone-200">
          <span>
            Par <Link href="/methode" className="font-medium text-stone-700 underline decoration-stone-300 hover:text-brand-700">{AUTHOR.name}</Link>
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={guide.publishedAt}>Publié le {formatFrDate(guide.publishedAt)}</time>
          <span aria-hidden="true">·</span>
          <time dateTime={CONTENT_UPDATED}>Mis à jour le {formatFrDate(CONTENT_UPDATED)}</time>
        </div>

        {/* Above-the-fold conversion: one tap on the DPE class pre-fills the simulator. */}
        <div className="mb-10 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 sm:p-6">
          <p className="font-display text-lg font-bold text-stone-900 mb-1">
            Combien d&apos;aides pour votre logement&nbsp;?
          </p>
          <p className="text-sm text-stone-700 mb-4">
            Sélectionnez votre DPE pour estimer les travaux et le budget après aide, sans donner vos coordonnées.
          </p>
          <div className="flex flex-wrap gap-2">
            {(["G", "F", "E"] as const).map((c) => (
              <Link
                key={c}
                data-placement="guide-dpe"
                href={`/simulateur?classe=${c}`}
                className="btn-primary !px-5 !py-2.5 text-sm"
              >
                Je suis en {c}
              </Link>
            ))}
            <Link href="/simulateur" className="inline-flex items-center px-4 py-2.5 text-sm font-semibold text-emerald-800 underline">
              Je ne sais pas
            </Link>
          </div>
        </div>

        {GUIDE_COVERS[slug] && (
          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden mb-10 border border-stone-200 shadow-sm bg-stone-100">
            <Image
              src={GUIDE_COVERS[slug]}
              alt={guide.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        <div
          className="prose-zeropassoire max-w-none"
          dangerouslySetInnerHTML={{ __html: guide.htmlBody }}
        />

        {/* Méthode et sources, en bas de chaque guide : ce bloc est ce qu'un
            évaluateur (humain ou moteur) peut vérifier. */}
        <section className="mt-12 rounded-2xl border border-stone-200 bg-stone-50 p-6">
          <h2 className="font-display text-lg font-bold text-stone-900 mb-3">Méthode et sources</h2>
          <p className="text-sm text-stone-600 leading-relaxed mb-4">
            Les chiffres cités dans ce guide proviennent des textes ci-dessous. Les montants
            d&apos;aides et de travaux sont des estimations&nbsp;: ils ne remplacent ni un devis
            ni un audit énergétique réglementaire. Une erreur&nbsp;?{" "}
            <Link href="/contact" className="underline hover:text-stone-800">Signalez-la</Link>{" "}
            — correction sous 7 jours ouvrés.
          </p>
          <ul className="grid sm:grid-cols-2 gap-2 text-xs text-stone-600">
            {PRIMARY_SOURCES.map((source) => (
              <li key={source} className="flex gap-2">
                <span aria-hidden="true" className="text-brand-700">•</span>
                <span>{source}</span>
              </li>
            ))}
          </ul>
          <Link href="/methode" className="mt-4 inline-flex text-xs font-semibold text-brand-700 hover:underline">
            Lire la méthode complète et la politique de correction →
          </Link>
        </section>

        <div className="mt-16 p-6 rounded-2xl bg-brand-50 border border-brand-200 text-center">
          <h3 className="font-display text-2xl font-bold text-stone-900 mb-2">
            Simulez vos aides travaux en 40 secondes
          </h3>
          <p className="text-stone-700 mb-5 text-sm">
            Le simulateur vous donne votre budget indicatif selon votre classe DPE.
          </p>
          <Link href="/simulateur" className="btn-primary inline-flex">
            Estimer mon reste à charge
          </Link>
        </div>
        <MobileStickyBar />

        {/* Dynamic Internal Mesh: Related Guides & Pillars */}
        {relatedGuides.length > 0 && (
          <div className="mt-16 pt-12 border-t border-stone-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-stone-900">
                  {formatH2(`Guides associés : ${guide.title.split(":")[0].trim()}`)}
                </h2>
                <p className="text-stone-600 text-sm mt-1">
                  Complétez votre analyse avec nos autres dossiers de référence.
                </p>
              </div>
              <Link
                href="/guides"
                className="text-xs font-semibold text-brand-700 hover:text-brand-800 hidden sm:inline-flex items-center gap-1"
              >
                Tous les guides <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedGuides.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/guides/${rel.slug}`}
                  className="p-4 rounded-xl border border-stone-200 hover:border-brand-600 transition bg-stone-50 hover:bg-white group flex flex-col justify-between"
                >
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-700 mb-1">
                      {rel.category} &middot; {rel.readTime}
                    </div>
                    <h3 className="font-display font-bold text-sm text-stone-900 group-hover:text-brand-700 transition line-clamp-2">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-stone-600 mt-2 line-clamp-2">
                      {rel.description}
                    </p>
                  </div>
                  <div className="mt-3 text-xs font-semibold text-brand-700 flex items-center gap-1 pt-2 border-t border-stone-100">
                    Consulter <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
