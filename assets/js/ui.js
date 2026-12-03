import { GAME_STATES } from "./gameState.js";
import { LEVELS } from "./levels.js";

const TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    title: "Tune the metronome",
    description:
      "Click the rig to select it. Hold A / ← to shorten the pendulum and raise its cadence; D / → lengthens it. You can also drag the glowing weight.",
  }),
  Object.freeze({
    title: "Synchronize every platform",
    description:
      "Match each current cadence to its target. Amber is out of range, cyan is aligning, and lime confirms a stable match. One unsynced platform keeps the route closed.",
  }),
  Object.freeze({
    title: "Take the safe route",
    description:
      "When every platform is green, hold W / ↑ to walk the courier to the exit. S / ↓ walks back. Space or Escape pauses; R restarts the sector.",
  }),
]);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return "--:--";
  }
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function button(action, label, options = {}) {
  const classes = ["menu-button", options.className].filter(Boolean).join(" ");
  const disabled = options.disabled ? " disabled" : "";
  const data = options.levelId ? ` data-level="${options.levelId}"` : "";
  return `<button type="button" class="${classes}" data-action="${action}"${data}${disabled}>${label}</button>`;
}

function menuHeader(eyebrow, title, description) {
  return `<header class="screen-heading"><p class="screen-eyebrow">${eyebrow}</p><h1>${title}</h1><p>${description}</p></header>`;
}

export class GameUI {
  constructor(screenHost, gameInterface, onAction, options = {}) {
    this.screenHost = screenHost;
    this.gameInterface = gameInterface;
    this.tutorialCoachHost = gameInterface.querySelector("#tutorialCoach");
    if (!this.tutorialCoachHost) {
      throw new Error("Unable to initialize the game: tutorial coach container is missing.");
    }
    this.onAction = onAction;
    this.devMode = options.devMode === true;
    this.devTestingEnabled = false;
    this.boundClick = (event) => this.handleClick(event);
    this.boundInput = (event) => this.handleInput(event);
    this.screenHost.addEventListener("click", this.boundClick);
    this.gameInterface.addEventListener("click", this.boundClick);
    this.screenHost.addEventListener("input", this.boundInput);
  }

  render(state, model = {}) {
    this.state = state;
    this.model = model;
    const showGameBackdrop =
      state === GAME_STATES.PLAYING ||
      state === GAME_STATES.PAUSED ||
      (state === GAME_STATES.SETTINGS && model.showGameBackdrop === true);
    this.gameInterface.hidden = !showGameBackdrop;
    const showTutorialCoach =
      state === GAME_STATES.PLAYING &&
      Number.isInteger(model.tutorialStep) &&
      model.tutorialStep >= 0 &&
      model.tutorialStep < TUTORIAL_STEPS.length;
    this.screenHost.hidden = state === GAME_STATES.PLAYING;
    this.screenHost.dataset.state = state.toLowerCase().replaceAll("_", "-");
    this.tutorialCoachHost.hidden = !showTutorialCoach;
    this.tutorialCoachHost.innerHTML = showTutorialCoach
      ? this.tutorialCoach(model)
      : "";
    this.screenHost.classList.toggle(
      "is-modal",
      state === GAME_STATES.PAUSED ||
        (state === GAME_STATES.SETTINGS && model.showGameBackdrop === true),
    );
    this.screenHost.innerHTML = this.getScreenMarkup(state, model);
  }

  showToast(message) {
    let toast = this.screenHost.querySelector(".ui-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "ui-toast";
      toast.setAttribute("role", "status");
      this.screenHost.appendChild(toast);
    }

    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  getScreenMarkup(state, model) {
    switch (state) {
      case GAME_STATES.MAIN_MENU:
        return this.mainMenu(model);
      case GAME_STATES.LEVEL_SELECT:
        return this.levelSelect(model);
      case GAME_STATES.TUTORIAL:
        return model.tutorialMode === "help" ? this.howToPlay() : this.levelBriefing(model);
      case GAME_STATES.PAUSED:
        return this.pauseMenu();
      case GAME_STATES.SETTINGS:
        return this.settingsMenu(model);
      case GAME_STATES.CREDITS:
        return this.creditsMenu();
      case GAME_STATES.LEVEL_COMPLETE:
        return this.levelComplete(model);
      case GAME_STATES.GAME_OVER:
        return this.gameOver(model);
      case GAME_STATES.PLAYING:
        return "";
      default:
        return `<section class="screen-card"><h1>Something went wrong</h1><p>Unknown game screen.</p></section>`;
    }
  }

  mainMenu(model) {
    const levelOneComplete = model.progress.completedLevels.includes(1);
    return `<section class="menu-layout" aria-label="Main menu">
      <div class="hero-panel">
        <p class="screen-eyebrow">FACILITY 07 · HALF-LIFE SYNCHRONIZATION PROTOCOL</p>
        <h1 class="game-logo">ISOTOPE <span>METRONOME</span></h1>
        <p class="hero-copy">Tune the rhythm of the reactor. Align each platform. Bring the cyclotron back into phase.</p>
        <div class="hero-metrics">
          <div><span>ACTIVE SECTOR</span><strong>INITIATION CHAMBER</strong></div>
          <div><span>MISSION STATUS</span><strong class="${levelOneComplete ? "text-lime" : "text-cyan"}">${levelOneComplete ? "SECTOR CLEARED" : "READY FOR BRIEFING"}</strong></div>
        </div>
        <div class="menu-actions">
          ${button("play", "▶ &nbsp; BEGIN EXPERIMENT", { className: "game-button--warm" })}
          ${button("level-select", "LEVEL SELECT", { className: "game-button--quiet" })}
          ${button("how-to-play", "HOW TO PLAY", { className: "game-button--quiet" })}
          ${button("settings", "SETTINGS", { className: "game-button--quiet" })}
          ${button("credits", "CREDITS", { className: "game-button--quiet" })}
        </div>
      </div>
      <aside class="menu-side-card">
        <div class="side-card-emblem"><span></span></div>
        <p class="screen-eyebrow">CYCLOTRON ARRAY</p>
        <h2>Containment<br /><span>is stable.</span></h2>
        <p>${LEVELS.length} campaign sectors are charted. Your next synchronization test awaits.</p>
        <div class="side-card-status"><span class="status-light"></span> ENERGY SYSTEMS ONLINE</div>
      </aside>
    </section>`;
  }

  levelSelect(model) {
    const levelCards = LEVELS.map((level) => {
      const completed = model.progress.completedLevels.includes(level.id);
      const bestTime = model.progress.bestTimes[level.id];
      const unlocked = model.progress.unlockedLevel >= level.id || this.devTestingEnabled;
      return `<article class="level-card ${unlocked ? "is-unlocked" : "is-locked"}">
        <div class="level-number">0${level.id}</div>
        <div class="level-copy"><p class="screen-eyebrow">SECTOR 0${level.id} · ${level.difficulty}</p><h2>${level.name}</h2><p>${level.description}</p></div>
        <div class="level-meta"><span class="level-state ${completed ? "text-lime" : unlocked ? "text-cyan" : "text-muted"}">${completed ? "✓ COMPLETE" : unlocked ? "● UNLOCKED" : "🔒 LOCKED"}</span><span>BEST ${formatTime(bestTime)}</span></div>
        ${button("start-level", unlocked ? (completed ? "REPLAY" : "ENTER SECTOR") : "LOCKED", {
          levelId: level.id,
          disabled: !unlocked,
          className: "game-button--quiet",
        })}
      </article>`;
    }).join("");
    const developerToggle = this.devMode
      ? `<label class="developer-access"><input type="checkbox" data-developer-access ${this.devTestingEnabled ? "checked" : ""} /><span><b>DEVELOPER TEST ACCESS</b><small>Temporarily enable locked sectors in this browser session.</small></span></label>`
      : "";

    return `<section class="screen-page">
      ${menuHeader("CHOOSE YOUR SECTOR", "Level selection", "Complete each sector to unlock the next. Completed sectors remain available to replay.")}
      <div class="level-grid">${levelCards}</div>
      ${developerToggle}
      <div class="screen-actions">${button("main-menu", "← MAIN MENU", { className: "game-button--quiet" })}</div>
    </section>`;
  }

  levelBriefing(model) {
    const level =
      LEVELS.find((entry) => entry.id === model.currentLevelId) ?? LEVELS[0];
    const levelInstruction =
      level.id === 2
        ? "Watch the live cadence readout: cyan means you are close, lime confirms synchronization, and amber means adjust again. A missed window is recoverable; tune the weight and retry. The decay trail and energy stream appear only in their marked chambers, with a warning before danger."
        : level.id === 4
          ? "Read CORE TEMP before tuning: expansion raises each rig by 0.35 cycles per minute, contraction lowers it by 0.35, and STABLE returns it to baseline. The countdown gives you time to plan; confirmed platforms stay latched."
        : level.id === 5
          ? "This final sector combines previously taught mechanics. Switch rigs with Tab, follow each platform's displayed order, watch the temperature phase, and wait for visible hazard windows before crossing."
        : level.id >= 3
          ? "Select a rig with Tab or click it. Each platform names the rig that drives it; synchronize platforms in the displayed order. A latched platform stays secure while you tune the next rig."
        : "Adjust the pendulum to tune its cadence, then align the platforms to open the route.";
    return `<section class="screen-card briefing-card" role="dialog" aria-modal="true" aria-labelledby="briefing-title">
      <p class="screen-eyebrow">MISSION BRIEFING · SECTOR 0${level.id}</p>
      <h1 id="briefing-title">${level.name}</h1>
      <p>${level.description} ${levelInstruction}</p>
      <div class="briefing-hint"><span class="key-hint">A / ←</span> WEIGHT IN <span class="key-hint">D / →</span> WEIGHT OUT ${level.id >= 3 ? '<span class="key-hint">TAB</span> SWITCH RIG' : ""}<span class="key-hint">SPACE</span> PAUSE</div>
      <div class="screen-actions">
        ${button("begin-level", "START SECTOR 0" + level.id, { className: "game-button--warm" })}
        ${button("level-select", "BACK TO SECTORS", { className: "game-button--quiet" })}
      </div>
    </section>`;
  }

  howToPlay() {
    return `<section class="screen-page">
      ${menuHeader("FIELD MANUAL", "How to play", "A short guide to controlling the half-life metronome.")}
      <div class="controls-grid">
        <article class="info-card"><span class="key-hint">A / ←</span><h2>Move inward</h2><p>Shorten the effective pendulum length to increase its cadence.</p></article>
        <article class="info-card"><span class="key-hint">D / →</span><h2>Move outward</h2><p>Lengthen the pendulum to slow its oscillation.</p></article>
        <article class="info-card"><span class="key-hint">DRAG</span><h2>Slide the weight</h2><p>Click a rig to select it, then drag its glowing weight along the arm.</p></article>
        <article class="info-card"><span class="key-hint">SPACE</span><h2>Pause / resume</h2><p>Freeze the experiment while you consider the next adjustment.</p></article>
        <article class="info-card"><span class="key-hint">R</span><h2>Restart</h2><p>Reset the active sector and its metronome to their starting state.</p></article>
        <article class="info-card"><span class="key-hint">ESC</span><h2>Back / pause</h2><p>Open the pause menu during a sector, or return to the previous screen.</p></article>
        <article class="info-card"><span class="key-hint">W / ↑</span><h2>Walk the route</h2><p>After the exit opens, move the courier forward. Use S / ↓ to walk back.</p></article>
      </div>
      <div class="screen-actions">${button("back", "← BACK", { className: "game-button--quiet" })}${button("play", "START EXPERIMENT", { className: "game-button--warm" })}</div>
    </section>`;
  }

  tutorialCoach(model) {
    const step = TUTORIAL_STEPS[model.tutorialStep];
    if (!step) {
      return "";
    }

    const isLastStep = model.tutorialStep === TUTORIAL_STEPS.length - 1;
    return `<section class="tutorial-coach" aria-labelledby="tutorial-title">
      <div class="tutorial-progress">FIELD GUIDE · ${model.tutorialStep + 1} / ${TUTORIAL_STEPS.length}</div>
      <h2 id="tutorial-title">${step.title}</h2>
      <p>${step.description}</p>
      <div class="tutorial-actions">
        ${button("tutorial-dismiss", "SKIP TUTORIAL", { className: "game-button--quiet" })}
        ${button("tutorial-next", isLastStep ? "GOT IT" : "NEXT TIP →", { className: "game-button--warm" })}
      </div>
    </section>`;
  }

  pauseMenu() {
    return `<section class="screen-card pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <p class="screen-eyebrow">EXPERIMENT SUSPENDED</p><h1 id="pause-title">Paused</h1>
      <p>The metronome and chamber are holding their current phase.</p>
      <div class="vertical-actions">
        ${button("resume", "▶ &nbsp; RESUME", { className: "game-button--warm" })}
        ${button("restart-level", "RESTART SECTOR", { className: "game-button--quiet" })}
        ${button("how-to-play", "CONTROLS", { className: "game-button--quiet" })}
        ${button("settings", "SETTINGS", { className: "game-button--quiet" })}
        ${button("main-menu", "MAIN MENU", { className: "game-button--quiet" })}
      </div>
    </section>`;
  }

  settingsMenu(model) {
    const settings = model.settings;
    return `<section class="screen-card settings-card" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <p class="screen-eyebrow">SYSTEM CONFIGURATION</p><h1 id="settings-title">Settings</h1>
      <label class="setting-row"><span><b>Background music</b><small>Procedural ambient reactor tone</small></span><input type="range" min="0" max="1" step="0.01" value="${settings.musicVolume}" data-setting="musicVolume" aria-label="Background music volume" /></label>
      <label class="setting-row"><span><b>Sound effects</b><small>UI and mechanical confirmation tones</small></span><input type="range" min="0" max="1" step="0.01" value="${settings.soundVolume}" data-setting="soundVolume" aria-label="Sound effect volume" /></label>
      <div class="setting-actions">
        ${button("fullscreen", model.fullscreen ? "EXIT FULLSCREEN" : "ENTER FULLSCREEN", { className: "game-button--quiet" })}
        ${button("reset-settings", "RESET SETTINGS", { className: "game-button--quiet" })}
      </div>
      <p class="settings-note">Music and effects are independent. Puzzle play remains fully functional when both are muted.</p>
      <div class="screen-actions">${button("back", "← BACK", { className: "game-button--quiet" })}</div>
    </section>`;
  }

  creditsMenu() {
    return `<section class="screen-card credits-card" role="dialog" aria-modal="true" aria-labelledby="credits-title">
      <p class="screen-eyebrow">FACILITY PERSONNEL</p><h1 id="credits-title">Credits</h1>
      <p>An original science-fiction puzzle adventure.</p>
      <div class="credit-block"><b>GAME DESIGN & ENGINEERING</b><span>Isotope Metronome project team</span></div>
      <div class="credit-block"><b>VISUAL SYSTEMS</b><span>Original procedural Canvas 2D artwork</span></div>
      <div class="credit-block"><b>AUDIO</b><span>Procedural interface tones · soundtrack refinement planned</span></div>
      <div class="screen-actions">${button("main-menu", "← MAIN MENU", { className: "game-button--quiet" })}</div>
    </section>`;
  }

  levelComplete(model) {
    if (model.levelId === 5) {
      const campaignCompleted = LEVELS.every((level) =>
        model.progress.completedLevels.includes(level.id),
      );
      const campaignLevels = LEVELS.map((level) => {
        const completed = model.progress.completedLevels.includes(level.id);
        const levelTime = formatTime(model.progress.bestTimes[level.id]);
        return `<div class="campaign-level-row ${completed ? "is-complete" : ""}">
          <span><b>0${level.id}</b> ${level.name}</span>
          <span>${completed ? `COMPLETE · ${levelTime}` : "NOT CLEARED"}</span>
        </div>`;
      }).join("");
      const replayButtons = LEVELS
        .filter((level) => level.id <= model.progress.unlockedLevel)
        .map((level) =>
          button("start-level", `REPLAY 0${level.id}`, {
            levelId: level.id,
            className: level.id === 5 ? "game-button--warm" : "game-button--quiet",
          }),
        )
        .join("");
      return `<section class="screen-card result-card campaign-result" role="dialog" aria-modal="true" aria-labelledby="complete-title">
        <p class="screen-eyebrow text-lime">${campaignCompleted ? "ISOTOPE METRONOME" : "FINAL SECTOR CLEAR"}</p><h1 id="complete-title">${campaignCompleted ? "CAMPAIGN COMPLETE" : "SECTOR 05 COMPLETE"}</h1>
        <p>${campaignCompleted ? "All five sectors are stabilized. The cyclotron is secure and the final singularity is contained." : "The final sector is clear. Complete every earlier sector to stabilize the full campaign."}</p>
        <div class="campaign-level-list" aria-label="Campaign completion status">${campaignLevels}</div>
        <div class="result-stats">
          <div><span>FINAL SECTOR TIME</span><b>${formatTime(model.completionTime)}</b></div>
          <div><span>OVERALL SCORE</span><b>${model.progress.campaignScore}</b></div>
          <div><span>BEST SECTOR STARS</span><b>${model.progress.totalStars}</b></div>
          <div><span>FINAL SECTOR SYNC</span><b>${Number(model.accuracy ?? 0).toFixed(1)}%</b></div>
        </div>
        <div class="screen-actions campaign-replay">
          ${replayButtons}
          ${button("main-menu", "MAIN MENU", { className: "game-button--quiet" })}
        </div>
      </section>`;
    }
    return `<section class="screen-card result-card" role="dialog" aria-modal="true" aria-labelledby="complete-title">
      <p class="screen-eyebrow text-lime">CONTAINMENT ROUTE STABLE</p><h1 id="complete-title">LEVEL COMPLETE!</h1>
      <p>Sector 0${model.levelId} is synchronized.</p>
      <div class="result-stats"><div><span>COMPLETION TIME</span><b>${formatTime(model.completionTime)}</b></div><div><span>SYNC ACCURACY</span><b>${Number(model.accuracy ?? 0).toFixed(1)}%</b></div></div>
      <div class="screen-actions">${button("restart-level", "RESTART", { className: "game-button--quiet" })}${button("continue", "CONTINUE →", { className: "game-button--warm" })}${button("main-menu", "MAIN MENU", { className: "game-button--quiet" })}</div>
    </section>`;
  }

  gameOver(model) {
    return `<section class="screen-card result-card" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
      <p class="screen-eyebrow text-magenta">REACTOR STABILIZATION REQUIRED</p><h1 id="game-over-title">Experiment reset</h1>
      <p>${model.message ?? "The sector is safe. Restart when you're ready to try again."}</p>
      <div class="screen-actions">${button("restart-level", "RETRY SECTOR", { className: "game-button--warm" })}${button("main-menu", "MAIN MENU", { className: "game-button--quiet" })}</div>
    </section>`;
  }

  handleClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || target.disabled) {
      return;
    }
    this.onAction(target.dataset.action, {
      levelId: Number(target.dataset.level),
      devTestingEnabled: this.devTestingEnabled,
    });
  }

  handleInput(event) {
    const target = event.target;
    if (target.matches("[data-setting]")) {
      this.onAction("setting-change", {
        key: target.dataset.setting,
        value: Number(target.value),
      });
    } else if (target.matches("[data-developer-access]")) {
      this.devTestingEnabled = target.checked;
      this.onAction("developer-access", { enabled: this.devTestingEnabled });
    }
  }
}