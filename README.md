# Teja Mini World — 2D Pixel & 3D Low-Poly Sandbox City

**Live Game:** [tejapriyan-mini-world.vercel.app](https://tejapriyan-mini-world.vercel.app/)

[![CI](https://github.com/TejaPriyan/teja-mini-world/actions/workflows/ci.yml/badge.svg)](https://github.com/TejaPriyan/teja-mini-world/actions/workflows/ci.yml)

Play in your browser or run locally (`npm install && npm run dev`), then choose 2D Pixel World or 3D Low-Poly World.

## The expanded city

The shared map is 600 × 500 metres (about 38 times the old map's area), with 105 buildings, 260 trees, 84 traffic vehicles, six parked vehicles and 80 residents. Explore Old Town, Downtown, the Motor District, Ironworks, Woodlands, Skyline Gardens, Clover Farmlands and Bluewater Coast.

3D characters are 1.72 m tall, normal cars are 4.6 m long, trees range from 6–12 m, and main roads are 16 m wide. Buildings retain their model proportions. Nearby city sections load as you travel; 2D scenery is drawn in cached sections.

## Walk-in venues

Walk to a marked building entrance and press E. You can move around the interior before using its counter. Press E at the glowing counter to browse the shop, or walk to a marked display and press E to buy its item directly. Walk back to EXIT and press E, or press Escape to return outside.

- Little Day Café and Harvest Market: buy food for the backpack; press 1 to eat.
- Blaster Supply: buy and equip blasters; owned blasters can be equipped again without paying twice. Enter the practice-range game from the counter.
- Teja Auto Gallery: buy a sports car for 150 coins. It appears outside; its last parked position is saved separately for each world.
- World Expo: walk among supplied mini-arcade machines and a display car; play Space Shooter, Circuit Race, Shooting Range or Marble Run at the four marked cabinets. No source pack named Exhibition was found, so this hall uses the supplied mini-arcade and car kits.
- Other venues have themed walkable lobbies: tractors and produce at the farm, boats at the harbor, crates at the factory, treasure at the guild, and track pieces at the marble pavilion. Ten challenges are available in both visual modes: space shooter, racing, dungeon, farming, café service, factory sorting, sailing, obstacle run, shooting range and marble run.
- Teja Central and West Harbor Station: free two-way train rides, with an eight-second departure countdown and a 40-second journey.

## Controls

- WASD / arrows: walk. Shift: run.
- E: enter/exit vehicles, enter buildings, use counters and speak to residents.
- Driving: W accelerates; S brakes/reverses; A/D steer; Shift boosts. E parks and exits.
- 3D camera: drag with the left or right mouse button (or drag on the world with a finger) to look around; scroll to zoom. Q/C also orbit. R centers behind your character. F toggles automatic following/free orbit. V switches near/wide distance. These controls work outdoors and inside shops; mini-games retain their own cameras.
- M: full city map. Scroll or use +/− to zoom; drag to pan. Select a numbered marker or destination to set the gold GPS route, visible on the map and on the ground.
- Space: equipped blaster or the current mini-game action.
- 1: eat food. 2: backpack. Escape: close a menu, exit an interior/game, or pause outside.

Challenges reward 50 coins; resident deliveries reward 30. Coins, food, owned weapons, the purchased car, character, settings and completed challenges save in this browser. Old map positions are migrated to the new starting area without clearing progress.

## Asset use and limits

The source collection contains 72 catalogued packs. The build stages 142 supplied textured models plus selected original sprites, tiles, UI-pack buttons, pixel UI frames, fonts and audio. Original assets and licenses remain in their source folders. No generated or downloaded replacement artwork was added.

This is a stylized single-player browser game. It does not reproduce GTA V's city, combat, missions, traffic AI, physics or production scale. Decorative buildings cannot all be entered. Not every alternate asset or file format is placed in the world. A full roller-coaster ride is not implemented. 3D karts stand in for the 2D bicycles because no matching bicycle model was identified.

## Verification

Run npm test for mini-game completion, damage, solid tree/vehicle collisions, traffic routes, reachability of every shop display, two-way train travel, purchases without duplicate charges, driving, supplied models, full camera orbit, frame-rate-independent following, stable camera-relative movement and wall avoidance. Run npm run build for the production bundle. Browser visual verification of this revision was blocked by the browser tool's URL policy; runtime appearance and performance still need an in-browser play-through.

Camera behavior: automatic follow gradually settles behind the direction you walk or drive. Mouse dragging takes priority; auto-follow waits 2.5 seconds after release. In Free Orbit mode the chosen view stays fixed relative to the world while its position follows the character. Walls bring the camera closer instead of hiding whole buildings. The existing walk, idle and sprint animations blend when movement changes.
