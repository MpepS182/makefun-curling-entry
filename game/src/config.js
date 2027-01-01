// Shared layout and tuning for Button & Broom.
// The sheet runs left (hack) to right (house) so it fills a 16:9 screen.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 36, y: 132, w: 1208, h: 498 };
export const HOUSE = { x: 1052, y: SHEET.y + SHEET.h / 2, rings: [150, 104, 58, 20] };
export const HACK = { x: 128, y: HOUSE.y };
export const HOG_X = 330;              // stones stopping before this line are removed
export const STONE_R = 17;
export const STONES_PER_END = 6;       // per team
export const ENDS = 4;
export const FRICTION = 62;            // px/s^2 of ice drag
export const SWEEP_FRICTION = 34;      // drag while sweeping
export const CURL = 26;                // lateral px/s^2 at full spin, grows as stone slows
export const MAX_SPEED = 560;
export const MIN_SPEED = 170;
export const TEAMS = [
  { id: 'you', name: 'YOU', color: '#e33f4e', dark: '#8f1d29', light: '#ffb3ba' },
  { id: 'rival', name: 'RIVAL', color: '#2f7fe0', dark: '#174a86', light: '#b7dcff' },
];
