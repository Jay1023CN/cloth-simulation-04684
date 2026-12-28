# Cloth Simulation scoring rubric

04684 · Expert · [中文](rubric.md) · [Reproduction](reproduce.md) · [Brief](../01/commission.en.md)

Start with a clean copy. Try the exhibit before consulting the recorded results. A missing part, a failed launch or a recording in place of deformable geometry fails the item. Check every path in the [register](../sources.csv) and the [permissions](../RIGHTS.md). Unknown origin, missing rights, sensitive data or unlisted dependencies also fail the item. See the [comparison](comparison.md) for the scope of the originality review.

Record Yes or No per row. Award the stated points only for a Yes to all conditions within that row, independently of other rows. Maximum 100. Use exact states, counts, IDs and steps unless a tolerance is given. Test the specified teaching model. No physical fabric calibration is implied.

**Select Compare trials before scoring.** Reset, default run, grid and download below refer to this mode. The separate hands-on check is optional.

## Visual checks · 25 points

| ID · points | Brief and input | Action | Yes when | Example of No | Evidence |
|---|---|---|---|---|---|
| V1 · 5 | R1 · exhibit-layout.svg | Open Compare trials at 1280 × 800 and 390 × 844 | Three clips, thread directions, 0 and 0.8 m and wind direction are visible in the angled view at both sizes. No horizontal page overflow | A cropped right clip or hidden unit | [Desktop](evidence/desktop-release.png), [touch](evidence/touch-release.png) |
| V2 · 5 | R4 · weave.svg | Play in positive wind, turn to the back and inspect a jaw | Short front stitches and a zigzag back seam are distinct. The tab stays on the same material edge. Magnification follows the 3D state | A screen-fixed pattern or still image inset | [Back](evidence/touch-reverse-face.png), [detail](evidence/desktop-clip.png) |
| V3 · 5 | R5 · nodes.csv | View the released +4 run from the side at 240. Apply the projection below | The center dot is within 2 CSS px of projected point 58. The ruler pointer is within 2 CSS px horizontally | A centered label unrelated to actual depth | [Side](evidence/desktop-section.png), [projection](evidence/browser.txt) |
| V4 · 5 | R6 · constraints.csv | At 390 × 844 select Strain, jump to the run peak, then pick another edge | Legend spans compression and extension. A diamond identifies the peak and a dot the selection. ID, percent and controls remain legible and usable | Color alone identifies a maximum or a scale blocks Play | [Peak](evidence/touch-peak.png), [operation](evidence/browser.txt) |
| V5 · 5 | R8, R9 · clips.svg | Watch the slow release and side replay | Both jaws turn apart about their pivot, the corner moves continuously and the two sections remain distinguishable. No visible jaw penetration or jump. Edge-on cloth is still indicated in still air | A teleporting corner under a closed jaw, or a scaled static image | [Movie](evidence/operation-demo.mp4), [geometry](evidence/geometry.txt) |

## Functional checks · 30 points

| ID · points | Brief and input | Action | Yes when | Example of No | Evidence |
|---|---|---|---|---|---|
| F1 · 3 | R1 · exhibit-layout.svg | Copy only 03 and launch per guide | Interactive with no package installation, account, remote assets or script errors | A machine-specific library is missing | [Guide](../03/README.md), [browser](evidence/browser.txt) |
| F2 · 3 | R2 · events.json | At 240 select +4, 0, −4, then +2 on slider | Each stays at 240. Wind, center and full trace reflect each new run, including +2 | Only a label changes or time resets | [Browser](evidence/browser.txt), [loads](evidence/geometry.txt) |
| F3 · 3 | R3, R4 · nodes.csv | Pause, change presets and drag | Orientation changes. Step, physical time, node coordinates and the saved trial stay fixed | Orbit rotates the loading direction | [Browser](evidence/browser.txt) |
| F4 · 3 | R3 · events.json | Pause at 120, step once and wait | Stops at 121. Time increases by 1/120 s. Allow 0.00051 s on the three-decimal clock | Advances twice or keeps running | [Trace](samples.csv), [browser](evidence/browser.txt) |
| F5 · 3 | R3, R9 · events.json | Change playback rate and pick the plot midpoint | Rate changes. Midpoint selects step 120 within one step. Slider, geometry, plot and measurements agree on step | Rate alters physical step size or plot lags | [Movie](evidence/operation-demo.mp4), [controls](../03/app.js) |
| F6 · 3 | R6 · constraints.csv | Pick 6–19 on the strain view, then follow the peak | The selected material edge persists and its length agrees with the endpoint distance within 0.001 mm. Following restores the current peak | Selection always hits a hidden rear edge or reads a constant | [Positions](node-positions.csv), [browser](evidence/browser.txt) |
| F7 · 3 | R7 · events.json | Save +4 held, change to −4, replay release | Mismatch indicated. Replay restores +4 from rest and keeps the original held curve | Overwritten reference or continuing in negative wind | [Movie](evidence/operation-demo.mp4), [browser](evidence/browser.txt) |
| F8 · 3 | R8 · pins.csv | Compare 120, 121 and 240 | Held stays 111. Release switches from 111 to 110 after 120 and stays there. Pin order follows material IDs | Release at 120 or wrong side from behind | [Export](evidence/measurements.csv) |
| F9 · 3 | R10 · events.json | Switch languages, reset, then play | Language preserves the trial. Reset returns to zero with three closed pins, no reference and working playback | Stale curve or failure to restart | [English view](evidence/touch-reverse-wind.png), [browser](evidence/browser.txt) |
| F10 · 3 | R10 · events.json | Download the default CSV on desktop and touch | Both yield 241 rows per run covering 0–240, load, time, mask, center z, corner y, peak endpoints and signed strain | One snapshot or indistinguishable groups | [Download](evidence/measurements.csv), [check](evidence/independent.txt) |

## Quantitative checks · 45 points

| ID · points | Brief and input | Action | Yes when | Example of No | Evidence |
|---|---|---|---|---|---|
| Q1 · 5 | R1 · nodes.csv, constraints.csv | Rebuild unique unordered pairs | 13 × 9 = 117 points. 212 axial, 192 diagonal and 190 skip pairs, 594 distinct links total | One diagonal direction missing or extra triangle edges counted | [Independent code](independent.py), [record](evidence/solver.txt) |
| Q2 · 5 | R2 · still | Zero wind, all pins held, all points at all steps | Distance to initial plane ≤0.01 mm for each point | Decorative waves in still air | [Solver check](../03/checks/drape.cjs) |
| Q3 · 5 | R2 · front, reverse | Same rest state, held ±4 at 240 | Positive z58 for +4 and negative z58 for −4. Absolute sum <0.1 mm | Same sign or retained initial velocity | [Record](evidence/solver.txt) |
| Q4 · 5 | R8 · pins.csv | Track every still-fixed point throughout | 3D drift ≤0.01 mm from rest. Includes 0 and 6 after release | Slow sinking of a pin | [Independent check](evidence/independent.txt) |
| Q5 · 5 | R7, R8 · front, open | Compare held and released histories at equal wind | Corresponding points agree within 0.01 mm through 120 inclusive. Point 12 is free at 121 and drops strictly between 0 and 2 mm | Release jumps to a target shape | [Positions](node-positions.csv), [replay](evidence/solver.txt) |
| Q6 · 5 | R8 · open | At +4 and 240 compute the 3D distance from point 12 to its initial position | Travel ≥100 mm and positive drop. Compute drop and Euclidean travel separately | Screen-space distance or a frozen corner | [Positions](node-positions.csv), [replay](evidence/solver.txt) |
| Q7 · 5 | R6, R9 · constraints.csv | Recalculate all 212 axial strains at 121, 229 and 240 | Endpoints identify the largest absolute strain. Value within 0.001 percentage point. Accept tied edges | A diagonal wins or displayed value clips to 2% | [Samples](samples.csv), [check](independent.py) |
| Q8 · 5 | R5, R9 · nodes.csv | Compare points 58 and 12 to display and export | Center z, corner drop and matched-step center difference each agree within 0.01 mm | A bounding-box center or treating signed y as drop | [Browser](evidence/browser.txt), [CSV](evidence/measurements.csv) |
| Q9 · 5 | R4, R8 · triangles.csv | Read back material samples at steps including 0, 120, 121, 229 and 240 | Mesh passes through all 117 solver points within 0.01 mm. Camera changes preserve world coordinates. Relative shape changes after release | Moving only a graph or rotating a rigid plane | [Buffer check](browser-check.cjs), [geometry](evidence/geometry.txt) |

## Optional hands-on review outside the score

1. Record the node ID and pull the hem up about 0.3 m. Mark Yes if the same point rises more than 100 mm and drops after release, with checks following the folds. A moving plot over an unmoving sheet fails. See [rest](evidence/desktop-drape.png) and [lift](evidence/desktop-pinch.png).
2. Mark Yes if [two touches](evidence/touch-two-points.png) hold two points at once and the last point remains tracked after release.
3. Pause and export. Mark Yes if the 9,801 unique points match displayed vertices to 0.001 mm and returning to Compare trials preserves step, load and clip state. See [browser checks](evidence/browser.txt).

## Independent readings

For V3, dot the independently computed position of 58 with the actual view basis, multiply by the pixel scale and add the viewport origin. Convert vertical coordinates to screen convention. In Side, the horizontal coordinate also equals the ruler zero plus z in meters times pixels per meter. Measure the dot and pointer on screen.

At step 240 of this reference, held and released +4 center z are +166.961846 and +242.404510 mm, a +75.442664 mm difference. Corner drop is 340.885919 mm and spatial travel is 428.349039 mm. Warp 6–19 has the largest absolute strain on the first free step. Weft 19–20 reaches the run maximum of about 2.293315% at step 229. These are regression readings for the supplied order of operations. Judge another implementation using the physical checks and its own geometry.
