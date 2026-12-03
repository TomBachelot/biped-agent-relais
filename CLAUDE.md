# biped-agent-relais

Plugin Claude de Relais, l'agent de fidélisation de Biped.

## Règle absolue

- Aucun nom ni e-mail de vrai client dans le code, les tests, les commits, les pull requests ou la documentation.
- Aucune donnée client, clé ou mot de passe dans le dépôt.

## Travail

- Faire uniquement ce qui est demandé, en changeant seulement le point demandé.
- Travailler sur une branche et ouvrir une pull request vers `main`. Ne jamais la fusionner sans l'accord de Tom.
- Les tests (`node --test tests/*.test.mjs`) passent avant chaque fusion.
- Toute règle change à la fois dans son programme (`skills/relais/scripts/`), ses tests et `skills/relais/SKILL.md`.
