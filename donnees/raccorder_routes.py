import json,math,collections
from shapely.geometry import LineString,Point
from shapely import STRtree
import shapely
src=json.load(open('ne/ne_10m_roads.json'))['features']
Q=lambda p:(round(p[0],3),round(p[1],3))
L=[]
for f in src:
    g=f['geometry']
    if not g: continue
    p=f['properties']; fer=1 if 'Ferry' in (p['featurecla'] or '') else 0
    e=1 if (p['expressway'] or any(k in (p['type'] or '') for k in('Major','Beltway'))) else 0
    for c in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        s=LineString(c).simplify(.004) if len(c)>1 else None
        if s is None: continue
        o=[]
        for q in s.coords:
            q=Q(q)
            if not o or o[-1]!=q:o.append(q)
        if len(o)>1: L.append([o,round(p['min_zoom']),fer,e])
def insert(lines,ins):
    for i,pts in ins.items():
        ls=lines[i]; c=ls[0]; cum=[0]
        for a,b in zip(c,c[1:]): cum.append(cum[-1]+math.dist(a,b))
        g=LineString(c); al=[(cum[k],c[k]) for k in range(len(c))]
        have=set(c)
        al+=[(g.project(Point(p)),p) for p in set(pts) if p not in have]
        al.sort(key=lambda x:x[0]); ls[0]=[p for _,p in al]
G=[LineString(l[0]) for l in L]; T=STRtree(G)
a,b=T.query(G,predicate='intersects'); ins=collections.defaultdict(list)
m=a<b; a,b=a[m],b[m]
I=shapely.intersection([G[i] for i in a],[G[i] for i in b])
for i,j,x in zip(a,b,I):
    if x.is_empty: continue
    if L[i][2]!=L[j][2] : pass
    for q in shapely.get_coordinates(x): q=Q(q); ins[i].append(q); ins[j].append(q)
insert(L,ins); print('croisements',len(a))
# extrémités libres : raccord au tronçon le plus proche (< ~3.5 km)
deg=collections.Counter()
for l in L:
    c=l[0]; deg[c[0]]+=1; deg[c[-1]]+=1
    for q in c[1:-1]: deg[q]+=2
G=[LineString(l[0]) for l in L]; T=STRtree(G); ins=collections.defaultdict(list); new=[]
for i,l in enumerate(L):
    for q in (l[0][0],l[0][-1]):
        if deg[q]>1: continue
        r=.035/max(.3,math.cos(math.radians(q[1]))); P=Point(q); best=None
        for j in T.query(P.buffer(r)):
            if j==i: continue
            d=G[j].distance(P)
            if d<r and (best is None or d<best[0]): best=(d,j)
        if best:
            g=G[best[1]]; t=Q(g.interpolate(g.project(P)).coords[0]); ins[best[1]].append(t)
            if t!=q: new.append([[q,t],9,0,0])
insert(L,ins); L+=new; print('raccords',len(new))
json.dump({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'z':l[1],'f':l[2],'e':l[3]},'geometry':{'type':'LineString','coordinates':l[0]}} for l in L]},open('roads_noded.json','w'))
