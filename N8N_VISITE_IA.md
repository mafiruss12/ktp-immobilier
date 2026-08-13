# Organisation des visites par IA (n8n)

## Flux
1. Visiteur clique **Demander une visite** → `/annonces/[id]/visite-ia`
2. Chat envoie les messages à `POST /api/visite-ia`
3. Si `N8N_VISITE_WEBHOOK_URL` est défini → webhook n8n
4. Sinon → fallback conversationnel local (créneau + WhatsApp)

## Variable d'environnement (Vercel)
```
N8N_VISITE_WEBHOOK_URL=https://<votre-instance-n8n>/webhook/ktp-visite
```

## Workflow n8n recommandé
1. **Webhook** (POST) — body: `{ bien, session_id, message, history }`
2. **AI Agent / OpenAI / Grok** — prompt système:
   - Organiser une visite immobilière KTP
   - Ne jamais révéler adresse exacte ni téléphone propriétaire
   - Collecter: jour, créneau, nom, WhatsApp +225
3. **IF** numéro WhatsApp détecté → **HTTP** créer visite via API KTP ou **Supabase** insert `visites`
4. **Respond to Webhook** — `{ "reply": "..." }`

## Autres services utiles
| Service | Usage |
|---------|--------|
| **n8n** (cloud ou self-host) | Orchestration agent + webhooks |
| **Supabase Storage** | Photos / vidéos des biens |
| **Resend** ou **Brevo** | Email agent quand visite qualifiée |
| **WhatsApp Cloud API** ou **Twilio** | Confirmation au client |
| **Cal.com** (optionnel) | Créneaux agents |
| **xAI / OpenAI / Anthropic** | LLM dans n8n |

## Sécurité
- Ne pas exposer `service_role` dans n8n public sans auth webhook
- Filtrer les champs bien (pas lat/lng, pas proprio) — déjà fait côté `/api/visite-ia`
