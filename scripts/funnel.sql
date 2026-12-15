-- Sessions par page d’entrée sur les 30 derniers jours. À exécuter dans Supabase.
with sessions as (
  select session_id,
    max(properties->>'landing') filter (where event_name='session_start') as landing,
    bool_or(event_name='simulator_click') as cta,
    bool_or(event_name='simulator_completed') as result,
    bool_or(event_name='lead_started') as form,
    bool_or(event_name='lead_error') as failed,
    bool_or(event_name='partner_click') as partner
  from public.events
  where event_name != 'supabase_keep_alive'
    and created_at >= now() - interval '30 days' and session_id is not null
  group by session_id
), requests as (
  select session_id, bool_or(consent_callback) as callback
  from public.leads
  where created_at >= now() - interval '30 days' and session_id is not null
    and simulation->'input' is not null
  group by session_id
)
select coalesce(landing, '(inconnue)') as entree, count(*) as sessions,
       count(*) filter (where cta) as clics_simulateur,
       count(*) filter (where result) as resultats,
       count(*) filter (where form) as formulaires_commences,
       count(requests.session_id) as demandes_enregistrees,
       count(*) filter (where callback) as rappels_demandes,
       count(*) filter (where failed) as erreurs,
       count(*) filter (where partner) as clics_partenaire
from sessions full join requests using (session_id)
group by 1 order by demandes_enregistrees desc, sessions desc;

-- Réponses techniques de ViteUnDevis par catégorie sur 30 jours.
select properties->>'category' as categorie,
       properties->>'outcome' as resultat,
       count(*) as demandes
from public.events
where event_name = 'partner_dispatch'
  and created_at >= now() - interval '30 days'
group by 1, 2 order by 1, 2;
