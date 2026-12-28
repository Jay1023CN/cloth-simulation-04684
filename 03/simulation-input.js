'use strict';
const Swatch = {
  "item": "04684",
  "units": "m, kg, s, N",
  "columns": 13,
  "rows": 9,
  "pitch": 0.1,
  "mass": 0.002,
  "pins": [0, 6, 12],
  "probe": 58,
  "hz": 120,
  "steps": 240,
  "gravityY": -9.81,
  "retention": 0.992,
  "sweeps": 16,
  "compliance": {"axial": 0.00001, "diagonal": 0.00004, "skip": 0.001},
  "windZ": {"min": -6, "max": 6, "increment": 1, "default": 4},
  "releaseAfter": 120,
  "trials": [
    {"id": "still", "at0": {"windZ": 0, "mask": "111"}},
    {"id": "front", "at0": {"windZ": 4, "mask": "111"}},
    {"id": "reverse", "at0": {"windZ": -4, "mask": "111"}},
    {"id": "open", "at0": {"windZ": 4, "mask": "111"}, "after120": {"mask": "110"}},
    {"id": "mirror", "at0": {"windZ": -4, "mask": "111"}, "after120": {"mask": "110"}}
  ]
};
if (typeof module !== 'undefined') module.exports = Swatch;
