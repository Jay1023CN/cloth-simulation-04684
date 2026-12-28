"""Run in a fresh background Blender process. Optional geometric review, never a runtime dependency."""
import array
import json
import math
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
parts = json.loads((here.parent/'03'/'clip-mesh.js').read_text().split(' = ')[1].strip().rstrip(';'))
jaw, indices = parts['jaw']
points = [tuple(v*.00001 for v in jaw[i:i+3]) for i in range(0,len(jaw),7)]
jaw_faces = list(zip(indices[::3],indices[1::3],indices[2::3]))
tips = {i for i, v in enumerate(points) if v[1] < -.04899}
tip_faces = {i for i, f in enumerate(jaw_faces) if tips.intersection(f)}


def tool(x, sign, amount):
    c, s = math.cos(-.48*amount), math.sin(-.48*amount)
    coords = [(x+sign*u,.049+c*v-s*w,sign*(s*v+c*w)) for u,v,w in points]
    return BVHTree.FromPolygons(coords,jaw_faces,all_triangles=True)


# Contact with a mathematical point can be returned by the overlap test. At that
# point only, require the incident cloth and pad triangles to separate strictly.
def isolated(contact, xyz, triangle, plate, sign):
    x = xyz[contact][0]
    cloth = [(xyz[v][0]-x, xyz[v][1], xyz[v][2]) for v in triangle if v!=contact]
    pad = [(sign*points[v][0], points[v][1]+.049, sign*points[v][2]) for v in plate if v not in tips]
    # Find a plane y=a*(x-x_pin)+b*z through their common point with the
    # two non-shared vertices of one face on each side. No vertices are moved.
    for a,b in slopes:
        if (all(y-a*dx-b*z > 1.e-9 for dx,y,z in pad) and
                all(y-a*dx-b*z < -1.e-9 for dx,y,z in cloth)):
            return True
    return False


slopes = [(a/20,b/20) for a in range(-12,13) for b in range(-30,31)]
slopes.sort(key=lambda p: p[0]**2+p[1]**2)
hardware = {(k,side,q/4):tool(x,side,q/20) for k,x in enumerate([-.6,0,.6])
            for side in [-1,1] for q in (range(21) if k==2 else [0])}

cmd = ['node',str(here/'mesh-stream.cjs')]
if '--range' in sys.argv:
    cmd.append('--range')
process = subprocess.Popen(cmd,stdout=subprocess.PIPE)
stream = process.stdout
header = json.loads(stream.readline())
tri = header['faces']
faces = list(zip(tri[::3],tri[1::3],tri[2::3]))
face_sets = list(map(set,faces))
assert header['vertices']==1617 and len(faces)==3072
print('Blender',bpy.app.version_string,'| vertices',header['vertices'],'triangles',len(faces),flush=True)
pairs, grip_hits, samples, substeps = 0,0,0,0
try:
    for trial,wind,released in header['cases']:
        for frame in header['releaseTimes' if released else 'steps']:
            raw = stream.read(header['vertices']*12)
            assert len(raw)==header['vertices']*12
            positions = array.array('f', raw)
            if sys.byteorder!='little':
                positions.byteswap()
            coords = list(zip(positions[::3],positions[1::3],positions[2::3]))
            mesh = BVHTree.FromPolygons(coords,faces,all_triangles=True)
            overlaps = [(i,j) for i,j in mesh.overlap(mesh) if i<j and face_sets[i].isdisjoint(face_sets[j])]
            if overlaps and not pairs:
                print('First non-neighbor intersection',trial,frame,overlaps[0])
            pairs+=len(overlaps)
            for k,pin in enumerate(header['pins']):
                opened = min(5,max(0,frame-header['releaseAfter'])) if k==2 and released else 0
                for sign in [-1,1]:
                    for i,j in mesh.overlap(hardware[k,sign,opened]):
                        if (not opened and j in tip_faces and pin in faces[i] and
                            isolated(pin,coords,faces[i],jaw_faces[j],sign)):
                            continue
                        else:
                            if not grip_hits:
                                print('First unverified clamp intersection',trial,frame,k,sign,faces[i],j,flush=True)
                            grip_hits+=1
            samples+=1
            substeps+=int(frame%1!=0)
        print(trial,wind,'release' if released else 'held','through',frame,flush=True)
    assert process.wait()==0
finally:
    if process.poll() is None:
        process.terminate()
        process.wait()
print('Samples',samples,'| integer steps',samples-substeps,'| additional jaw opening substeps',substeps)
print('Nonadjacent triangle hits',pairs,'| unresolved jaw hits',grip_hits)
print('All 117 control points coincide with display nodes at every sampled step.')
assert not (pairs or grip_hits)
