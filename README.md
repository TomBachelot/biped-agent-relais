# Relais

L'agent de fidélisation de Biped. Entre deux challenges, Relais garde le lien.

Chaque matin, Relais lit les échanges avec chaque client depuis son dernier challenge, calcule une note de risque sur 10 et prépare la bonne action dans les outils de Biped : un brouillon de mail, un créneau d'appel, une proposition de rendez-vous. Pierre et Hugues valident par un geste : envoyer, appeler, supprimer, déplacer. Rien ne part sans eux.

## Mettre Relais en route chez Biped

**1. Installer le plugin.** [Télécharger la dernière version](https://github.com/TomBachelot/biped-agent-relais/releases/latest/download/relais-plugin.zip) (`relais-plugin.zip`), puis dans Claude, **Personnaliser › Plugins › Importer** ce fichier. Pour une nouvelle version, réimporter le nouveau zip depuis le même lien.

**2. Brancher les connecteurs.** Dans **Paramètres › Connecteurs** : HubSpot, Notion, Gmail, Google Agenda, Google Drive et Slack. Chacun avec le compte qui voit les données : les messageries et agendas de Pierre et de Hugues, l'espace Notion de Biped.

**3. Créer le projet Claude « Relais ».** Projets › Nouveau projet, nom « Relais », instructions « Tu es Relais. Suis le skill relais. ». Dans ce projet, ouvrir une conversation « Relais » et l'épingler : c'est là que Pierre et Hugues parlent à Relais (« Pourquoi ce client est à 8 ? », « Réécris plus court », « Je l'ai eu, il revient en mai »).

**4. Écrire « Installe Relais » dans cette conversation.** Relais vérifie chaque connecteur et les 4 champs Relais de HubSpot, crée le canal `#relais` (privé, Pierre et Hugues invités), le Google Doc « Relais · style de Pierre » et la tâche planifiée « Relais · passage du matin ». Il répond par une liste ✅ / ❌ / ➡️, puis lance son premier passage : le premier message arrive dans `#relais`. On peut le refaire sans risque.

La tâche planifiée est le réveil de Relais : tous les jours à 8h15, elle lance le passage du matin, et le message arrive dans `#relais` vers 8h30. Elle tourne dans le cloud : l'ordinateur peut être éteint. Les week-ends et jours fériés, Relais ne fait rien. Le premier jour ouvré du mois, il ajoute le bilan mensuel. Si Relais ne peut pas créer la tâche lui-même, sa liste donne les réglages à recopier dans Tâches planifiées › Nouvelle tâche.

Ensuite, Pierre et Hugues répondent à Relais dans le fil du client sur `#relais`. Le Google Doc « Relais · style de Pierre » se remplit tout seul quand Pierre modifie un brouillon avant de l'envoyer ; il peut aussi y écrire ses règles à la main.

## Ce que Relais écrit, et seulement ça

- Les 4 champs du groupe « Relais » sur les fiches entreprise HubSpot : Risque, Raison, Prochaine action, Date limite.
- Des notes HubSpot qui commencent par `[Relais]` : sa mémoire.
- Des brouillons de mail, des créneaux sans invité, le Google Doc de style, le canal `#relais` et ses messages.
- À l'installation, sa tâche planifiée « Relais · passage du matin ».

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
