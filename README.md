# zeropassoire.fr

Site de sensibilisation et simulateur de sortie de passoire énergétique (logements classés E, F ou G au DPE).

## Stack

- Next.js 15 App Router, TypeScript
- Tailwind 3 avec palette personnalisée (`brand` emerald, `alert` amber, `stone` neutres)
- Fonts : Space Grotesk (display) + Inter (body) via `next/font/google`
- Contenu guides : Markdown + gray-matter, lu au runtime via `src/lib/mdx.ts`

## Démarrer

```bash
npm install
npm run dev
```

## Simulateur

La logique de calcul est dans `src/lib/pricing.ts` (barèmes 2026 : prix travaux par m², plafonds MaPrimeRénov’ pour une rénovation d’ampleur, sortie de passoire). Modifier dans ce seul fichier pour garder le simulateur cohérent avec les guides.

## Déploiement

Vercel, output « Standalone » non requis (serverless default).

## Mesure et mise en relation

Le rapport `scripts/funnel.sql` regroupe les sessions par page d’entrée sans exporter de coordonnées. Les simulations terminées, demandes enregistrées et rappels demandés sont distincts. Vérifier les ventes auprès du partenaire.

Les tables de `supabase/migrations` et les variables serveur `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` sont nécessaires à l’enregistrement. L’envoi des synthèses utilise `RESEND_API_KEY`, `RESEND_FROM`, `LEAD_NOTIFY_EMAIL` et éventuellement `RESEND_FALLBACK_FROM`. Le résultat en ligne reste utilisable même en cas d’erreur.

Une fois accepté par [ViteUnDevis](https://www.viteundevis.com/affiliate/), définir `NEXT_PUBLIC_VITEUNDEVIS_URL` avec le lien public HTTPS approuvé, puis redéployer. Aucune donnée du projet ne figure dans ce lien. La transmission par API nécessite un consentement distinct et ne fonctionne que sur Vercel en production.
Le serveur utilise en priorité `VITEUNDEVIS_API_KEY`, sinon la configuration chiffrée dans le stockage privé Supabase. Une rotation de la clé de service Supabase nécessite de reconfigurer la clé partenaire. Pour suspendre les demandes, définir `VITEUNDEVIS_ENABLED=false` ou `VITEUNDEVIS_TEST_MODE=true` et redéployer. Ne jamais placer de clé dans une variable publique.

Lancer `node --test scripts/test*.mjs` avec Node 24 pour tester le simulateur et les réponses partenaire sans envoi réseau. Les événements `partner_dispatch` indiquent le résultat technique. Une demande acceptée ne garantit aucun reversement.
