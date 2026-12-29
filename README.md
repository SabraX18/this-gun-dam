# This Gun-Dam?

Mobile-first 2D mech survival game. This branch rebuilds the existing Phaser/TypeScript prototype without replacing its live deployment or its local save.

## Play the Foundry Nine mission
- Pick Sabra 18X, Hercules H2, or Mystic X7. Each starts with a different weapon and different mobility/armor.
- Drag anywhere on the battlefield to move. On desktop, use WASD or the arrow keys. Weapons fire automatically. Tap **Overdrive** (or Space) when charged.
- Collect energy to draft upgrades. A weapon that does not fit your frame calls in an allied mech, which uses and upgrades that weapon.
- Elite robots drop crates. A level-five weapon plus its matching system can evolve when you pick up a crate.
- The final automaton arrives at 6:00. Destroy it to clear the mission. Scrap and personal records are saved on win or loss; this build does not resume active runs after reload.

```sh
npm ci
npm test
npm run build
npm run dev
```

This is the first mission, not feature parity with Warhammer Survivors. Full-length stages, more enemy families, equipment, relics, secrets and modes are tracked in [the design brief](docs/survivors-rebuild.md). No Warhammer files were used. The three player models use the project's existing design and sprite art; original robot sprites, stage and UI were built for this project.
