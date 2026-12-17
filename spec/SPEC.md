# SPEC — Skyward Draft

The approved event specification is in ../spec/SPEC.md relative to the app root. This file records the local implementation scope the maintainer approved on 2026-12-12.

## Users and outcome

Event attendees can start and finish a short replayable arcade flight on a shared booth screen or phone. Spectators can see the action and the local standings.

## Requirements

- FR-1. Start a 90-second session in one action. Use keyboard or touch to switch lanes, avoid obstacles and collect shards to increase score and combo.
- FR-2. Play three escalating waves. At both boundaries offer one upgrade from three. Intensify the final 15 seconds and finish with a score, grade and one-action replay.
- FR-3. With booth mode enabled, show a pausable attract loop, larger type and local standings. Return idle results and paused runs to the start.
- FR-4. Store scores and activity on the current device and provide a shareable PNG. Label replay and throughput metrics with their scope and calculate queue conversion from a staff tally.
- FR-5. Default to muted. Support reduced motion, distinct hazard and pickup geometry, visible focus, keyboard controls and touch feedback where supported.
- FR-6. Verify logic, typecheck, build and browser flows. Ship original programmatic art, MIT licensing, project documentation and honest AI tool notes.
- FR-7. Show the daily UTC seed in booth mode. Attempts on the same seed share the course and scoring schedule, and their scores rank on that seed's device-local board. Credit a flight that crosses midnight to the seed it started on.
- FR-8. Offer Lane Dash and Hazard Phase across the two drafts. Each changes flight play on keyboard and touch, and drafting both unlocks protected dashes.
- FR-9. Show booth and surge screenshots in the README, describe the activity instrumentation and document the JetBrains evidence status. GitHub Actions runs tests, typecheck and build for pushes and pull requests.

## Release scope

Local build and local commit. Hosting, public submission, video and a verified Junie or WebStorm session are deferred.

## Judging

Implementation maps to FR-1, FR-2 and FR-6. Design maps to FR-3 and FR-5. Impact maps to FR-3 and FR-4. The draft mechanism in FR-2 carries the concept. Presentation maps to FR-4 and FR-6.
