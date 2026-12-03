export const GAME_STATES = Object.freeze({
  MAIN_MENU: "MAIN_MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  TUTORIAL: "TUTORIAL",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  SETTINGS: "SETTINGS",
  CREDITS: "CREDITS",
});

const VALID_STATES = new Set(Object.values(GAME_STATES));

export class GameStateManager {
  constructor(initialState = GAME_STATES.MAIN_MENU) {
    if (!VALID_STATES.has(initialState)) {
      throw new Error(`Unknown initial game state: ${initialState}`);
    }

    this.state = initialState;
    this.previousState = initialState;
  }

  transition(nextState) {
    if (!VALID_STATES.has(nextState)) {
      throw new Error(`Unknown game state: ${nextState}`);
    }
    if (nextState === this.state) {
      return false;
    }

    this.previousState = this.state;
    this.state = nextState;
    return true;
  }

  returnToPrevious(fallbackState = GAME_STATES.MAIN_MENU) {
    const destination = this.previousState === this.state ? fallbackState : this.previousState;
    this.transition(destination);
    return this.state;
  }
}
