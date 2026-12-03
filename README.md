# Relais

L'agent de fidélisation de Biped. Entre deux challenges, Relais garde le lien.

Chaque matin, Relais lit les échanges avec chaque client depuis son dernier challenge, calcule une note de risque sur 10 et prépare la bonne action dans les outils de Biped : un brouillon de mail, un créneau d'appel, une proposition de rendez-vous. Pierre et Hugues valident par un geste : envoyer, appeler, supprimer, déplacer. Rien ne part sans eux.

## Installer Relais dans Claude

1. Dans Claude, ouvrir **Personnaliser › Plugins**.
2. Ajouter la marketplace `TomBachelot/biped-agent-relais`.
3. Installer le plugin **relais**.

## Contenu

| Fichier | Rôle |
| --- | --- |
| `skills/relais/SKILL.md` | Les instructions de Relais |
| `skills/relais/scripts/note.mjs` | Le calcul de la note de risque |
| `skills/relais/scripts/decision.mjs` | Le choix de l'action et des 5 clients du jour |
| `skills/relais/scripts/slack.mjs` | L'écriture du message Slack du matin |
| `tests/note.test.mjs` | Les cas de test de la note |
| `tests/decision.test.mjs` | Les cas de test de l'action |
| `tests/slack.test.mjs` | Les cas de test du message Slack |
| `.claude-plugin/` | La fiche du plugin et de la marketplace |

## Tests

Les tests se lancent tout seuls sur GitHub à chaque changement. En local : `node --test tests/note.test.mjs tests/decision.test.mjs tests/slack.test.mjs`.
