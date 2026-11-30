# biped-agent

Squelette Next.js qui vérifie la connexion à Supabase.

## Lancer en local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Puis ouvrir http://localhost:3000.

## Variables d'environnement

| Variable | Valeur |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publishable du projet Supabase |

Ces variables sont lues au build : après les avoir ajoutées ou modifiées sur Vercel, redéployer.
