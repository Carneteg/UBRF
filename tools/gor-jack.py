"""Blender -b --factory-startup --python-exit-code 1 -P tools/gor-jack.py

Egen redigerbar modell. Geometri i den gemensamma hästriggens modellrum
[ASSUMPTION], inga uppmätta Jack-mått. +Z fram, +Y upp som i glTF.
Ingen extern mesh, bild, tjänst eller förinspelad rörelse.
"""
import bpy
import bmesh
import json
import math
import struct
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, groups = [], [], []


def skin(rows, tag="coat", n=18, axis=0):
    """Tvärsnitt (fram, upp, halvbredd, radie [, sida])."""
    a = len(verts)
    for i, row in enumerate(rows):
        z, y, w, h = row[:4]
        x = row[4] if len(row) == 5 else 0
        lo, hi = rows[max(0, i-1)], rows[min(i+1, len(rows)-1)]
        angle = math.atan2(hi[1]-lo[1], hi[0]-lo[0]) if axis is None else axis
        for j in range(n):
            t = math.tau*j/n
            r = h*math.sin(t)
            verts.append((x+w*math.cos(t), y+r*math.cos(angle), z-r*math.sin(angle)))
            groups.append(tag)
            if i:
                v = a+n*i+j
                u = a+n*i+(j+1)%n
                faces.append((v-n, u-n, u, v))
    faces.extend([tuple(range(a+n-1,a-1,-1)), tuple(range(len(verts)-n,len(verts)))])


def oval(x,y,z,rx,ry,rz,tag="coat",n=14):
    skin([(z+rz*math.sin(t), y, rx*math.cos(t), ry*math.cos(t), x)
          for t in (math.pi*(i/10-.5) for i in range(1,10))],tag,n)


def object_from_rings():
    mesh = bpy.data.meshes.new("Jack")
    mesh.from_pydata(verts,[],faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    ob = bpy.data.objects.new("Jack",mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    return ob


# Rygglinje, kors, flank, bröst. Dra in bakom skuldran för gjorden.
skin([(-1.04,1.22,.04,.06),(-.98,1.23,.20,.21),(-.84,1.24,.302,.307),
      (-.67,1.24,.319,.342),(-.53,1.24,.294,.31),(-.37,1.225,.29,.287),
      (-.21,1.19,.33,.31),(.02,1.162,.352,.337),(.2,1.16,.333,.35),
      (.34,1.186,.299,.37),(.47,1.21,.313,.39),(.58,1.21,.298,.36),
      (.69,1.2,.26,.312),(.78,1.2,.177,.217),(.82,1.24,.085,.11)],n=36)
skin([(.39,1.28,.26,.31),(.60,1.44,.253,.313),(.727,1.588,.205,.28),
      (.846,1.743,.161,.221),(.97,1.855,.128,.16),(1.074,1.92,.109,.106)],
     n=30, axis=None)
# Huvud, ganascher, avsmalnande nosrygg och mule
skin([(1.005,1.94,.075,.08),(1.08,1.907,.14,.164),(1.144,1.85,.149,.181),
      (1.21,1.766,.132,.146),(1.275,1.68,.112,.113),(1.354,1.57,.097,.092),
      (1.395,1.516,.109,.107),(1.43,1.475,.091,.087),(1.45,1.446,.058,.050)],
     n=26, axis=-.958)
for side in [-1,1]:
    oval(.067*side,1.772,1.137,.085,.132,.133)
    # Lår och bog går in i bålen före sammanfogning
    for front in [True,False]:
        x = side*(.163 if front else .186)
        if front:
            rows=[(.47,1.456,.121,.156),(.56,1.293,.15,.203),(.59,1.12,.148,.166),
                  (.52,.949,.112,.131),(.56,.825,.088,.093),(.60,.664,.058,.056),
                  (.626,.582,.068,.071),(.625,.526,.058,.063),(.61,.456,.044,.049),
                  (.605,.285,.041,.046),(.60,.218,.057,.063),(.614,.16,.048,.045),
                  (.65,.082,.054,.06)]
        else:
            rows=[(-.735,1.444,.091,.173),(-.748,1.30,.135,.233),(-.721,1.105,.153,.245),
                  (-.652,.957,.131,.205),(-.676,.866,.119,.162),(-.76,.725,.091,.121),
                  (-.833,.60,.064,.08),(-.85,.545,.063,.078),(-.845,.482,.055,.063),
                  (-.829,.374,.043,.048),(-.818,.235,.044,.048),(-.817,.203,.059,.067),
                  (-.798,.145,.05,.047),(-.762,.078,.052,.057)]
        skin([(*r,x) for r in rows],axis=-math.pi/2)

ob = object_from_rings()
ob.data.remesh_voxel_size = .016
bpy.ops.object.voxel_remesh()
for kind in ("SMOOTH","TRIANGULATE","DECIMATE"):
    m = ob.modifiers.new(kind,kind)
    if kind=="SMOOTH":
        m.factor,m.iterations=.64,5
    if kind=="DECIMATE":
        m.ratio=min(1.,11800/len(ob.data.polygons))
    bpy.ops.object.modifier_apply(modifier=m.name)
body=ob.data
verts,faces,groups=[],[],[]

for side in [-1,1]:
    # Öron med mörk insida, ögonlock, ögonvrå och glimt
    skin([(1.056,1.998,.054,.066,.079*side),(1.057,2.073,.052,.052,.093*side),
          (1.071,2.151,.04,.045,.112*side),(1.099,2.218,.008,.01,.126*side)],
         "ear",12,math.pi/2)
    oval(.107*side,2.118,1.107,.028,.063,.011,"inside",10)
    oval(.139*side,1.887,1.205,.027,.039,.056,"lid")
    oval(.157*side,1.88,1.214,.019,.027,.042,"eye")
    oval(.174*side,1.889,1.228,.004,.006,.008,"light",8)
    oval(.095*side,1.526,1.433,.013,.028,.041,"nostril",12)
    for z,x in [(.65,.163),(-.762,.186)]:
        skin([(z+.039,0,.077,.10,x*side),(z+.039,.017,.078,.10,x*side),
              (z+.02,.088,.065,.077,x*side),(z,.112,.058,.064,x*side)],
             "hoof",16,math.pi/2)

# Tofsar över mankammen och en mjuk svans med enskilda silhuettstrån.
for i in range(20):
    t = i/19
    z=.478+.526*t
    y=1.604+.431*t+.046*math.sin(math.pi*t)
    length=.17+.064*math.sin(i*1.72)
    skin([(z-.027,y-.067,.039,.041,0),(z,y+.036,.055,.046,-.032),
          (z-.019,y+.007,.052,.044,-.086),(z-.071,y-length*.5,.035,.037,-.146),
          (z-.108,y-length,.004,.006,-.177)],"mane",8,axis=None)
for i in range(6):
    x=.024*(i-2.5)
    skin([(1.046,2.002,.041,.038,x),(1.119,2.068,.034,.048,x),
          (1.228,2.025,.032,.04,x-.01),(1.30,1.94+.026*math.cos(i),.004,.006,x-.02)],
         "mane",8,axis=None)
for i in range(12):
    a=math.tau*i/12
    x=.077*math.cos(a)
    dz=.068*math.sin(a)
    skin([(-.91,1.43,.05,.051,x*.42),(-1.048,1.395,.05,.067,x*.74),
          (-1.133+dz*.66,1.17,.058,.069,x),(-1.18+dz,.86,.059,.068,x*.94),
          (-1.18+dz,.62,.043,.062,x+.026),(-1.24+dz,.27+.13*math.cos(3*a),.008,.012,x+.041)],
         "tail",9,axis=None)
detail=object_from_rings().data

bones=[]
def chain(*items):
    parent=0
    for name,p in items:
        bones.append((name,Vector(p),parent))
        parent=len(bones)-1

chain(("Root",(0,1.23,0)))
chain(("Neck",(0,1.395,.5)),("Poll",(0,1.935,1.055)),("Muzzle",(0,1.48,1.417)))
chain(("Tail",(0,1.442,-.93)),("Tip",(0,.4,-1.207)))
for sign,name in [(-1,"L"),(1,"R")]:
    f=.163*sign
    h=.186*sign
    chain((name+"Shoulder",(f,1.11,.536)),(name+"Carpus",(f,.567,.626)),
          (name+"FrontFetlock",(f,.21,.601)),(name+"FrontHoof",(f,.04,.681)))
    chain((name+"Hip",(h,1.27,-.78)),(name+"Stifle",(h,.938,-.59)),
          (name+"Hock",(h,.55,-.85)),(name+"HindFetlock",(h,.204,-.817)),
          (name+"HindHoof",(h,.04,-.733)))
ids={b[0]:i for i,b in enumerate(bones)}

def ease(v):
    u=max(0,min(1,v))
    return u*u*(3-2*u)

def weights(v,tag):
    x,y,z=v
    s="L" if x<0 else "R"
    if tag=="tail": return {"Tail":1}
    if tag in ("lid","eye","light","nostril","ear","inside"): return {"Poll":1}
    if y>1.31 and z>.2:
        neck=ease((z+y*.75-1.42)/.55)
        head=ease((z-.87)/.22)
        return {"Root":1-neck,"Neck":neck*(1-head),"Poll":neck*head}
    if y>1.38 or -.38<z<.35: return {"Root":1}
    if z>0:
        seq=[("Shoulder",1.14,.42),("Carpus",.575,.15),("FrontFetlock",.211,.095)]
    else:
        seq=[("Hip",1.18,.40),("Stifle",.96,.28),("Hock",.55,.18),("HindFetlock",.205,.09)]
    prev="Root"
    for name,center,width in seq:
        f=ease(.5+(center-y)/width)
        if f<1: return {prev:1-f,s+name:f}
        prev=s+name
    return {prev:1}

# Läs bara färgkoderna, aldrig person- eller stallfoton.
import re
source=(root/"src/spel/hastar.js").read_text()
coat,mane,muzzle=re.search(r'blackrock_jack:\{farg:"(#\w+)",man:"(#\w+)",mule:"(#\w+)"',source).groups()
def rgb(code):
    return [int(code[i:i+2],16) for i in (1,3,5)]
palette={"eye":"#130f0a","light":"#f8f2d4","lid":"#2e211b","nostril":"#100d0d","inside":"#211711",
         "hoof":"#463e39","tail":mane,"mane":mane,"ear":coat}

def colour(v,tag):
    x,y,z=v
    if tag in palette: base=rgb(palette[tag])
    elif z>1.31: base=rgb(muzzle)
    else: base=rgb(coat)
    k=1
    if tag=="coat":
        k=.94+.30*ease((y-.82)/.62)+.095*math.sin(z*12+y*8)
        k*=.69+.31*ease((y-.21)/.52)
    if tag in ("tail","mane"): k=1.25+.19*math.sin(x*109+z*48)
    return [min(255,round(a*k)) for a in base]+[255]

positions,normals,indices,joints,values,colours=[],[],[],[],[],[]
for mesh in (body,detail):
    mesh.calc_loop_triangles()
    off=len(positions)
    for tri in mesh.loop_triangles: indices.extend(i+off for i in tri.vertices)
    for v in mesh.vertices:
        tag="coat" if mesh==body else groups[v.index]
        positions.append(tuple(v.co))
        normals.append(tuple(v.normal))
        link=weights(v.co,tag)
        joints.append(([ids[name] for name in link]+[0]*4)[:4])
        value=[round(255*f) for f in link.values()]
        value[0]+=255-sum(value)
        values.append((value+[0]*4)[:4])
        colours.append(colour(v.co,tag))

# En primitiv, täta attribut och en redigerbar hierarki. Webbens glbLas
# läser direkt utan externa avkodare eller serviceberoenden.
data=bytearray()
views,attrs=[],[]
def block(rows,typ,fmt,**extras):
    while len(data)%4: data.append(0)
    start=len(data)
    for row in rows: data.extend(struct.pack("<"+fmt*len(row),*row))
    views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start))
    attrs.append(dict(bufferView=len(views)-1,count=len(rows),type=typ,
                      componentType={"f":5126,"H":5123,"B":5121}[fmt],**extras))
    return len(attrs)-1

nodes=[]
inverse=[]
for i,(name,p,parent) in enumerate(bones):
    if i: nodes[parent].setdefault("children",[]).append(i)
    nodes.append(dict(name=name,translation=list(p-bones[parent][1]) if i else list(p)))
    inverse.append([1,0,0,0,0,1,0,0,0,0,1,0,-p.x,-p.y,-p.z,1])
nodes.append(dict(name="Jack",mesh=0,skin=0))
attributes=dict(
    POSITION=block(positions,"VEC3","f",min=list(map(min,zip(*positions))),max=list(map(max,zip(*positions)))),
    NORMAL=block(normals,"VEC3","f"),TEXCOORD_0=block([(0.,0.)]*len(positions),"VEC2","f"),
    JOINTS_0=block(joints,"VEC4","B"),WEIGHTS_0=block(values,"VEC4","B",normalized=True),
    COLOR_0=block(colours,"VEC4","B",normalized=True))
primitive=dict(attributes=attributes,indices=block([(i,) for i in indices],"SCALAR","H"))
skin0=dict(joints=list(range(len(bones))),inverseBindMatrices=block(inverse,"MAT4","f"),skeleton=0)
while len(data)%4: data.append(0)
doc=dict(asset=dict(version="2.0",generator="UBRF gor-jack"),scene=0,scenes=[dict(nodes=[0,len(bones)])],
         nodes=nodes,meshes=[dict(primitives=[primitive])],skins=[skin0],buffers=[dict(byteLength=len(data))],
         bufferViews=views,accessors=attrs)
meta=json.dumps(doc,separators=(",",":")).encode()
meta+=b" "*(-len(meta)%4)
raw=struct.pack("<4sIII4s",b"glTF",2,28+len(data)+len(meta),len(meta),b"JSON")+meta+struct.pack("<I4s",len(data),b"BIN\0")+data
out=root/"assets/modeller/jack.glb"
if len(raw)>768*1024: raise ValueError(f"{len(raw)} byte. Förenkla modellen.")
out.write_bytes(raw)
print(out, len(raw),"bytes",len(positions),"vertices",len(indices)//3,"triangles")
