# Research — 2026-12-12

- [Subway Surfers on Poki](https://poki.com/en/g/subway-surfers) presents the playable area as the primary surface and publishes separate desktop and mobile controls. Skyward Draft also leads with the stage and keeps phone controls next to the flight area.
- [Google PAC-MAN Doodle](https://www.google.com/logos/2010/pacman10-i.html) shows how an arcade playfield can carry most of the presentation on an entry page. Skyward Draft uses a self-contained stage and a single start action. Game rules and artwork were designed independently.
- [React effects](https://react.dev/reference/react/useEffect) document cleanup for external systems. The animation loop, input and visibility listeners each clean up on unmount.
- [Vite Getting Started](https://vite.dev/guide/) documents the Node requirements and development/build scripts.
- [MDN animation frame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) documents timestamp-based progression and background throttling. The game uses elapsed frame time and explicitly pauses on tab hide.
- [MDN Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) documents file support via canShare and transient activation. The PNG is prepared ahead of the share click, with a download fallback.
- Modern Web Guidance's responsive design, motion and efficient background processing guides informed the responsive shell, motion control and frame scheduling. The game uses standard Canvas 2D for drawing and HTML for controls.
- [MDN UTC date formatting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString) documents the UTC calendar date used for the daily course seed.
- [GitHub Actions Node.js guide](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs) documents dependency installation and verification jobs on a hosted runner.
