# GAP for Mechanisms (prototype v0.1)

**G**raphical – **A**nalytical – **P**hysical teaching tool for the Mechanisms course, DIL-X, National Chung Cheng University.

Students choose a mechanism or a gear pair, see it move, check their hand analysis against the exact solution, and export printable parts with an assembly sheet.

## What it does

**Linkages tab**
- Four-bar linkage and slider–crank, with link lengths, coupler point and assembly branch as inputs
- Mobility check by the Grübler criterion, Grashof class, transmission angle, rocker swing or slider stroke
- Animated mechanism with colour-coded links, coupler-point path and velocity arrows
- Velocity polygon built step by step (the graphical method), synchronised with the animation
- Curves of ω₃, ω₄, α₄, θ₄, coupler-point speed, or slider position, velocity and acceleration, with a cursor tied to the animation
- STL export of every part (single parts or one print plate) and a printable assembly sheet

**Gears tab**
- Involute spur gear pair from ISO 54 modules and ISO 53 basic rack (20°, or 14.5° / 25°), no profile shift
- Pitch, tip, root and base diameters, centre distance, ratio, output speed, contact ratio
- Checks for undercut, tooth-tip thickness and print-bed size
- Animated meshing with pitch circles, base circles and the line of action
- STL export of both gears and a base plate, plus an assembly sheet

## Run it

It is one self-contained file, `index.html`. Open it in any modern browser, or publish it with GitHub Pages:

1. Create a public repository on GitHub, for example `gap-mechanisms`.
2. Upload `index.html` and this `README.md` to the repository root (**Add file → Upload files**, then **Commit changes**).
3. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to *Deploy from a branch*, choose branch `main` and folder `/ (root)`, and click **Save**.
4. After a minute or two the site is live at `https://<your-github-username>.github.io/gap-mechanisms/`.

## Method notes

- Four-bar velocities use the closed-form loop-closure solution; accelerations come from a central difference over 1° steps of crank angle at constant ω₂.
- Gear tooth flanks are exact involutes; teeth are thinned by half the backlash on each side at the pitch circle.
- Parts are flat extrusions. Pin holes are the pin diameter plus a clearance that should be calibrated on the printer used.

## Status

Prototype for teaching and for the MOE Teaching Practice Research proposal. Planned next: six-bar linkages, cam–follower module, instant centres, acceleration polygon, 3MF multi-colour export, and usage logging for the research study.
