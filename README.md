# Relais

L'agent de fidélisation de Biped. Entre deux challenges, Relais garde le lien.

Chaque matin, Relais lit les échanges avec chaque client depuis son dernier challenge, calcule une note de risque sur 10 et prépare la bonne action dans les outils de Biped : un brouillon de mail, un créneau d'appel, une proposition de rendez-vous. Pierre et Hugues valident par un geste : envoyer, appeler, supprimer, déplacer. Rien ne part sans eux.

## Mettre Relais en route chez Biped

**1. Installer le plugin.** [Télécharger la dernière version](https://github.com/TomBachelot/biped-agent-relais/releases/latest/download/relais-plugin.zip) (`relais-plugin.zip`), puis dans Claude, **Personnaliser › Plugins › Importer** ce fichier. Pour une nouvelle version, réimporter le nouveau zip depuis le même lien.

**2. Brancher les connecteurs.** Dans **Paramètres › Connecteurs** : HubSpot, Notion, Gmail, Google Agenda, Google Drive et Slack. Chacun avec le compte qui voit les données : les messageries et agendas de Pierre et de Hugues, l'espace Notion de Biped.

**3. Écrire « Installe Relais » dans Claude.** Relais vérifie chaque connecteur et les 4 champs Relais de HubSpot, crée le canal `#relais` (privé, Pierre et Hugues invités) et le Google Doc « Relais · style de Pierre ». Il répond par une liste ✅ / ❌ / ➡️, puis lance son premier passage : le premier message arrive dans `#relais`. On peut le refaire sans risque.

**4. Créer le projet et la tâche.** Les deux lignes ➡️ de la liste, à faire à la main :
- **Projet Claude « Relais »**, consigne « Tu es Relais. Suis le skill relais. ». Pierre et Hugues y parlent à Relais : « Pourquoi ce client est à 8 ? », « Réécris plus court », « Je l'ai eu, il revient en mai ».
- **Tâches programmées › Nouvelle tâche**, du lundi au vendredi à 8h15 (le message arrive vers 8h30), consigne :

```
Lance le passage du matin de Relais pour aujourd'hui, en suivant le skill relais (section 3).
```

La tâche tourne quand l'application Claude est ouverte sur un ordinateur allumé. S'il était éteint à 8h15, elle part au démarrage suivant. Les jours fériés, Relais ne fait rien. Le premier jour ouvré du mois, il ajoute le bilan mensuel.

Ensuite, Pierre et Hugues répondent à Relais dans le fil du client sur `#relais`. Le Google Doc « Relais · style de Pierre » se remplit tout seul quand Pierre modifie un brouillon avant de l'envoyer ; il peut aussi y écrire ses règles à la main.

## Ce que Relais écrit, et seulement ça

- Les 4 champs du groupe « Relais » sur les fiches entreprise HubSpot : Risque, Raison, Prochaine action, Date limite.
- Des notes HubSpot qui commencent par `[Relais]` : sa mémoire.
- Des brouillons de mail, des créneaux sans invité, le Google Doc de style, le canal `#relais` et ses messages.

## Contenu

| Fichier | Rôle |
| --- | --- |
| `skills/relais/SKILL.md` | Les instructions de Relais |
| `skills/relais/scripts/note.mjs` | Le calcul de la note de risque |
| `skills/relais/scripts/decision.mjs` | Le choix de l'action et des 5 clients du jour |
| `skills/relais/scripts/memoire.mjs` | La lecture des notes `[Relais]` : propositions en cours, refus |
| `skills/relais/scripts/slack.mjs` | Le message Slack du matin |
| `skills/relais/scripts/bilan.mjs` | Le bilan mensuel pour Hugues |
| `skills/relais/scripts/calendrier.mjs` | Jours ouvrés et jours fériés |
| `tests/` | Les cas de test de chaque programme, et une simulation de clients types sur 13 mois |
| `.claude-plugin/` | La fiche du plugin |

## Tests

Les tests se lancent tout seuls sur GitHub à chaque changement. En local : `node --test tests/*.test.mjs`.
