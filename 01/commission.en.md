# Cloth Simulation

Wind and three-point support · Physical and engineering simulation · Expert · 04684

This brief draws on the development and trial of a browser project about suspended fabric. The presenter and class are an educational setting adapted for this task. The second round extends the first. Work from the [supplied inputs](../02/README.md) and hand over one interactive browser exhibit with source and launch instructions.

## Round 1. Demonstration for a science class

Students see fabric move away from a wall and infer that the threads have stretched by that amount. Give a presenter two separate measurements in the same trial. Visitors should be able to try it on the exhibition screen, and a teacher should be able to repeat it on a phone.

| ID | Start | Action and observation |
|---|---|---|
| R1 | Quantitative trial ready | Show the cloth, three brass clips, scale, wind and readings. Reset to a planar sample at step 0. The opening screen may show a completed demonstration. |
| R2 | All clips closed | Select still air, forward or reverse. Allow any integer from −6 through +6 m/s². Recompute from rest after a change, retaining the playhead for inspection. |
| R3 | Forward wind, held | Play, pause, step once, seek and change speed. Display speed must preserve the fixed physics step. |
| R4 | Cloth out of plane | Front, oblique, back and drag orbit. Keep checks attached to the material. Show reverse stitching and let visitors inspect a clip or the weave closely. |
| R5 | Paused in motion | Look along x in side view. Show the middle material section, center, signed z projection, meter scale and millimeter reading. |
| R6 | Same instant | In strain view, pick a warp or weft edge and compare its current length with rest. Identify the greatest absolute strain and both endpoints. Jump to the largest peak of the whole run. Provide non-color cues. |

## Round 2. Release the right clip

During rehearsal, one student changed the wind while the other undid a clip. The presenter needs a controlled repeat with only the constraint changed.

| ID | Start | Action and observation |
|---|---|---|
| R7 | Positive wind, all held | Save a full held run. A change of wind must flag a mismatch. Replay restores the saved wind and restarts from rest. |
| R8 | Matched replay | After completing step 120 and before advancing 121, free the rightmost point. Preserve positions and motion, keep the other pins fixed, open the jaws and trace the corner. |
| R9 | Before and after release | Plot both center z traces on a common time axis. Seeking the plot updates geometry, section, corner drop, readings and center difference. Does the same edge carry the largest absolute strain on the first free step and at the peak of the entire run? |
| R10 | Any step | Export the complete current and saved histories as CSV with loading, clamp mask, center, corner and peak edge. Switch languages without changing the experiment. Reset clears the reference and permits another run. |

### Trial feedback

The first build could only play through specified wind loads. A tester wanted to pick up a corner, see the folds gather and track that spot as it fell. If you add a hands-on area, allow direct picking and lifting on the cloth and keep the checks visible. A denser mesh can run separately. Switching back to the quantitative trial must preserve its settings and step. The hands-on example is an extension outside the required R1–R10 score.

## Engineering constraints

Use plain JavaScript and WebGL2. Deform a triangulated material grid with the given compliance and loading. Recompute normals while preserving every solver sample in the display interpolation. Camera, language and refresh rate are independent of physics.

Use skip links as a bending proxy. Exclude tearing, self-collision response, aerodynamic flow, material certification and engineering safety claims. The hardware is visual and its contacts are ideal points.

Support 1280 × 800 and 390 × 844 with unobstructed controls, rulers and legends. Support touch, pointer and keyboard on the core path. Supply a browser application that needs only a local static server and a separate Node replay from rest. Document real runs, versions, sources and rights.
