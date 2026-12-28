# Wildwing

Fly a golden bird through a tropical river gorge in this one-button WebGL 2 game.

[Play on GitHub Pages](https://marcuslin123.github.io/flappy-bird/)

Tap, click or press Space to flap. Pass between the green pipes to score. P pauses and resumes the game. Your best score is saved in the current browser.

## Development

Run `npm ci`, then `npm run build` to bundle flight.js into game.js. Serve the project with `python3 -m http.server` and open http://localhost:8000. Commit the bundle along with source changes for GitHub Pages.

Flight progresses through rainforest, waterfall gorge, alpine lake and coastal lagoon. The landscape cycles every 420 world units. Each new gate changes both elevation and clearance.

The bird, gates, riverbanks, trees, water and cascades use Three.js geometry and shaders. Distant landscapes and the textures for feathers and leaves are AI-generated. Sound effects use Web Audio. License files for Three.js and Barlow Condensed are included.

Wingbeats combine shoulder rotation, delayed wrist flex, feather twist and tail movement. The river and banks receive real-time directional shadows. Each retry reseeds the vegetation and rock placement. After a pipe collision the camera follows the rebound and splash before offering a retry.
