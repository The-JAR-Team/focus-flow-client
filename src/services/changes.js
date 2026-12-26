// Lets pages load again after something on the server changed.
// Topics: "library" (playlists and videos), "groups", "subscribers" and "session".
const listeners = new Set();

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const announce = (topic) => listeners.forEach((listener) => listener(topic));

/** Keeps the result of `load` until its topic changes or somebody else signs in. */
export const cached = (topic, load) => {
  let current = null;
  subscribe((changed) => {
    if (changed === topic || changed === 'session') current = null;
  });
  return () => {
    if (!current) {
      const loading = load();
      current = loading;
      loading.catch(() => { if (current === loading) current = null; }); // allow a retry
    }
    return current;
  };
};
