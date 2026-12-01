# biped-agent

Agent de suivi des clients Biped : connexion, classement par risque et brouillons à valider (rien n'est envoyé).

## Lancer en local

```bash
npm install
cp .env.example .env.local
npm run dev
npm test
```

Puis ouvrir http://localhost:3000.

## Variables d'environnement

| Variable | Valeur |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publishable du projet Supabase |

Ces variables sont lues au build : après les avoir ajoutées ou modifiées sur Vercel, redéployer.
