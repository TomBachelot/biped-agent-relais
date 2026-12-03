# biped-agent-relais

Plugin Claude de Relais, l'agent de fidélisation de Biped.

## Règle absolue

- Aucun nom ni e-mail de vrai client dans le code, les tests, les commits, les pull requests ou la documentation.
- Aucune donnée client, clé ou mot de passe dans le dépôt.

## Travail

- Faire uniquement ce qui est demandé, en changeant seulement le point demandé.
- Travailler sur une branche et ouvrir une pull request vers `main`. Ne jamais la fusionner sans l'accord de Tom.
- Les tests (`node --test tests/note.test.mjs tests/decision.test.mjs tests/slack.test.mjs`) passent avant chaque fusion.
- Toute règle de la note, du choix de l'action ou du message Slack change à la fois dans le programme (`skills/relais/scripts/note.mjs`, `decision.mjs` ou `slack.mjs`), ses tests et `skills/relais/SKILL.md`.
