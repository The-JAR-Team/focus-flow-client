// Runs before `dev` and `build`. Copies the face tracking model out of its
// package, so the app does not have to run code from a CDN.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const source = fileURLToPath(new URL('node_modules/@mediapipe/face_mesh/', root));
const target = fileURLToPath(new URL('public/mediapipe/face_mesh/', root));

mkdirSync(target, { recursive: true });
readdirSync(source)
  .filter((file) => file.startsWith('face_mesh'))
  .forEach((file) => cpSync(`${source}/${file}`, `${target}/${file}`));
console.log('Prepared the face tracking files.');
