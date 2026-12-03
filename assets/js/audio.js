const SETTINGS_KEY = "isotope-metronome-settings";
const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.2,
  soundVolume: 0.65,
});

function clampVolume(volume) {
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
}

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) {
      return { ...DEFAULT_SETTINGS };
    }

    const parsed = JSON.parse(saved);
    return {
      musicVolume: clampVolume(parsed.musicVolume),
      soundVolume: clampVolume(parsed.soundVolume),
    };
  } catch (error) {
    console.warn("Could not load saved audio settings; using defaults.", error);
    return { ...DEFAULT_SETTINGS };
  }
}

export class AudioManager {
  constructor() {
    this.settings = loadSettings();
    this.context = null;
    this.musicGain = null;
    this.musicOscillators = [];
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error("Could not save audio settings.", error);
    }
  }

  setMusicVolume(volume) {
    this.settings.musicVolume = clampVolume(volume);
    this.saveSettings();
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        this.settings.musicVolume * 0.12,
        this.context.currentTime,
        0.08,
      );
    }
  }

  setSoundVolume(volume) {
    this.settings.soundVolume = clampVolume(volume);
    this.saveSettings();
  }

  ensureContext() {
    if (!window.AudioContext) {
      return null;
    }
    if (!this.context) {
      this.context = new window.AudioContext();
    }
    if (this.context.state === "suspended") {
      this.context.resume().catch((error) => {
        console.warn("Could not resume the audio context.", error);
      });
    }
    return this.context;
  }

  startMusic() {
    const audioContext = this.ensureContext();
    if (!audioContext || this.musicGain) {
      return;
    }

    this.musicGain = audioContext.createGain();
    this.musicGain.gain.value = this.settings.musicVolume * 0.12;
    this.musicGain.connect(audioContext.destination);

    [55, 82.41, 110].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = index === 1 ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      voiceGain.gain.value = index === 0 ? 0.5 : 0.17;
      oscillator.connect(voiceGain);
      voiceGain.connect(this.musicGain);
      oscillator.start();
      this.musicOscillators.push(oscillator);
    });
  }

  playEffect(kind = "tap") {
    if (this.settings.soundVolume === 0) {
      return;
    }
    const audioContext = this.ensureContext();
    if (!audioContext) {
      return;
    }

    const notes =
      kind === "confirm"
        ? [660, 880]
        : kind === "near"
          ? [740]
          : kind === "miss"
            ? [310]
            : kind === "back"
              ? [440]
              : [520];
    const startTime = audioContext.currentTime;
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const noteStart = startTime + index * 0.07;
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, noteStart + 0.18);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.linearRampToValueAtTime(this.settings.soundVolume * 0.13, noteStart + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.2);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.21);
    });
  }

  resetSettings() {
    this.settings = { ...DEFAULT_SETTINGS };
    this.saveSettings();
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        this.settings.musicVolume * 0.12,
        this.context.currentTime,
        0.08,
      );
    }
    return { ...this.settings };
  }
}