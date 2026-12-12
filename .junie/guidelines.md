# Skyward Draft guidelines

- Read `spec/SPEC.md` and `spec/DESIGN.md` before changing the game.
- Keep deterministic gameplay rules in `src/game/engine.ts`. Keep the timer, choices, results and controls reachable through the normal React UI.
- Preserve the 90-second session, both draft windows, keyboard and touch input, reduced motion and muted startup.
- Draw game assets in code. Keep browser-local scores and staff tallies on the device.
- Run `npm test`, `npm run typecheck` and `npm run build`. Exercise the affected flow in a browser.
- Record JetBrains tool evidence in `AI_SHOWCASE.md` only after a confirmed tool session. Publishing requires separate authorization.
