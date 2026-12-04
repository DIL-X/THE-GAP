# Changelog

All notable changes are listed here. Versions follow semantic versioning; each teaching cohort records the version it used.

## [0.2.0] — 2026-12-04
### Added
- Cams: disc cam with translating (radial) roller follower; cycloidal, simple harmonic and 3-4-5 polynomial laws; rise–dwell–return–dwell timing.
- Cam profile from the pitch curve; animated cam and follower; SVA diagrams with cursor and stage boundaries.
- Checks: maximum pressure angle, undercut (pitch-curve radius against roller), acceleration jumps, peak velocity and acceleration at the chosen speed.
- STL cam, roller, follower, base plate and guide rails; print plate wrapped to fit a 250 × 220 mm bed; assembly sheet with a lift table every 30°.
- Example `examples/cam_follower_cycloidal_plate.stl`; cam test in `tests/core.test.js`.

## [0.1.0] — 2026-12-04
### Added
- Linkages: four-bar and slider–crank with mobility (Grübler), Grashof class, transmission angle, rocker swing and slider stroke.
- Animated mechanism with colour-coded links, coupler-point path and velocity arrows.
- Step-by-step velocity polygon synchronised with the animation.
- Synchronised curves of angular velocity, angular acceleration, position and speed.
- Gears: ISO 54 modules, ISO 53 basic rack, involute spur gear pair, contact ratio, undercut and tip-thickness checks, meshing animation.
- STL export of every part and a print plate; printable assembly sheets.
- Automated tests (kinematics against numerical derivatives, closed STL solids) run by GitHub Actions.
