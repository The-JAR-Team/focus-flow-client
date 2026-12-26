# FocusFlow

FocusFlow turns passive video watching into active learning. It follows your attention through the webcam, and when you drift off it pauses the video and asks you about what was just explained.

**Live site:** https://the-jar-team.github.io/focus-flow-client/

This is the web app. It needs the [FocusFlow server](https://github.com/The-JAR-Team/focus-flow-server). There is also an [offline edition](https://github.com/The-JAR-Team/focus-flow-client-offline-backup) that works without one.

## Features

- **Attention tracking.** Pause and ask a question when you look away, or when the AI model scores your focus as low. You can also turn the camera off.
- **Quizzes and summaries.** Made from the video's subtitles, in English and Hebrew, next to the player or on their own page.
- **Playlists and groups.** Create your own, add any embeddable YouTube video, star favorites, and share a playlist by email.
- **Progress.** Resume where you stopped, and compare your focus with your earlier sessions or with other viewers.
- **Guest access.** Try it without an account. Nothing about guests is saved.
- **Light and dark mode.** Switch in the top bar, or let *My account* follow your device.

### Privacy

Webcam frames are processed on your device and are never uploaded or stored. For people with an account, the resulting focus scores and the place in the video are sent to the server.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run deploy` | Build and publish to GitHub Pages |
| `npm test` | Run the tests |
| `npm run lint` | Check the code style |

The webcam works only on `localhost` or over HTTPS. That is a browser rule.

### Use another server

The address is in `src/config/server.js`. To use another one, for example a server on your computer, put this in a file called `.env.local`:

```
VITE_API_URL=http://localhost:5000/api
```

Passwords are sent to this address. Use only a domain that the team controls, and change it before you let a domain expire.

### Docker

```bash
docker build -t focus-flow-client .
docker run -p 8080:80 focus-flow-client
```

Then open http://localhost:8080. Add `--build-arg VITE_API_URL=https://example.org/api` to the first command to use another server.

## How it is put together

```
public/models/      Engagement models (ONNX)
scripts/            Copies the MediaPipe face model out of node_modules
src/config/         Server address, permissions and models
src/lib/            Logic without React or browser APIs, covered by tests/
src/services/       Requests to the server, and what this browser remembers
src/hooks/          Camera, engagement, playback and data hooks
src/components/     Pages and interface
src/styles/         Colors for both themes (theme.css), shared controls (base.css) and page styles
```

The engagement models are described in [EngagementMonitor.README.md](src/components/EngagementMonitor.README.md).
