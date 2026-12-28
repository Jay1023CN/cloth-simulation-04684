"""Optional rebuild of the original rail, collars and articulated jaw in Blender.
Run in a fresh background process. Model axes match the exhibit (+Y up), in mm.
The on-screen exhibit uses the already exported triangles and needs no Blender.
"""
from pathlib import Path
import json
import math
import bpy
import bmesh
from mathutils import Matrix, Vector

assemblies = {'rail': [], 'mount': [], 'jaw': [], 'liner': []}
brass, steel, pad, nickel = 0, 1, 2, 3


def part(name, metal, bm, bevel=0):
    if bevel:
        rims = [e for e in bm.edges if e.calc_face_angle(0) > 0.4]
        bmesh.ops.bevel(bm, geom=rims, offset=bevel, segments=2, affect='EDGES',
                        profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    assert not mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    assemblies[name].append((mesh, metal))


def block(name, material, loc, size, fillet, angle=0):
    bm = bmesh.new()
    transform = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(angle,4,'X') @ Matrix.Diagonal((*size,1))
    bmesh.ops.create_cube(bm, size=1, matrix=transform)
    part(name, material, bm, fillet)


def axle(name, material, loc, r, length, fillet=0, axis='X', segments=24):
    bm = bmesh.new()
    transform = Matrix.Translation(Vector(loc))
    if axis == 'X':
        transform @= Matrix.Rotation(math.pi/2, 4, 'Y')
    elif axis == 'Y':
        transform @= Matrix.Rotation(-math.pi/2, 4, 'X')
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=r, radius2=r,
                          depth=length, matrix=transform)
    for face in bm.faces:
        face.smooth = len(face.verts)==4
    part(name, material, bm, fillet)


axle('rail', steel, (0,110,0), 9, 1590)
for sign in (-1,1):
    axle('rail', brass, (sign*784,110,0), 12.5, 18, 1.8)
    axle('rail', pad, (sign*798,110,0), 11, 10, 2)
    axle('rail', nickel, (sign*767,110,0), 9.8, 4)
    x=sign*740
    axle('rail', steel, (x,110,0), 13.4, 21, 1.25)
    axle('rail', nickel, (x,127,0), 5.6, 17, .9, 'Y')
    axle('rail', brass, (x,135,0), 5.9, 4.4, .6, 'Y')
    axle('rail', steel, (x,555,0), 1.7, 840, 0, 'Y', 12)
axle('mount', brass, (0,110,0), 15.5, 32, 1.8)
for sign in (-1,1):
    axle('mount', steel, (sign*11,110,0), 15.8, 1.3)
block('mount', brass, (0,78,0), (19,53,8), 2)
for sign in (-1,1):
    block('mount', nickel, (0,86,sign*4.2), (9,16,1.4), .6)
block('mount', steel, (0,50,0), (38,17,17), 3)
axle('mount', brass, (0,49,0), 7, 62, 1.2)
for sign in (-1,1):
    axle('mount', nickel, (sign*31,49,0), 5.2, 3, 0.6)
    for i in range(4):
        axle('mount', steel, (sign*(20+2.5*i),49,0), 8.3, 2.15, .78)

# One pivot-local jaw. The browser turns its twin through pi about Y.
block('jaw', brass, (0,-19,10), (60,50,7), 2.8, 0.12)
block('jaw', brass, (0,13,16.1), (37,36,6), 2.5, 0.19)
block('jaw', brass, (0,-38.5,8.2), (64,9,10), 2.1)
axle('jaw', brass, (0,-39,11.5), 4.4, 63, 1.1)
for sign in (-1,1):
    block('jaw', brass, (sign*23,-22,13), (3.8,23,5), 1.6, .12)
    axle('jaw', nickel, (sign*22,-10,17.3), 2.35, 1.75, .5, 'Z', 14)
block('jaw', pad, (0,-42,5), (55,4,7), 1.2)

# The pad narrows to the ideal contact at Y=0. Neither plate extends below it.
bm = bmesh.new()
ring = [bm.verts.new(v) for v in [(-18,-43,1.1),(18,-43,1.1),(18,-43,8),(-18,-43,8)]]
tip = bm.verts.new((0,-49,0))
bm.faces.new(ring)
for i, vert in enumerate(ring):
    bm.faces.new([vert, ring[(i+1)%4], tip])
part('jaw', pad, bm)
# The dense hanging sample uses five adjacent attachment vertices per clip.
bm=bmesh.new()
section=[(-49,0),(-43,1.1),(-43,8),(-48,6.3)]
ends=[[bm.verts.new((x,y,z)) for y,z in section] for x in (-20,20)]
for end in ends:
    bm.faces.new(end)
for j in range(4):
    bm.faces.new([ends[0][j-1],ends[0][j],ends[1][j],ends[1][j-1]])
part('liner',pad,bm)
block('jaw', brass, (0,-9,15), (58,5,4), 1.4)
axle('jaw', nickel, (0,1,18), 6.5, 4, 1.0, 'Z')
axle('jaw', pad, (0,1,20.1), 2.5, 0.7, 0, 'Z', 12)
for y in (13,19,25):
    block('jaw', brass, (0,y,17.75+y*0.192), (31,2.4,3), 1)


def export(parts):
    packed, order, indices = [], [], {}
    for mesh, material in parts:
        mesh.calc_loop_triangles()
        for t in mesh.loop_triangles:
            for corner in t.loops:
                xyz = mesh.vertices[mesh.loops[corner].vertex_index].co
                normal = mesh.corner_normals[corner].vector
                row = tuple(round(x*100) for x in xyz) + tuple(round(a*1000) for a in normal) + (material,)
                if row not in indices:
                    indices[row] = len(indices)
                    packed.extend(row)
                order.append(indices[row])
    print(len(parts), 'solid parts,', len(order)//3, 'triangles')
    return [packed, order]


geometry = {name: export(parts) for name, parts in assemblies.items()}
out = Path(__file__).resolve().parents[1] / '03' / 'clip-mesh.js'
out.write_text("'use strict';\nconst Hardware = "+json.dumps(geometry,separators=(',',':'))+";\n", encoding='utf8')
