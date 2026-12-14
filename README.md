# Bullet Baller

A mobile-friendly basketball arcade game and installable Progressive Web App (PWA).

## Files
- `index.html` — game page
- `style.css` — responsive design
- `app.js` — game logic and controls
- `manifest.webmanifest` — install settings
- `sw.js` — offline cache
- `icons/` — app icons

## Run locally
Open the folder in VS Code and use the Live Server extension. Open `index.html` with Live Server.

## Publish with GitHub Pages
1. Create a new GitHub repository named `bullet-baller`.
2. Extract this ZIP file on your computer.
3. Upload the **contents** of the `Bullet_Baller` folder (not the ZIP itself) to the repository's root. `index.html` must be at the root.
4. On GitHub, open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch **main**, folder **/(root)**, then Save.
7. Wait for the Pages deployment. Your website URL will look like `https://YOUR-USERNAME.github.io/bullet-baller/`.

## Install on Android
1. Open the published GitHub Pages URL in Chrome.
2. Wait for the page to finish loading.
3. Tap the browser's three-dot menu.
4. Choose **Install app** or **Add to Home screen**.
5. Confirm. The Bullet Baller icon will appear on your phone.

The game can be played in a browser on its own. Installation and offline caching require the site to be served over HTTPS (GitHub Pages provides HTTPS).
