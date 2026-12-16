"""A wayside watchtower. Run with blender --background --factory-startup --python solution.py"""
import bpy, bmesh, math, random, os
from math import pi, sin, cos, atan2, asin, sqrt, floor, ceil, tau
from mathutils import Vector as V

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(413)
R=random.uniform
pick=random.choice
Z=V((0,0,1))
def D(a): return V((sin(a),-cos(a),0))
def T(a): return V((cos(a),sin(a),0))
def P(a,r,z=0,x=0): return D(a)*r+Z*z+T(a)*x

def group(name):
    global coll
    coll=bpy.data.collections.new(name)
    scene.collection.children.link(coll)

def rgb(h): return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))
def material(name,h,rough=.8,metal=0,style=None):
    m=bpy.data.materials.new(name)
    base=rgb(h)
    m.diffuse_color=(*base,1)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    bs=nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*base,1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    def node(t,x,y):
        n=nodes.new('ShaderNode'+t); n.location=(x,y); return n
    if style:
        wood=style=='oak'
        if wood:
            src=node('Attribute',-970,0); src.attribute_name='Fibre'
            coord=src.outputs['Vector']
        else: coord=node('NewGeometry',-970,0).outputs['Position']
        def noise(freq,y,detail):
            n=node('TexNoise',-730,y)
            n.inputs['Scale'].default_value=freq
            n.inputs['Detail'].default_value=detail
            n.inputs['Roughness'].default_value=.68
            if wood:n.inputs['Distortion'].default_value=.28
            link(coord,n.inputs['Vector']);return n.outputs[0]
        freq,fine,amp,dist={'stone':(3.9,45,.30,.028),'oak':(4,19,.55,.014),'tile':(6,63,.32,.015),'soil':(1.6,48,.60,.037),'metal':(9,60,.32,.006)}[style]
        a=noise(freq,200,4); b=noise(fine,-130,3)
        mix=node('MixRGB',-485,210);mix.inputs[0].default_value=.26
        link(a,mix.inputs[1]);link(b,mix.inputs[2]);ramp=node('ValToRGB',-260,270)
        c=ramp.color_ramp
        for i,k in enumerate((-1,1)):
            c.elements[i].position=.5+.22*k
            c.elements[i].color=(*(min(1,v*(1+k*amp)) for v in base),1)
        if style=='soil' and h=='778140':
            c.elements[0].color=(*rgb('47482a'),1);c.elements[1].color=(*rgb('a9ac50'),1)
        link(mix.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
        bump=node('Bump',-225,-150);bump.inputs['Strength'].default_value=.48;bump.inputs['Distance'].default_value=dist
        link(b,bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
    return m

def palette(name,colors,style=None):return [material(name+' %02d'%(i+1),v,style=style) for i,v in enumerate(colors.split())]
wall=palette('Limestone • field','a09785 b0a48d a99e8d 958e81 b4a995 a09689 b6ac9a 978d7f a39c91 928b80 b1a591','stone')
trim=palette('Dressed limestone','cabb9e c1b29b d2c4aa b9aa92 c5baa4','stone')
base=palette('Footing stone','888479 9a9180 948b7d a0998a 847d70','stone')
mortar=material('Recessed lime mortar','5e574d',style='stone')
void=material('Deep shade','120e0b',1)
slates=palette('Storm blue slate','314e5b 3b5968 426375 304954 406072 385566 4b6873 365464 395d6d 294553','tile')
under=material('Slate • underlay','1c2e39')
beamMat=palette('Oak • weathered','734222 66371c 82502c 794426 613821','oak')
oak=palette('Oak • split boards','9b5b2a ae6932 965127 89431d 995424 b16b34','oak')
doorMat=palette('Heartwood','b16a2f bb7435 a55b23 aa5e24 c37c3c','oak')
darkwood=material('Oak • tarred','452416',style='oak')
iron=material('Blackened iron','302f31',.42,.66,'metal')
steel=material('Iron • highlights','595250',.36,.66,'metal')
brass=material('Old brass','c08a40',.33,.72,'metal')
copper=material('Burnished bronze','905333',.38,.62,'metal')

# Mesh batches keep repeated architectural elements individually shaped and editable.
class Parts:
    def __init__(s):s.v=[];s.f=[];s.idx=[];s.mats=[];s.uv=[]
    def add(s,v,f,m,grain=None):
        i=len(s.v);s.v.extend(v);s.f.extend([tuple(i+j for j in face) for face in f])
        if m not in s.mats:s.mats.append(m)
        s.idx.extend([s.mats.index(m)]*len(f))
        s.uv.extend(grain if grain else [(0,0,0)]*len(v))
    def loft(s,loops,m,grain=None):
        n=len(loops[0]);k=len(loops)
        faces=[tuple(range(n-1,-1,-1)),tuple(range((k-1)*n,k*n))]
        for j in range(k-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n;faces.append((a,b,b+n,a+n))
        s.add([p for loop in loops for p in loop],faces,m,grain)
    def beam(s,p,q,w,d,m,axis=None):
        p=V(p);q=V(q);l=(q-p).length;z=(q-p).normalized()
        if axis is None:axis=Z if abs(z.z)<.98 else V((1,0,0))
        y=z.cross(axis).normalized();x=y.cross(z).normalized();u=R(1,40)
        pts=[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
        loops=[[c+x*a+y*b for a,b in pts] for c in (p,q)]
        s.loft(loops,m,[(u+a*4,b*4,h*.29) for h in (0,l) for a,b in pts])
    def box(s,a,x,r,z,w,d,h,m):
        s.beam(P(a,r,z-h/2,x),P(a,r,z+h/2,x),w,d,m,T(a))
    def profile(s,a,poly,d0,d1,m,bow=0):
        u=R(1,30)
        s.loft([[P(a,d-bow*x*x,z,x) for x,z in poly] for d in (d0,d1)],m,[(u+4*x,d*4,z*.33) for d in (d0,d1) for x,z in poly])
    def cyl(s,p,q,r1,r2,m,n=16):
        p=V(p);q=V(q);z=(q-p).normalized();x=z.orthogonal().normalized();y=z.cross(x)
        s.loft([[c+r*(x*cos(t*tau/n)+y*sin(t*tau/n)) for t in range(n)] for c,r in ((p,r1),(q,r2))],m)
    def ball(s,p,r,m,n=12,k=7):
        p=V(p);r=V((r,r,r)) if isinstance(r,(int,float)) else V(r)
        s.loft([[p+(D(t*tau/n)*cos(u)+Z*sin(u))*r for t in range(n)] for u in [-1.55+3.1*j/k for j in range(k+1)]],m)
    def done(s,name,bevel=0,segs=2):
        if not s.f:return
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f)
        for mat in s.mats:me.materials.append(mat)
        me.polygons.foreach_set('material_index',s.idx)
        if any(uv[0]!=0 for uv in s.uv):
            attr=me.attributes.new('Fibre','FLOAT_VECTOR','POINT')
            attr.data.foreach_set('vector',[v for p in s.uv for v in p])
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
        ob=bpy.data.objects.new(name,me);coll.objects.link(ob)
        if bevel:
            b=ob.modifiers.new('Worn edges','BEVEL');b.width=bevel;b.segments=segs;b.limit_method='ANGLE';b.angle_limit=.34;b.use_clamp_overlap=False;b.harden_normals=True
            normal=ob.modifiers.new('Plane normals','WEIGHTED_NORMAL');normal.keep_sharp=True;normal.weight=40
        return ob

def lathe(s,rz,m,n=48):
    s.loft([[P(t*tau/n,r,z) for t in range(n)] for r,z in rz],m)

def torus(s,c,norm,rad,tube,m,res=24):
    u=norm.orthogonal().normalized();v=norm.cross(u);verts=[];faces=[]
    for i in range(res):
        h=u*cos(i*tau/res)+v*sin(i*tau/res)
        for j in range(8):
            verts.append(c+h*(rad+tube*cos(j*pi/4))+norm*tube*sin(j*pi/4))
            a=i*8+j;b=i*8+(j+1)%8;faces.append((a,b,(b+8)%(8*res),(a+8)%(8*res)))
    s.add(verts,faces,m)

# Coursed masonry with open bays left for the door and the splayed loops.
group('01  |  Round keep')
stone=Parts();core=Parts();dressed=Parts()
def wedge(s,a,b,z0,z1,r0,r1,inner,m,rough=False):
    count=max(1,ceil((b-a)*9));loops=[]
    lo,hi=R(-.009,.009),R(-.009,.009)
    tilt=R(-.009,.009);yaw=R(-.005,.005); lean=R(-.012,.012)
    for j in range(count+1):
        t=j/count;u=a+(b-a)*t;h=2*t-1
        if rough:
            d=lean*h+R(-.006,.006)
            loops.append([P(u,inner,z0),P(u,r0+d,z0+lo+tilt*h),P(u+yaw,r1+d+R(-.006,.006),z1+hi-tilt*h),P(u+yaw,inner,z1)])
        else:loops.append([P(u,inner,z0),P(u,r0,z0),P(u,r1,z1),P(u,inner,z1)])
    s.loft(loops,m)

def course(z0,z1,r0,r1,colors,gaps=(),width=.76,clean=False):
    gaps=sorted(gaps)
    if not gaps:gaps=[(R(-.35,.35),0)]
    for j,(a,left) in enumerate(gaps):
        b,right=gaps[(j+1)%len(gaps)];b+=tau if j==len(gaps)-1 else 0
        a+=left;b-=right
        wedge(core,a,b,z0,z1,r0-.085,r1-.085,1.61,mortar)
        n=max(1,round((b-a)*r0/width+R(-.36,.36)))
        weights=[R(.74,1.28) for i in range(n)];cur=a
        for w in weights:
            end=cur+(b-a)*w/sum(weights)
            off=R(-.01,.01) if clean else R(-.032,.039)
            gap=.0024 if clean else .0045
            wedge(dressed if clean else stone,cur+gap,end-gap,z0+gap*2.5,z1-gap*2.5,r0+off,r1+off,1.77,pick(colors),not clean)
            cur=end

def radius(z):return 2.39-(z-1.14)*.047
for h,k,r,t in [(-.14,.405,2.68,2.65),(.405,.855,2.608,2.58),(.855,1.14,2.582,2.38)]:
    course(h,k,r,t,base if k<1 else wall,[(0,asin(1.15/((r+t)/2)))],.95,k>1)
low=[math.radians(t) for t in (67,148,212,293)]
high=[i*tau/6 for i in range(6)]
levels=[1.14,1.50,1.86,2.22,2.61,3,3.39,3.56,3.92,4.26,4.68,5.1,5.52,5.94,6.28,6.60]
for i,(z,k) in enumerate(zip(levels,levels[1:])):
    gaps=[]
    if k<=3.39:gaps.append((0,asin(1.154/radius((z+k)/2))))
    if z>=1.50 and k<=3.0:gaps.extend((a,.218) for a in low)
    if z>=4.26 and k<=5.94:gaps.extend((a,.218) for a in high)
    if z==3.39:course(z,k,2.392,2.354,wall,gaps,.97,True)
    else:course(z,k,radius(z),radius(k),wall,gaps,.76 if i%2 else .85)
stone.done('Individually hewn wall blocks',.033)
core.done('Deep mortar beds')
# Arrow slit jambs and chamfered sills, stepped back to a shaded throat.
loops=Parts(); shade=Parts()
for angles,z,k in [(low,1.50,3.0),(high,4.26,5.94)]:
    for a in angles:
        r=radius((z+k)/2);w=r*sin(.218);h=(k-z)*.162
        shade.box(a,0,r-.42,(z+k)/2,.79,.065,k-z,void)
        for side in [-1,1]:
            for j in range(2):
                bot=z+h+j*((k-z)/2-h)+.006;top=bot+(k-z)/2-h-.012
                rows=[]
                for zt in (bot,top):
                    rr=radius(zt)
                    rows.append([P(a,d,zt,side*x) for x,d in [(w-.006,rr-.43),(.078,rr-.43),(.078,rr-.105),(.177,rr+.036),(w-.006,rr-.014)]])
                loops.loft(rows,pick(wall+trim[:2]))
        for f in (0,1):
            t=z if f==0 else k;rr=radius(t);sign=1-2*f
            rows=[]
            for x in (-w,w):
                rows.append([P(a,d,t+sign*q,x) for d,q in [(rr-.45,.01),(rr+.062,.01),(rr+.062,h-.066),(rr-.108,h-.007),(rr-.45,h-.007)]])
            loops.loft(rows,pick(trim))
loops.done('Ten arrow loops • bevelled reveals',.018);shade.done('Slit interiors')
# Corbel table and projecting wall head
for i in range(24):
    a=(i+.5)*tau/24
    dressed.loft([[P(a,d,z,x) for d,z in [(1.96,5.965),(2.24,5.965),(2.265,6.11),(2.35,6.16),(2.36,6.29),(2.455,6.34),(2.49,6.61),(1.96,6.61)]] for x in (-.164,.164)],pick(wall+trim))
course(6.56,6.82,2.54,2.55,wall,(),.78,True)
course(6.82,6.99,2.595,2.595,trim,(),.97,True)
dressed.cyl((0,0,6.62),(0,0,6.97),2.04,2.04,mortar,48)
dressed.done('Plinth, string course and corbel table',.022)

# Entrance
# The arch and its backing follow the convex face of the tower.
group('02  |  Gate and lamp')
portal=Parts();door=Parts();metal=Parts();back=Parts();spandrels=Parts()
spring=2.22
def arc(rad,a):return (rad*sin(a),spring+rad*cos(a))
for s in (-1,1):
    for j,(z,k) in enumerate(zip([.39,.855,1.14,1.50,1.86],[.855,1.14,1.50,1.86,2.22])):
        foot=[.235,.141,.04,.027,.072][j];w=1.174+(.06 if j in (0,4) else 0)
        portal.profile(0,[(s*.795,z+.008),(s*w,z+.008),(s*w,k-.008),(s*.795,k-.008)],1.74,2.535+foot,pick(trim),.17)
    for j in range(4):
        rows=[]
        for u in range(6):
            angle=(j+u/5)*pi/8
            outer_edge=1.164/max(cos(angle),sin(angle))
            row=[]
            for r,front in [(1.126,False),(outer_edge,False),(outer_edge,True),(1.126,True)]:
                x,z=arc(r,s*angle)
                depth=sqrt(radius(z)**2-x*x)-.012 if front else 1.64
                row.append((x,-depth,z))
            rows.append(row)
        spandrels.loft(rows,pick(wall))
spandrels.done('Cut stones above the arch',.011)
for j in range(13):
    a=(j/13-.5)*pi+.007;b=((j+1)/13-.5)*pi-.007
    key=j==6
    poly=[arc(r,t) for r,t in [(.796-.044*key,a),(.796-.044*key,b),(1.165+.082*key,b),(1.165+.082*key,a)]]
    portal.profile(0,poly,1.76,2.545+.072*key+R(-.008,.008),trim[2] if key else pick(trim),.17)
portal.done('Portal • radial voussoirs and keystone',.022)
back.profile(0,[(-.85,.36),(.85,.36)]+[arc(.85,pi/2-j*pi/24) for j in range(25)],1.81,2.078,darkwood)
for i in range(10):
    x=-.792+i*.1584+.006;y=x+.1464
    poly=[(x,.434),(y,.434)]+[(t,spring+sqrt(.795**2-t*t)) for t in (y,(x+y)/2,x)]
    door.profile(0,poly,2.06,2.115+R(-.006,.006),pick(doorMat))
for x in [-.753,.753]:door.box(0,x,2.134,1.32,.081,.087,1.8,beamMat[2])
for j in range(18):
    a=j*pi/18-pi/2;b=a+pi/18
    door.profile(0,[arc(r,t) for r,t in [(.715,a),(.715,b),(.796,b),(.796,a)]],2.089,2.177,beamMat[2])
for z in (.54,2.22):door.beam((-.725,-2.142,z),(.725,-2.142,z),.108,.075,oak[0])
for z in (.83,1.96):
    outline=[(-.742,-.072),(-.51,-.072),(-.39,-.054),(.24,-.042),(.33,-.091),(.49,0),(.33,.091),(.24,.042),(-.39,.054),(-.51,.072),(-.742,.072)]
    metal.profile(0,[(x,z+h) for x,h in outline],2.12,2.19,iron)
    metal.cyl((-.699,-2.209,z-.119),(-.699,-2.209,z+.119),.053,.053,steel)
    for x in (-.57,-.3,.05,.341):metal.ball((x,-2.193,z),(.031,.017,.031),brass,10,5)
for z in (.54,2.22):
    for i in range(5):metal.ball((i*.306-.612,-2.184,z),.022,iron,8,5)
metal.profile(0,[(.44+.127*sin(j*pi/2),1.49+.185*cos(j*pi/2)) for j in range(4)],2.114,2.178,iron)
metal.cyl((.44,-2.176,1.5),(.44,-2.263,1.5),.061,.046,brass)
torus(metal,V((.44,-2.237,1.392)),D(0),.114,.023,brass)
door.done('Arch-top gate • inset oak boards',.009);back.done('Door frame')
# Shallow stone approach
steps=Parts()
for j in range(3):
    w=1.196-j*.073;d=3.73-j*.39;h=.137*(j+1)
    poly=[(-w+.11,-d),(w-.11,-d),(w,-d+.093),(w,-2.07),(-w,-2.07),(-w,-d+.093)]
    steps.loft([[(x,y,z) for x,y in poly] for z in (-.055 if j==0 else h-.149,h)],pick(trim if j==2 else wall))
steps.done('Worn threshold steps',.032)
# Wall lantern
amber=material('Honey glass','ffb130',.28)
bs=amber.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(1,.36,.047,1);bs.inputs['Emission Strength'].default_value=3.2
a=.684
metal.box(a,0,2.38,2.21,.16,.105,.48,iron)
metal.beam(P(a,2.34,2.40),P(a,2.93,2.40),.057,.057,iron)
metal.beam(P(a,2.4,2.106),P(a,2.72,2.398),.04,.04,iron)
metal.cyl(P(a,2.847,2.247),P(a,2.847,2.45),.024,.024,brass)
for z,k,r,t,m in [(2.12,2.27,.252,.046,iron),(2.075,2.125,.211,.225,brass),(1.72,2.08,.153,.174,amber),(1.667,1.73,.195,.185,iron),(1.586,1.67,.064,.184,brass)]:
    metal.loft([[P(a,2.847,h)+D(a+i*pi/3)*w for i in range(6)] for w,h in ((r,z),(t,k))],m)
for j in range(6):
    v=D(a+j*pi/3)
    metal.cyl(P(a,2.847,1.706)+v*.157,P(a,2.847,2.096)+v*.181,.018,.018,iron,8)
metal.done('Forged straps, ring pull and lamp',.006)
lamp=bpy.data.lights.new('Candlelight','POINT');lamp.color=(1,.37,.078);lamp.energy=13;lamp.shadow_soft_size=.25
ob=bpy.data.objects.new('Lantern light',lamp);coll.objects.link(ob);ob.location=P(a,2.765,1.94)+T(a)*(-.205)

# Open-sided timber lookout with braced posts
group('03  |  Watch gallery')
frame=Parts();palisade=Parts();pins=Parts()
N=12
frame.cyl((0,0,6.982),(0,0,7.065),2.477,2.477,darkwood,48)
for i in range(N):
    a=i*tau/N;b=(i+1)*tau/N;c=(a+b)/2;r=2.356;ra=r*cos(pi/N);span=r*sin(pi/N)
    frame.box(a,0,r,7.801,.203,.213,1.54,pick(beamMat))
    for z,w,h in [(7.133,.278,.19),(8.404,.285,.135)]:frame.box(a,0,r,z,w,w,h,pick(beamMat))
    for z,w,d in [(7.104,.15,.217),(7.642,.119,.203),(8.467,.189,.255)]:
        frame.beam(P(a,r,z),P(b,r,z),w,d,pick(beamMat))
    for side in (-1,1):
        frame.beam(P(c,ra,7.962,side*(span-.061)),P(c,ra,8.435,side*.125),.127,.145,pick(beamMat),D(c))
    for j in range(6):
        w=(2*span-.176)/6;x=(j-2.5)*w
        palisade.box(c,x,ra,7.365,w-.011,.093,.453,pick(oak))
        for z in (7.21,7.531):pins.ball(P(c,ra+.048,z,x),.015,iron,8,4)
    for z in (7.624,8.186):pins.ball(P(a,r+.111,z),.036,steel,8,5)
    frame.beam(P(a,2.08,8.28),P(a,2.946,8.643),.154,.135,pick(beamMat),T(a))
    for j in range(3):
        v=a+j*tau/(3*N);u=v+tau/(3*N)
        frame.beam(P(v,2.26,8.698),P(v,3.03,8.554),.119,.14,pick(beamMat),T(v))
        frame.beam(P(v,3.018,8.645),P(u,3.018,8.645),.164,.10,pick(beamMat))
frame.cyl((0,0,8.55),(0,0,8.65),2.833,2.96,darkwood,48)
frame.done('King posts, knee braces and eaves',.016);palisade.done('Boarded parapet',.009);pins.done('Peg heads')

# Swept conical roof. Each slate has a clipped foot, an underlap and its own pitch.
group('04  |  Slate cap and standard')
roof=Parts();tiles=Parts();finial=Parts()
def roofR(t):return 3.111-3.678*t+1.236*t*t-.522*t**3
def roofZ(t):return 8.689+3.447*t
courses=13
lathe(roof,[(roofR(i/courses)-.041,roofZ(i/courses)-.035) for i in range(courses+1)],under,96)
for j in range(courses):
    t=j/courses;end=(j+1.31)/courses
    n=max(9,round(tau*roofR(t)/.385));shift=R(0,1)
    for i in range(n):
        a=(i+shift)*tau/n;w=pi/n-.004/roofR(t)
        delta=R(-.004,.004);roll=R(-.009,.009);run=R(.048,.078)
        rows=[]
        for e in (0,1):
            row=[]
            for l,v in [(-.79,0),(0,0),( .79,0),(1,.105),(1,1),(0,1),(-1,1),(-1,.105)]:
                s=t+(end-t)*v+delta*(1-v)
                out=(run+roll*l)*(1-v)-.013*v-e*.052
                row.append(P(a+w*l,roofR(s)+out,roofZ(s)+out*.68))
            rows.append(row)
        tiles.loft(rows,pick(slates))
roof.done('Conical roof deck');tiles.done('Hand-cut overlapping slates',.007,1)
lathe(finial,[(.318,11.971),(.321,12.036),(.295,12.068),(.106,12.397),(.103,12.465)],copper,32)
for z,r in [(12.031,.318),(12.385,.12)]:torus(finial,Z*z,Z,r,.019,brass)
finial.cyl(Z*12.395,Z*13.521,.042,.03,iron,16)
finial.ball(Z*12.502,.125,brass);finial.ball(Z*13.477,.073,brass)
finial.cyl(Z*13.51,Z*13.745,.055,.004,brass,12)
finial.done('Bronze ridge cap and weather staff',.005)
red=material('Madder wool','9e1e18',.93);gold=material('Wheat silk','efa937',.62)
flag=Parts()
def sail(u,v):
    q=u*(1-.27*(1-abs(2*v-1))**1.25)
    return T(.41)*(q*1.74)+D(.41)*(.177*sin(q*7.8-v*.42)*min(q*6,1)+.05*q)+Z*(13.367-.654*v-.151*sin(q*3.01)+q*.075*sin(10*q+v))
for i in range(40):
    for j in range(24):
        u=i/40;v=j/24
        m=gold if j in (1,22) or i==2 else red
        flag.add([sail(u,v),sail(u+.025,v),sail(u+.025,v+1/24),sail(u,v+1/24)],[(0,1,2,3)],m)
f=flag.done('Forked pennon')
bm=bmesh.new();bm.from_mesh(f.data)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0001)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
bm.to_mesh(f.data);bm.free()
for p in f.data.polygons:p.use_smooth=True
solid=f.modifiers.new('Woven cloth','SOLIDIFY');solid.thickness=.008

# Broken turf and flagstone path
group('05  |  The hillock')
grass=material('Moss and grass','778140',style='soil');earth=material('Cut earth','5c4931',style='soil')
soil=material('Dry ground','94774c',style='soil')
leaves=palette('Leaves','384e1d 64762a 788634 475f25 91a33d 536e25')
blades=palette('Meadow','617525 7d9028 9caa37 b6ad48 536522 97a52c')
flowers=palette('Wildflowers','ffb91c e69614 fce7b8')
rock=palette('Schist','69665d 78746b 878579 706b61 8a8372 888779','stone')
def rim(a):return 4.367+.16*cos(a*4+.3)+.139*cos(a*7)+.098*sin(a*13)+.072*sin(a*21)
def land(x,y):
    r=sqrt(x*x+y*y);a=atan2(x,-y)
    return min(max((r-2.55)*1.6,0),1)*min(1,max(0,abs(a)-.29)*5)*(.093+.07*sin(x*2.7+y*3.6)+.087*sin(4*a)+.036*cos(a*15-r))-.13*max(0,1-(rim(a)-r)*1.85)
plot=Parts();rocks=Parts();pave=Parts();field=Parts();herbs=Parts()
verts=[V((0,0,0))];faces=[];L=112
for j in range(1,19):
    for i in range(L):
        a=i*tau/L;r=rim(a)*j/18;v=D(a)*r;v.z=land(v.x,v.y);verts.append(v)
        u=(j-1)*L+1+i;w=(j-1)*L+1+(i+1)%L
        if j==1:faces.append((0,u,w))
        else:faces.extend([(u-L,u,w),(u-L,w,w-L)])
plot.add(verts,faces,grass)
loops=[verts[-L:]]
for delta,z in [(.007,-.192),(-.144,-.394),(-.32,-.486)]:
    loops.append([P(i*tau/L,rim(i*tau/L)+delta,z) for i in range(L)])
plot.add(sum(loops,[]),[(j*L+i,j*L+(i+1)%L,(j+1)*L+(i+1)%L,(j+1)*L+i) for j in range(3) for i in range(L)]+[tuple(range(3*L,4*L))],earth)
plot.done('Sward with earth banks')
def boulder(p,w,l,h):
    n=random.randint(5,8);offset=R(0,6.28);rows=[];p=V(p)
    for z,size in [(-.49,.8),(.12,1),(.76,R(.39,.75))]:
        rows.append([p+D(offset+i*tau/n+R(-.17,.17))*V((w,l,0))*size*R(.81,1.22)+Z*h*(z+R(-.117,.117)) for i in range(n)])
    rocks.loft(rows,pick(rock))
for i in range(83):
    a=R(.32,5.97);r=R(2.68,2.9) if i<35 else R(3.29,4.05);p=D(a)*r;p.z=land(p.x,p.y)
    sz=R(.083,.43) if i<50 else R(.054,.172)
    boulder(p,sz,sz*R(.65,1.08),sz*R(.53,1.23))
for a in (.96,1.63,-.86,-1.98,2.58):
    p=P(a,3.067,.095);boulder(p,.55,.437,.567)
for i in range(117):
    a=R(.29,5.97);r=rim(a)-R(.046,.29);p=D(a)*r;p.z=land(p.x,p.y)-.057
    size=R(.056,.237);boulder(p,size,size*.76,size*.98)
rocks.done('Tumbled stone',.012,1)
for j in range(3):
    for i in range(-2,3):
        x=i*.405+(j%2)*.15-.067;y=-3.80-.298*j+.075*x*x
        edge=rim(atan2(x,-y))-sqrt(x*x+y*y)
        if edge<.201:continue
        t=R(.014,.045)-.13*max(0,1-edge*1.85);w=R(.164,.198);d=R(.119,.148)
        path=[(x+w*a,y+d*b) for a,b in [(-.8,-1),(.67,-1),(1,-.56),(.96,.8),(.47,1),(-.67,.96),(-1,.54),(-1,-.45)]]
        pave.loft([[(a,b,h) for a,b in path] for h in (t-.15,t)],pick(wall+base))
pave.done('Scattered pavers',.018)
for i in range(1460):
    a=R(.243,tau-.243);r=R(2.65,rim(a)-.128)
    if abs(sin(a))<.32 and r<3.86 and cos(a)>0:continue
    p=D(a)*r;p.z=land(p.x,p.y)-.019
    height=R(.057,.17)*(1.32+.39*cos(a*14))
    for j in range(random.randint(4,9)):
        v=R(0,tau);w=T(v)*R(.007,.019);b=D(v);h=height*R(.59,1.19);q=p+b*R(.005,.064);tip=q+Z*h+b*h*.68
        field.add([q-w,q+w,q+w*.67+Z*h*.52+b*h*.184,tip,q-w*.67+Z*h*.52+b*h*.184],[(0,1,2,4),(2,3,4)],pick(blades))
    if i%11==0:
        for k in range(3):
            q=p+D(k*2.09)*R(.04,.12)+Z*R(.124,.286)
            herbs.cyl(p,q,.006,.004,leaves[2],4);herbs.ball(q,(.033,.033,.03),pick(flowers),6,4)
field.done('Grass tufts');herbs.done('Buttercups')
# Ivy clumps trace a few of the mortar joints around the entrance.
vines=Parts();stems=Parts()
def outer(z):
    if z<.855:return 2.64-.055*z
    if z<1.14:return 2.59-.207*(z-.855)/.285
    return radius(z)+(.104 if 3.39<z<3.56 else 0)
for origin,h,direction in [(-.751,3.81,1),(-.92,2.58,1),(-.564,1.82,-1),(.841,1.45,-1),(1.655,2.36,1),(1.745,1.63,-1),(2.886,2.85,-1),(4.25,2.17,1)]:
    for j in range(5):
        start=origin+R(-.14,.14);height=R(h*.41,h);prev=None
        for i in range(int(height/.065)):
            z=i*.065;a=start+.048*sin(z*4+j)+direction*.147*z/h
            p=P(a,outer(z)+.052,z)
            if prev is not None:stems.cyl(prev,p,.011,.009,leaves[0],5)
            prev=p
            for t in (-1,1):
                q=p+T(a)*t*R(.026,.142)+D(a)*R(.002,.062);size=R(.042,.104)*(1-.38*(z/height)**5)
                x=(T(a)+Z*t*R(-.57,.57))*size;y=(Z+D(a)*R(-1,.55))*size
                vines.add([q+y*.45-x*.04,q-x+y*.62,q-x*.78-y*.39,q-y*1.37,q+x*.78-y*.39,q+x+y*.62,q+D(a)*.028],[(k,(k+1)%6,6) for k in range(6)],pick(leaves))
vines.done('Ivy leaves');stems.done('Climbing stems')

# Studio lighting and camera
group('06  |  Presentation')
world=bpy.data.worlds.new('Daylight');scene.world=world;world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.66,.77,.95,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.47
def aim(ob,at):ob.rotation_euler=(V(at)-ob.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,power,color,size,focus):
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.color=color;l.shape='DISK';l.size=size
    ob=bpy.data.objects.new(name,l);coll.objects.link(ob);ob.location=pos;aim(ob,focus)
area('Warm afternoon',(-6,-9,16),2100,(1,.806,.598),6,(0,0,4))
area('Sky fill',(8,-4,10),870,(.686,.846,1),7,(0,0,5))
area('Backlight',(3,5,14),1950,(1,.856,.634),5,(0,0,7))
cam=bpy.data.cameras.new('Portrait');cam.type='ORTHO';cam.ortho_scale=15.97
view=bpy.data.objects.new('Portrait',cam);coll.objects.link(view);scene.camera=view
view.location=P(.481,28,12.82);aim(view,(0,0,6.10))
scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=True;scene.cycles.max_bounces=6
scene.render.resolution_x=1200;scene.render.resolution_y=1500;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG';scene.render.filepath='//preview.png'
bpy.context.preferences.filepaths.save_version=0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view3=area.spaces.active;view3.region_3d.view_distance=18;view3.region_3d.view_location=(0,0,6);view3.region_3d.view_rotation=view.rotation_euler.to_quaternion();view3.region_3d.view_perspective='ORTHO'
            view3.overlay.show_overlays=False;view3.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('final.blend'))
# A seamless photographic floor is used only for the preview.
plane=Parts();plane.add([(-150,-150,-.488),(150,-150,-.488),(150,150,-.488),(-150,150,-.488)],[(0,1,2,3)],material('Studio','b4b4ac'));plane.done('Studio surface')
bpy.ops.render.render(write_still=True)
