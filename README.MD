# Isotope Metronome

**Isotope Metronome** is a 2D HTML5 physics puzzle game set inside a futuristic cyclotron containment facility. Adjustable half-life metronome rigs will let players synchronize platform cadences while temperature shifts and radioactive particle trails add new challenges.

> The five-level campaign is playable. Level 1 teaches cadence synchronization; Level 2 contains four progressive Decay Reactor chambers; Level 3 introduces paired metronome rigs and ordered quantum platforms; Level 4 adds thermal phase planning; Level 5 combines the campaign mechanics in a multi-stage finale.

## Current foundation

- Responsive HTML canvas with a fixed 16:9 gameplay coordinate space.
- Colourful cyclotron chamber with royal-blue machinery, cyan energy rings, violet lighting, and warm orange/gold rig hardware.
- Rounded, higher-contrast status panels and responsive HUD styling.
- Industrial laboratory machinery, containment barriers, floor panels, ambient lighting, and subtle particle sparks.
- A draggable half-life metronome rig with a glowing slider weight and live period/cadence readouts.
- A single delta-time-driven `requestAnimationFrame` loop and a dedicated environment renderer.
- State-driven main menu, level selection and briefings, controls guide, pause menu, credits, and results screens.
- A dismissible first-run field guide, a safe traversable route, an exit, and a complete Level 1 victory flow.
- A five-level campaign with persistent unlocks, replayable completed sectors, multi-rig quantum puzzles, temperature-driven thermal stages, and a multi-stage singularity finale.
- Browser-persistent audio settings and tutorial dismissal; clearing Level 1 records its best time and unlocks Level 2.
- Procedural ambient audio and UI effects, with independent volume controls and optional fullscreen.
- Existing feature modules remain in `assets/js/` for incremental development.

## Metronome physics

The pendulum uses a damped, small-angle simple-pendulum model. The slider's distance from the pivot to the weight's center of mass is the effective pendulum length `L`; the arm is treated as light relative to the weight. Its displayed natural period is `T = 2π√(L/g)`, using `g = 9.81 m/s²` and converting canvas pixels to meters with the configured pixel scale. Thus, moving the weight farther from the pivot increases the period and lowers the cadence (`60/T` cycles per minute). Angular motion uses fixed 1/120-second integration steps for stable, frame-rate-independent updates. Drag the glowing weight along the arm to adjust its position within the marked travel range.

## Platform synchronization

Each sector defines one or more target cadences and an allowed tolerance. Platforms are mechanically geared to a shared 22-cycle/minute reference, so each output cadence is the metronome cadence multiplied by that platform's target-to-reference ratio. A platform enters **ALIGNING** inside its tolerance and becomes **SYNCED** after remaining there for 0.75 seconds; leaving the tolerance resets it. The route indicator activates only when every platform is synchronized.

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

Click the rig to select or deselect it, then drag the glowing weight with a mouse or touch pointer. Use **A / Left Arrow** to move it toward the pivot and increase cadence; **D / Right Arrow** moves it away and lowers cadence. Once every platform is synchronized and the route opens, hold **W / Up Arrow** to walk to the exit; **S / Down Arrow** walks back. Press **Space** or **Escape** to pause/resume, and **R** to restart the sector. A dismissible three-step field guide appears on the first Level 1 attempt. Open **How to Play** from the main menu or pause screen to review the controls.

Audio levels and fullscreen are available in **Settings**. Level progress and audio preferences are stored locally in the browser. During development, append `?dev=1` to the URL to expose temporary access to locked sectors.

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
    gameState.js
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
    route.js
    progress.js
    temperature.js
    ui.js
```

## Development

Open the project through a local HTTP server and check the browser console while making changes. The world is rendered at 1280 × 720 and scales proportionally with the responsive canvas element.