"""Independent replay from the operator's CSV files. No browser or solver imports."""
import argparse
import csv
import json
import math
from pathlib import Path

here = Path(__file__).resolve().parent
inputs = here.parent / '02'
s = json.loads((inputs / 'events.json').read_text())
dt = 1 / s['hz']


def table(file):
    with file.open(encoding='utf-8-sig', newline='') as stream:
        return list(csv.DictReader(stream))


nodes = table(inputs / 'nodes.csv')
pins = table(inputs / 'pins.csv')
constraints = table(inputs / 'constraints.csv')
faces = table(inputs / 'triangles.csv')
assert [int(p['node']) for p in pins] == [0,6,12]
assert len(nodes) == 117 and len(faces) == 192
assert all(int(n['id']) == i == int(n['row'])*13+int(n['col']) for i,n in enumerate(nodes))
rest = [[float(n[k+'_m']) for k in 'xyz'] for n in nodes]
links = [(int(r['a']),int(r['b']),float(r['rest_m']),float(r['compliance_m_per_N'])/dt**2) for r in constraints]
assert len(links)==len({tuple(sorted((a,b))) for a,b,*_ in links})==594
for i,j,d,_ in links:
    assert abs(math.dist(rest[i],rest[j])-d) < 1e-12
thread = [(a,b,d) for a,b,d,_ in links if abs(d-.1)<1e-12]
assert len(thread)==212


def history(name, settings):
    p = [node.copy() for node in rest]
    previous = [node.copy() for node in rest]
    weight = [1/float(row['mass_kg']) for row in nodes]
    accel = [0, s['gravityY'], settings['at0']['windZ']]
    for pin in pins:
        weight[int(pin['node'])] = float(pin['inverse_mass_closed'])
    for k in range(s['steps']+1):
        if k:
            if k==121 and settings.get('after120'):
                weight[12]=float(pins[-1]['inverse_mass_open'])
            for i,point in enumerate(p):
                if weight[i]:
                    for d in range(3):
                        x=point[d]
                        point[d] += s['retention']*(x-previous[i][d])
                        point[d] += accel[d]*dt*dt
                        previous[i][d] = x
            dual = [0.0]*len(links)
            for _ in range(s['sweeps']):
                for e,(a,b,length,alpha) in enumerate(links):
                    l,r=p[a],p[b]
                    dx,dy,dz = l[0]-r[0],l[1]-r[1],l[2]-r[2]
                    distance=math.sqrt(dx*dx+dy*dy+dz*dz)
                    correction=(length-distance-alpha*dual[e])/(weight[a]+weight[b]+alpha)
                    dual[e]+=correction
                    u=weight[a]*correction/distance
                    v=weight[b]*correction/distance
                    l[0]+=dx*u
                    l[1]+=dy*u
                    l[2]+=dz*u
                    r[0]-=dx*v
                    r[1]-=dy*v
                    r[2]-=dz*v
        maximum=0.0
        first,last=0,1
        for a,b,length in thread:
            value=(math.dist(p[a],p[b])/length-1)*100
            if abs(value)>max(1e-10,abs(maximum)):
                maximum,first,last=value,a,b
        mask=''.join('0' if weight[i] else '1' for i in [0,6,12])
        for j in [0,6,12]:
            if not weight[j]:
                assert math.dist(p[j],rest[j])<1e-5
        yield (name,k,k*dt,mask,accel[2],1000*p[58][2],1000*p[12][1],first,last,maximum), p


fields = 'trial step t_s mask wind_z_m_s2 center_z_mm right_y_mm edge_a edge_b strain_pct'.split()


def compare(expected,rows):
    assert len(rows)==len(expected), (len(rows),len(expected))
    worst=0
    for result,row in zip(expected,rows):
        assert list(row)==fields
        for key,want in zip(fields,result):
            if isinstance(want,float):
                error=abs(float(row[key])-want)
                assert error<=.000002,(row['trial'],row['step'],key,want,row[key])
                worst=max(worst,error)
            else:
                assert str(want)==row[key],(key,want,row[key],row['step'])
    return worst


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--write-points',action='store_true')
    cli.add_argument('--download',type=Path)
    args=cli.parse_args()
    expected=[]
    geometry=['trial,step,node,x_m,y_m,z_m']
    for case in s['trials']:
        for record,points in history(case['id'],case):
            expected.append(record)
            if record[1] in [0,120,121,180,229,240]:
                for i,point in enumerate(points):
                    geometry.append(','.join([case['id'],str(record[1]),str(i)]+[f'{v:.10f}' for v in point]))
    trace='\n'.join(geometry)+'\n'
    out=here/'node-positions.csv'
    if args.write_points:
        out.write_text(trace,encoding='utf8')
    snapshots=table(out)
    assert len(snapshots)==len(geometry)-1
    for row,line in zip(snapshots,geometry[1:]):
        items=line.split(',')
        assert list(row.values())[:3]==items[:3]
        assert max(abs(float(a)-float(b)) for a,b in zip(list(row.values())[3:],items[3:]))<1e-8
    rows=table(here/'samples.csv')
    worst=compare(expected,rows)
    print(f'{len(expected)} rows matched in 5 trials, {len(snapshots)} node positions, max rounded-field residual {worst:.8f}')
    for key,bad in [('mask','111'),('center_z_mm','0'),('edge_a','-1')]:
        index=3*241+121
        test=rows[index].copy()
        test[key]=bad
        try:
            compare([expected[index]],[test])
        except AssertionError:
            continue
        raise AssertionError('missed negative control '+key)
    print('Rejected shifted release, frozen center and incorrect edge ID.')
    if args.download:
        comparison=[(name,*rec[1:]) for name,source in [('current','open'),('held','front')] for rec in expected if rec[0]==source]
        compare(comparison,table(args.download))
        print('482 browser CSV rows matched the independent replay.')
    print('PASS | independent SI replay from nodes, pins, links and events')


if __name__=='__main__':
    main()
