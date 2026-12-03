# Isotope Metronome

**Isotope Metronome** is a 2D HTML5 physics puzzle game set inside a futuristic cyclotron containment facility. Players will adjust half-life metronome rigs to synchronize platform cadences while temperature shifts and radioactive particle trails add new challenges.

> The project is in its initial foundation phase. Puzzle gameplay and controls are planned for later development phases.

## Project foundation

- Responsive HTML canvas with a fixed 16:9 gameplay coordinate space.
- Centralized rendering dimensions, colors, physics constants, and initial game state.
- A single delta-time-driven `requestAnimationFrame` loop.
- Existing feature modules organized in `assets/js/` for incremental development.

## Technology

- HTML5 Canvas 2D
- CSS
- Native JavaScript ES modules

No build step or runtime dependencies are required. Serve the project over HTTP to load its JavaScript modules; for example:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

Gameplay controls are planned and are not implemented in the current foundation.

## Project structure

```text
index.html
style.css
assets/
  audio/
  images/
  sprites/
  js/
    config.js
    main.js
    audio.js
    collision.js
    decay.js
    input.js
    levels.js
    metronome.js
    particles.js
    physics.js
    platforms.js
    temperature.js
    ui.js
```

## Development

Open the project through a local HTTP server and check the browser console while making changes. The gameplay coordinate space is 1280 × 720 and scales proportionally with the responsive canvas.