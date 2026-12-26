// What this browser remembers by itself: preferences and answered questions.
// All FocusFlow apps are on the same site, so the names need the app in them.
const PREFIX = 'focusflow-client:';
const listeners = new Set();

const read = (name) => {
  try {
    const value = JSON.parse(localStorage.getItem(PREFIX + name));
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
};

const write = (name, value) => {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch (error) {
    console.warn('Not remembered:', error.message); // storage is full or blocked
  }
  listeners.forEach((listener) => listener());
};

export const subscribeToSettings = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const DEFAULTS = { attention: 'gaze', sensitivity: 7, scoreInterval: 2 };

export const getSettings = () => ({ ...DEFAULTS, ...read('settings') });
export const saveSettings = (changes) => write('settings', { ...read('settings'), ...changes });

export const getAnsweredIds = (videoId) => read('answered')[videoId] || [];
export const saveAnsweredIds = (videoId, ids) => write('answered', { ...read('answered'), [videoId]: ids });
