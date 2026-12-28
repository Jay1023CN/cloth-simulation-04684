"""Regenerate only the data supplied to the operator and the local runtime mirror."""
from pathlib import Path
import csv
import json
import math

root = Path(__file__).resolve().parents[1]
folder = root / '02'
text = (folder / 'events.json').read_text(encoding='utf8')
s = json.loads(text)
w, h, pitch = s['columns'], s['rows'], s['pitch']
points, edges, faces = [], [], []
directions = [(1, 0, 'axial'), (0, 1, 'axial'), (1, 1, 'diagonal'),
              (-1, 1, 'diagonal'), (2, 0, 'skip'), (0, 2, 'skip')]

for row in range(h):
    for col in range(w):
        i = row * w + col
        points.append([i, col, row, f'{(col-(w-1)/2)*pitch:.3f}', f'{0-row*pitch:.3f}', 0, s['mass']])
        for dx, dy, family in directions:
            if 0 <= col + dx < w and row + dy < h:
                edges.append([len(edges), i, i + dx + w*dy, family,
                              math.hypot(dx, dy)*pitch, s['compliance'][family]])
        if col+1 < w and row+1 < h:
            a, b, c, d = i, i+1, i+w, i+w+1
            faces.extend([(a, c, b), (b, c, d)] if (col+row)%2 else [(a, c, d), (a, d, b)])


def table(name, columns, rows):
    with (folder / (name+'.csv')).open('w', newline='', encoding='utf8') as f:
        out = csv.writer(f, lineterminator='\n')
        out.writerow(columns.split())
        out.writerows(rows)


table('nodes', 'id col row x_m y_m z_m mass_kg', points)
table('constraints', 'id a b family rest_m compliance_m_per_N', edges)
table('triangles', 'a b c', faces)
table('pins', 'clip node x_m y_m z_m inverse_mass_closed inverse_mass_open',
      [[label, i, *points[i][3:6], 0, 1/s['mass']] for label, i in zip('LMR', s['pins'])])
(root / '03' / 'simulation-input.js').write_text(
    "'use strict';\nconst Swatch = "+text.strip()+";\nif (typeof module !== 'undefined') module.exports = Swatch;\n",
    encoding='utf8')
print(f'Input: {len(points)} nodes, {len(edges)} links, {len(faces)} faces. Browser spec refreshed.')
