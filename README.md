# Rift Runner V3 - 3D Foundation

This is the first 3D rebuild of Rift Runner.

It uses Three.js 0.185.1 from jsDelivr. Three.js officially supports importing from a CDN for static-hosting setups, and GitHub Pages can serve these files.

## Current V3.0 features

- Real WebGL 3D scene
- Third-person camera
- 3D player built from primitives
- 3D road
- Three lanes
- Lane switching
- Jumping
- 3D obstacles
- Futuristic city blocks
- Lighting, fog and shadows
- Increasing speed and level
- Pause/restart
- Mobile touch buttons
- Local high score

## GitHub Pages

Replace the existing `index.html`, `style.css`, and `game.js` in the repository with these V3 files, then commit the changes.

No build step is required for this prototype because the browser imports Three.js from the CDN.

For a commercial release, we should later move to a proper build setup, add original/licensed 3D assets, audio, server-side score validation, and production optimization.
