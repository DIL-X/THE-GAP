<p align="center"><img src="docs/images/gap_logo.png" alt="GAP: Graphical · Analytical · Physical, brought to you by DIL-X Lab, CCU" width="560"></p>

# GAP for Mechanisms

[![Live tool](https://img.shields.io/badge/live%20tool-dil--x.github.io%2FTHE--GAP-0b1f4b)](https://dil-x.github.io/THE-GAP/)
[![tests](https://github.com/DIL-X/THE-GAP/actions/workflows/tests.yml/badge.svg)](https://github.com/DIL-X/THE-GAP/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Version](https://img.shields.io/badge/version-0.2.0-orange)

**G**raphical – **A**nalytical – **P**hysical: an open, browser-based teaching tool that helps mechanical engineering students *see* how mechanisms move, *check* their hand analysis, and *print* the mechanism to test it.

**▶ Open the tool: https://dil-x.github.io/THE-GAP/** (no installation, works on laptops and phones)

![GAP linkage module: animated four-bar linkage, step-by-step velocity polygon and synchronised angular-velocity curve](docs/images/linkages.png)

## Why GAP?

In Mechanisms, students learn each topic by an analytical method or a graphical method, usually as separate procedures on paper. Many can calculate an answer without a feel for the motion behind it. In the Fall 2026 mid-term of the EMI Mechanisms course at National Chung Cheng University, only 1 of 11 marked answers to the degree-of-freedom questions was correct, and nine of the ten errors came from misreading links and joints in the drawing, not from the formula.

GAP links three views of the **same** mechanism so that students can move between them:

| View | What the student does in GAP |
|---|---|
| **Graphical** | Watches the colour-coded linkage move; builds the velocity polygon step by step, as on paper |
| **Analytical** | Reads exact velocity and acceleration curves whose cursor follows the animation, and checks a hand-calculated value |
| **Physical** | Exports printable STL parts with an assembly sheet, builds the mechanism, and compares its real motion with the prediction |

## Features (v0.2)

**Linkages**
- Four-bar linkage and slider–crank, with dimensions, coupler point and assembly branch as inputs
- Mobility by the Grübler criterion, Grashof class, transmission angle, rocker swing or slider stroke
- Animated mechanism with coupler-point path, crank path and velocity arrows
- Velocity polygon in five steps: pole, V<sub>A</sub>, construction lines, intersection, read-off of ω₃ and ω₄
- Curves of ω₃, ω₄, α₄, θ₄ and coupler-point speed, or slider position, velocity and acceleration
- STL parts (single or on one print plate) and an assembly sheet with pin sizes, assembly order and a motion check

**Gears**
- Involute spur gear pair from ISO 54 modules and the ISO 53 basic rack (20°; 14.5° and 25° also available)
- Pitch, tip, root and base diameters; centre distance; ratio; output speed; contact ratio
- Checks for undercut, tooth-tip thickness and print-bed size
- Meshing animation with pitch circles, base circles and the line of action
- STL gears and base plate, with an assembly sheet

**Cams** (new in v0.2)
- Disc cam with a translating roller follower: rise, dwell, return and dwell angles, lift, base circle, roller radius and speed as inputs
- Cycloidal, simple harmonic and 3-4-5 polynomial motion laws
- Cam profile generated from the displacement diagram (pitch curve offset by the roller radius), animated with the follower
- Displacement, velocity and acceleration (SVA) diagrams with a cursor that follows the cam
- Checks for maximum pressure angle (≤ 30°), undercut (pitch-curve curvature against roller radius) and acceleration jumps
- STL cam, roller, follower, base plate and guide rails, with an assembly sheet that lists the lift every 30° for a measured check

![GAP gear module: meshing involute spur gear pair with checks](docs/images/gears.png)

![GAP cam module: disc cam with roller follower, SVA diagrams and assembly sheet](docs/images/cams.png)

## Use in the course

GAP is built for the four chapter groups of an undergraduate Mechanisms course. See the [teaching guide](docs/TEACHING_GUIDE.md) for how each group uses it in class.

| Chapter group | GAP module | Physical model |
|---|---|---|
| Structure, mobility, motion, linkages, position, velocity, acceleration | Linkages | Printed linkage kits |
| Cams | Cams | Printed and CNC-machined cams |
| Gears | Gears | Printed and CNC-machined gear pairs |
| Miscellaneous mechanisms | Intermittent mechanisms (planned) | Printed ratchet and Geneva models |

GAP is part of the teaching-practice project *Seeing How Mechanisms Move*, prepared for the Ministry of Education (Taiwan) Teaching Practice Research Program, 2027.

## Try it without the browser

Ready-to-print examples are in [`examples/`](examples):
- `fourbar_crank_rocker_plate.stl`: crank–rocker four-bar (100 / 40 / 90 / 80 mm), all four links on one plate
- `gear_pair_m2_z18_z36_plate.stl`: module 2, 18/36 teeth, with base plate
- `cam_follower_cycloidal_plate.stl`: disc cam (cycloidal, lift 15 mm, rise 120° / dwell 60° / return 120° / dwell 60°, base circle 20 mm, roller 6 mm) with roller, follower, base plate and guide rails, 219 × 73 mm plate

## How it is checked

Every change runs automated tests ([`tests/core.test.js`](tests/core.test.js)) on GitHub Actions:
- closed-form four-bar and slider–crank velocities agree with a numerical derivative of position
- the velocity polygon closes (V<sub>A</sub> + V<sub>BA</sub> = V<sub>B</sub>) at every crank angle
- Grashof classes, standard gear dimensions and contact ratio match textbook formulas
- cam motion laws meet their boundary values (zero acceleration at the ends of a cycloidal rise) and the profile starts on the base circle
- every exported STL part is a closed solid, ready for a slicer

Run them locally with Node.js 18 or later:

```bash
node --test tests/core.test.js
```

## Project structure

```
index.html            page layout and styles
src/core.js           kinematics, involute gears, cam profiles, triangulation, STL export
src/ui.js             drawing, controls, downloads
tests/core.test.js    automated checks
examples/             ready-to-print STL files
docs/                 teaching guide and screenshots
```

## Roadmap

- v0.2 (done): cam–follower module (displacement diagram to cam profile)
- v0.3: offset and flat-faced followers, oscillating followers, instant centres, acceleration polygon, six-bar linkages, intermittent mechanisms (ratchet and pawl, Geneva wheel), gear profile shift
- v0.4: 3MF multi-colour export, English / 中文 interface, anonymous usage logging for the course study (after ethics approval)

Suggestions and student feedback are welcome through [Issues](https://github.com/DIL-X/THE-GAP/issues/new/choose).

## Cite

If you use GAP in teaching or research, please cite it (see [`CITATION.cff`](CITATION.cff) or the *Cite this repository* button):

> Pratap, A. (2026). *GAP for Mechanisms: a Graphical–Analytical–Physical teaching tool for mechanisms* (Version 0.2.0) [Computer software]. DIL-X, National Chung Cheng University. https://github.com/DIL-X/THE-GAP

## License

Code: [MIT](LICENSE). Developed by Ayush Pratap and DIL-X (Deep Intelligence Lab for X), Department of Mechanical Engineering, National Chung Cheng University, Taiwan.
