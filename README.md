# Skyward Draft

A 90-second arcade sky-runner for event booths and phones. Dodge barriers, thread lanes for shards and draft two upgrades before the final surge. The game runs entirely in the browser.

![Skyward Draft booth start screen with the daily seed and flight board](docs/skyward-booth.png)

![A Skyward Draft glider flying through the final surge with Lane Dash and Hazard Phase equipped](docs/skyward-surge.png)

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Add `?booth=1` for the booth layout.

| Input | Action |
| --- | --- |
| Arrow keys or WASD | Shift one lane |
| Tap a lane or use the Up and Down buttons | Steer on touch |
| 1, 2, 3 or select a draft card | Pick one upgrade |
| Space or Dash | Activate Lane Dash when equipped |
| F or Phase | Activate Hazard Phase when equipped |
| P, Escape or the pause button | Pause or resume |

The clock reaches the drafts at 0:25 and 0:55 elapsed. Each timed draft offers eight seconds to pick, with option 1 applied on timeout. Personal play offers untimed drafts on the start screen. The final surge begins at 1:15 elapsed. Hidden tabs pause active runs.

Each draft offers one active power. **Lane Dash** jumps from edge to edge (up from the center) and can scoop a center shard during the dash. **Hazard Phase** lets the glider pass through hazards and barriers for a short window. With both equipped, a dash also phases through the landing lane, even while the Phase button recharges.

Shards earn 100 points, or 180 for charged shards. Every four consecutive pickups increase the multiplier up to ×5 by default. A hit costs up to 120 points and breaks the streak. A missed shard also breaks the streak unless an upgrade protects it. Grade thresholds are C at 4,000, B at 10,000, A at 20,000 and S at 30,000.

## Booth operation

Booth mode enlarges the controls and type and shows a pausable attract preview. Idle results and paused games return to the start screen after 20 seconds. Sound starts muted on each load. The Reduce motion control follows the system preference initially and can be toggled in the game. Pickups are diamonds and hazards are striped bars. Supported touch devices can provide brief hit feedback.

The flight board shows the daily seed as `YYYYMMDD` in UTC. Booth attempts on that seed share the same draft offers, course and wave timing. The top five scores for each seed stay on this device. A flight that crosses midnight is credited to its launch seed. Players can add up to three initials to a top-five entry. Share score opens the system share sheet when PNG files are supported. Other browsers download the PNG directly. Private or restricted browser storage may keep only the standings for the current page session.

Skyward Draft is instrumented for booth throughput, replay and queue conversion. Starts per visible hour uses accumulated foreground booth time and appears after at least one minute. Replays per finish divides explicit replays by completed booth flights. Staff log each arrival once and record their first flight to measure conversion for the observed queue. Scores and activity stay on this device.

## Verify

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

The Node tests cover scoring, upgrades and their synergy, deterministic booth courses, wave timing, grades and local records. GitHub Actions runs tests, typecheck and build on pushes and pull requests. The Vite production output is in `dist/`. See the [build notes](spec/SPEC.md) and the [AI showcase](AI_SHOWCASE.md) for implementation scope and recorded tool usage.

Canvas art, UI icon paths and audio cues were authored in code. Skyward Draft is released under the [MIT license](LICENSE).
