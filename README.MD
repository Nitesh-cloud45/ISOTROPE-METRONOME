# Isotope Metronome

**Isotope Metronome** is a 2D HTML5 physics puzzle game set inside a futuristic cyclotron containment facility. Adjustable half-life metronome rigs will let players synchronize platform cadences while temperature shifts and radioactive particle trails add new challenges.

> The project is in its visual-foundation phase. The current build establishes the laboratory scene and rendering architecture; puzzle gameplay is planned for later development phases.

## Current foundation

- Responsive HTML canvas with a fixed 16:9 gameplay coordinate space.
- Animated cyclotron chamber with concentric containment rings and traveling energy pulses.
- Industrial laboratory machinery, containment barriers, floor panels, ambient lighting, and subtle particle sparks.
- A single delta-time-driven `requestAnimationFrame` loop and a dedicated environment renderer.
- Existing feature modules remain in `assets/js/` for incremental development.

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
    environment.js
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

Open the project through a local HTTP server and check the browser console while making changes. The world is rendered at 1280 × 720 and scales proportionally with the responsive canvas element.