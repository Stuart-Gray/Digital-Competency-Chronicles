// The kinds of setting a "settings" puzzle can show (src/systems/settingsPuzzle.js), with their
// values. Kept apart (no browser code) so the content checker can read it too.

export const SETTING_KINDS = {
  volume: ['mute', 'low', 'mid', 'high'],
  brightness: ['low', 'mid', 'high'],
  zoom: ['normal', 'big'],
  wifi: ['on', 'off'],
  readAloud: ['on', 'off'],
  dictation: ['on', 'off'],
  captions: ['on', 'off'],
  charger: ['on', 'off'],
  lock: ['on', 'off'],
  focus: ['on', 'off'],
};
