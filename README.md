# Draw Cute Animals – Educational Game for Kids 🐾🎨

A complete, self-contained HTML5 educational game for children ages 3–8.
Kids can pick a cute animal, hear its name and sound, trace it step-by-step,
color it in, and test what they've learned with a 20+ question quiz —
all while earning stars and achievement badges.

No build step, no backend, and no external libraries. Pure HTML5, CSS3 and
vanilla JavaScript, so it runs instantly in any modern browser and is easy
to package into a Cordova/Capacitor Android app or bring into Construct 3.

## ▶️ Running it

Just open `index.html` in a browser — everything is static.

For local development with correct relative paths, serve the folder instead
of using `file://` (either works, but a local server avoids some browser
security quirks with audio/canvas):

```bash
cd draw-cute-animals
python3 -m http.server 8080
# then visit http://localhost:8080
```

## 📦 Project structure

```
draw-cute-animals/
├── index.html          # All screens/markup, SEO + accessibility metadata
├── css/
│   └── style.css       # Full visual design system + animations
├── js/
│   ├── app.js           # Navigation, state, rewards, confetti, wiring
│   ├── animals.js        # Animal data + procedural line-art (12 animals)
│   ├── drawing.js         # Step-by-step tracing canvas (mouse + touch)
│   ├── coloring.js         # Paint-bucket coloring canvas (flood fill)
│   ├── quiz.js              # 23-question animal quiz + scoring
│   ├── sounds.js             # Speech-synthesis animal sounds + UI blips
│   └── storage.js             # localStorage progress persistence
├── assets/               # Reserved for future image/audio assets
└── README.md
```

## 🎮 Features

- **12 animals**: Cat, Dog, Lion, Elephant, Monkey, Rabbit, Panda, Tiger,
  Giraffe, Penguin, Bear, Cow.
- **Trace mode**: 5-step dashed guide per animal (head → ears → body →
  legs → tail) with brush colors, size slider, eraser, undo, clear and save.
- **Color mode**: tap-to-fill paint bucket (real flood-fill algorithm),
  freehand brush, eraser, undo, reset and save-as-PNG.
- **Quiz mode**: 23 multiple-choice questions, randomized 10-question
  sessions, instant feedback, running score.
- **Animal sounds**: spoken aloud via the Web Speech API, with a friendly
  toast fallback if speech synthesis isn't available.
- **Rewards**: stars, 5 unlockable achievement badges, and an overall
  progress percentage — all saved in `localStorage` so nothing is lost on
  refresh.
- **Fully responsive & touch-first**: large tap targets, works on phones,
  tablets and desktop.
- **Accessible**: semantic landmarks, ARIA labels, live regions for
  feedback/achievements, visible focus states, and a Reduce Motion setting
  that also respects the OS-level `prefers-reduced-motion` setting.
- **SEO-friendly**: descriptive `<title>`, meta description, Open Graph
  tags and Schema.org `Game` structured data.
- **Zero dependencies, zero ads, zero external requests.**

## 📱 Packaging for Android / Construct 3

The game has no backend, no build tooling, and stores everything in
`localStorage`, so the folder can be dropped directly into:

- **Cordova / Capacitor**: use this folder as the `www/` directory.
- **Construct 3**: use the animal data (`js/animals.js`) and screen flow
  described in `js/app.js` as a reference to recreate the mechanics with
  Construct's native canvas/touch events.

## 🛡️ Kid-safety

No ads, no external links, no gambling mechanics, no scary content, no
account/login required, and no data ever leaves the device.
