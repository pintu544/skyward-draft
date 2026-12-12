# DESIGN — Skyward Draft

## Architecture

React owns the visible game states, input, settings and overlays. The game engine accepts elapsed time and actions, owns simulation state and emits events. Canvas consumes snapshots for scene geometry and PNG art. Standard HTML controls keep the navigation and settings keyboard reachable. The browser frame loop pauses when the tab is hidden and caps catch-up to protect collision timing.

## Data model and contracts

A run owns a clock, phase, wave, lane, score, combo, effects and spawn rows. Each choice is applied once. A storage adapter holds a versioned score and activity record in localStorage, retaining an in-memory copy when storage is unavailable. Defaults are quiet audio and the operating system's motion preference. There are no network endpoints.

## Key decisions

- A shared clock includes drafts to keep booth sessions predictable. Timeout applies the first offered upgrade in booth mode. Personal mode can choose untimed drafts before starting.
- The UTC calendar date as `YYYYMMDD` is the visible booth seed. The board uses the launch seed until the player leaves results or replays. A new flight reads the current UTC date. Booth rows are scheduled from draft deadlines so pick time cannot change the course, and cards use a separate random stream from rows.
- The records adapter keeps the previous unscoped board and a top five for each daily booth seed under its existing storage key. Activity remains cumulative on the device.
- Each draft offers one of the active powers alongside two standard upgrades. Lane Dash jumps across lanes and can collect the center shard during its sweep. Hazard Phase temporarily protects the current lane. With both equipped, the dash sweep also phases, allowing center pickups through a blocked landing lane.
- A missed shard or unshielded hit breaks the streak. A fixed speed per row prevents a later row overtaking an earlier one. The surge adds charged shards and striped barriers.
- Short manual or visibility-triggered pauses protect precision. A booth inactivity deadline restores the start screen after results or pause.
- Canvas uses a normalized world and a DPR-limited backing store. React only updates the HUD when visible values change.
- The main surface uses a twilight flight poster, quiet plum framing and amber action. On desktop the stage leads with a narrow flight board alongside. On mobile the game and controls come first.

## Risks

1. A resize can blur the stage or break touch targeting. Repaint on resize and map touches against the live bounds.
2. Users can leave in the middle of a draft. Keep a bounded default and pause behind an inactive tab.
3. Browsers differ in share and storage support. Verify file export and unavailable-storage behavior independently.
