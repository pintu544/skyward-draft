# AI showcase

| Tool | Status | Evidence |
| --- | --- | --- |
| Codex | Used | Implemented the game, Canvas 2D art, tests, booth UI, score export and documentation. Ran the local verification commands and exercised the game in Chromium. Separate reviewer sessions checked the flight and booth slices. |
| Kiro CLI | Authentication pending | Kiro CLI 3.10.2 was available. A no-tools booth handoff review was attempted on 2026-12-12 and the CLI returned `Not logged in`. Kiro generated no review or project changes in this session. |
| JetBrains Junie and WebStorm | Session not yet recorded | The repository includes Junie guidelines and shared WebStorm run configurations. |

## Method

The approved sibling spec set the scope and timing. Codex implemented the simulation and checked scoring, draft effects and wave transitions with the Node test runner. It used keyboard and touch browser inputs to inspect the rendered states and validate the user flow. The score card is generated from the finished run and original canvas art. Booth mode is instrumented for local throughput, replay and queue conversion, with staff tallies supplying the conversion data.

Useful evidence for a future JetBrains session includes the exact task prompt, the resulting diff or test run, and the tool and date. Record activity only after it has happened.
