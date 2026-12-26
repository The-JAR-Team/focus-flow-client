// The FocusFlow server. Set VITE_API_URL to use another one, for example
// VITE_API_URL=http://localhost:5000/api in a file called .env.local.
//
// Only put an address here that the team controls: people's passwords go to it.
export const API_URL = import.meta.env.VITE_API_URL
  || 'https://focus-flow-server-465005663226.me-west1.run.app/api';

/** The shared account behind "Continue as guest". Not a secret: everyone gets to use it. */
export const GUEST = { email: 'g@g.g', password: '1' };
