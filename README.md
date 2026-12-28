# Wildwing

Fly a golden bird through a tropical river gorge in this one-button WebGL 2 game.

[Play on GitHub Pages](https://marcuslin123.github.io/flappy-bird/)

Tap, click or press Space to flap. Pass between the green pipes to score. P pauses and resumes the game. Your best score is saved in the current browser.

## Development

Run `npm ci`, then `npm run build` to bundle flight.js into game.js. Serve the project with `python3 -m http.server` and open http://localhost:8000. Commit the bundle along with source changes for GitHub Pages.

The bird, gates, rocks, water and cascades use Three.js geometry and shaders. The distant landscape and layered riverbank textures are AI-generated. Sound effects use Web Audio. License files for Three.js and Barlow Condensed are included.
