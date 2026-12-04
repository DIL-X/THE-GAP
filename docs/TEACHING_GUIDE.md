# Teaching guide

How to use GAP in an undergraduate Mechanisms course. Every topic follows the same **predict → analyse → check → build → explain** cycle, so students build a systematic feel for motion rather than memorising separate procedures.

## The cycle in one class

| Step | Students do | Time |
|---|---|---|
| 1. Predict | Look at a still drawing or a printed model and sketch how it will move (path, direction, which link is faster) before any calculation | 5 min |
| 2. Analyse | Solve the problem by hand, analytically and graphically, using the step card | 20 min |
| 3. Check | Open the same mechanism in GAP; compare the hand polygon and values with GAP's step-by-step polygon and curves | 10 min |
| 4. Build | Export STL parts, print them, assemble with the assembly sheet, and move the mechanism | lab or homework |
| 5. Explain | Write two or three sentences on why the prediction, calculation and real motion agree or differ | 5 min |

## By chapter group

### Group 1: linkage kinematics (structure, mobility, motion, linkages, position, velocity, acceleration)

- **Mobility.** Before using GAP, students count links N and lower pairs J₁ on the drawing and compute F = 3(N − 1) − 2J₁. GAP's *Check it* panel then shows the count. Remind students that a hydraulic cylinder is two links (barrel and rod) joined by a sliding pair, and that three links at one pin form two joints.
- **Grashof and inversions.** Change the link lengths and watch the classification change (crank–rocker, double crank, double rocker, triple rocker). Ask students to predict the class first.
- **Velocity polygon.** Press *Back* until only the pole shows, then *Next step* one step at a time while students draw the same step on paper:
  1. choose the pole o and a scale
  2. draw V<sub>A</sub> = ω₂ · O₂A, perpendicular to O₂A
  3. draw a line through a perpendicular to AB
  4. draw a line through o perpendicular to O₄B (or along the slider path)
  5. mark b at the intersection and read V<sub>B</sub>, V<sub>BA</sub>, ω₃ and ω₄
- **Curves.** Students read their hand value of ω₄ at the same crank angle off the synchronised curve.
- **Build.** Teams print the linkage kit, assemble it, film it from above, and compare the coupler-point path with GAP's dashed curve.

### Group 2: cams

Open the **Cams** tab. A suggested 50-minute sequence:

1. **Graphical (by hand first).** Students draw the displacement diagram for the given timing (for example rise 120°, dwell 60°, return 120°, dwell 60°, lift 15 mm) and lay out the cam profile by the inversion method: rotate the follower around the cam in 30° steps and mark the roller centre at r_b + r_r + s(θ).
2. **Analytical.** In GAP, enter the same data and compare: the dashed pitch curve is the path of the roller centre they plotted; the SVA cursor gives s, v and a at each angle. Ask students to check one value by hand (for cycloidal motion, s at the mid-rise must be h/2).
3. **Compare laws.** Switch between simple harmonic, cycloidal and 3-4-5 polynomial. Students explain why simple harmonic motion is flagged (acceleration jumps at the ends of the rise) and how this would feel in a fast machine.
4. **Design trade-off.** Reduce the base circle until the pressure-angle check fails (above 30°), then raise the roller radius until the undercut check fails. Students write the rule they discovered.
5. **Physical.** Print the cam kit (or machine the cam on the CNC from the same profile), assemble it, and measure the lift every 30° with a ruler or dial gauge against the table on the assembly sheet. Differences of more than about 0.5 mm usually point to print shrinkage, pin play or a follower that is off the cam centre line.

A ready-to-print kit is in `examples/cam_follower_cycloidal_plate.stl`.

### Group 3: gears

- Choose a module from the ISO 54 series and the 20° pressure angle; set tooth counts.
- Students first calculate d, dₐ, d_f, d_b, centre distance and ratio by hand, then check them in the *Gear data* table.
- Discuss the checks: undercut (z below 2 / sin²α, about 17 teeth at 20°), contact ratio (aim for at least 1.2), tooth-tip thickness.
- Print one gear pair and CNC-machine another; compare backlash, noise and wear. Mark one tooth on each gear and confirm the ratio.

### Group 4: miscellaneous mechanisms

Planned (ratchet and pawl, Geneva wheel). Link each to a real machine: the shaper table's ratchet feed, a tool-changer's indexing.

## Assessment ideas

- **Motion-prediction items:** show a still mechanism; ask for the path of a point, the direction of a link, the DOF, or which link moves faster. Ask for a confidence rating (1–4).
- **Polygon rubric:** score each construction step separately (pole, known vector, directions, closure, scale, result), so you can see which step students miss.
- **Team project:** design, simulate in GAP, print, assemble and test a mechanism for a task; compare predicted and measured motion.

## Printing tips

- PLA for linkage kits; PETG or nylon for gears that will run.
- Calibrate the pin clearance once: print a test link with 0.2, 0.3 and 0.4 mm clearance and keep the value that turns freely without play.
- Assemble links in layers (ground, then side links, then coupler) so moving links do not collide.
