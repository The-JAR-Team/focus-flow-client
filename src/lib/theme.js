// Which look the app has. index.html applies the same rule before first paint.
export const THEMES = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

/** Anything but an explicit light or dark follows the device. */
export const resolveTheme = (choice, prefersDark) => {
  if (choice === 'light' || choice === 'dark') return choice;
  return prefersDark ? 'dark' : 'light';
};
