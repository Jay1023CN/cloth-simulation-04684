"""Inspect the actual 121 x 81 simulation at each step of three prescribed paths."""
from collections import Counter
from pathlib import Path
import array
import json
import math
import subprocess

import bpy
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
rig = json.loads((here.parent/'03'/'clip-mesh.js').read_text().split(' = ')[1].strip().rstrip(';'))


def collider(name, x, sign, amount):
    verts, indices = rig[name]
    c, s = math.cos(-.48*amount), math.sin(-.48*amount)
    points = []
    for i in range(0, len(verts), 7):
        u, v, w = [k*.00001 for k in verts[i:i+3]]
        points.append((x+sign*u, .049+c*v-s*w, sign*(s*v+c*w)))
    faces = list(zip(indices[::3], indices[1::3], indices[2::3]))
    return BVHTree.FromPolygons(points, faces, all_triangles=True)


# Closed pads lie at y >= 0 and touch only their own five fixed samples on y = 0.
def intended(points, tri, pin):
    return any(abs(i-pin) <= 2 for i in tri) and all(
        (points[i][1] == points[i][2] == 0 if abs(i-pin) <= 2 else points[i][1] < 0)
        for i in tri
    )


counts = Counter()
pairs = hits = 0
tools = {}
proc = subprocess.Popen(['node', str(here/'hand-path.cjs')], stdout=subprocess.PIPE)
try:
    header = json.loads(proc.stdout.readline())
    indices = header['indices']
    faces = list(zip(indices[::3], indices[1::3], indices[2::3]))
    members = list(map(set, faces))
    assert header['n'] == 9801 and len(faces) == 19200
    print('Blender', bpy.app.version_string, '| vertices', header['n'], 'triangles', len(faces), flush=True)
    for line in iter(proc.stdout.readline, b''):
        name, frame, opening, span = line.decode().split()
        assert counts[name] == int(frame)
        raw = proc.stdout.read(header['n']*12)
        assert len(raw) == header['n']*12
        xyz = array.array('f', raw)
        points = list(zip(xyz[::3], xyz[1::3], xyz[2::3]))
        surface = BVHTree.FromPolygons(points, faces, all_triangles=True)
        for a, b in surface.overlap(surface):
            if a < b and members[a].isdisjoint(members[b]):
                if not pairs:
                    print('First nonadjacent pair', name, frame, a, b, flush=True)
                pairs += 1
        for k, pin in enumerate(header['pins']):
            angle = float(opening) if k == 2 else 0
            for side in (-1, 1):
                for part in ('jaw', 'liner'):
                    key = (part, (k-1)*float(span)*.5, side, angle)
                    if key not in tools:
                        tools[key] = collider(*key)
                    for i, j in surface.overlap(tools[key]):
                        if not angle and intended(points, faces[i], pin):
                            continue
                        if not hits:
                            print('First unresolved contact', name, frame, k, part, i, j, flush=True)
                        hits += 1
        counts[name] += 1
    assert proc.wait() == 0
finally:
    if proc.poll() is None:
        proc.terminate()
        proc.wait()
assert counts == {'single': 1261, 'two': 961, 'opposed': 961}
print('Poses', sum(counts.values()), '|', dict(counts))
print('Nonadjacent triangle hits', pairs, '| unresolved jaw or liner hits', hits)
assert not (pairs or hits)
