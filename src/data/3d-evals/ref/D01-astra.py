"""The Dawn Guard. Run from the output directory with Blender in background mode."""
import bpy, bmesh, math, os
from math import sin, cos, pi, radians as rad
from mathutils import Vector, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Dawn Guard'
root=scene.collection

def group(name):
    c=bpy.data.collections.new(name)
    root.children.link(c)
    return c

def paint(name,code,metal=0.0,rough=.52):
    rgb=[int(code[i:i+2],16)/255 for i in (0,2,4)]
    rgba=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1,)
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgba
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    return m

silver=paint('01 | Frost silver','b4cde0',.55,.35)
steel=paint('02 | Heirloom steel','829fba',.55,.38)
edge=paint('03 | Honed edges','d9e9ef',.52,.31)
blue=paint('04 | Tempered blue','49617e',.54,.42)
slate=paint('05 | Gunmetal','2b3b55',.48,.41)
mail=paint('06 | Padded indigo','1b2336',.10,.72)
void=paint('07 | Visor shadow','090c19',0,.85)
gold=paint('08 | Old gold','e9a63d',.60,.31)
lightgold=paint('09 | Sunlight','ffda78',.58,.32)
bronze=paint('10 | Brass shade','a45520',.55,.40)
oxblood=paint('11 | Oxblood','52272a',.05,.61)
hide=paint('12 | Saddle leather','804031',.08,.54)
red=paint('13 | Madder','c42139',.03,.61)
crimson=paint('14 | Garnet','8d102a',.02,.64)
wine=paint('15 | Port','590e25',.07,.65)
scarlet=paint('16 | Vermilion','ef3943',.03,.57)
enamel=paint('17 | Shield enamel','ae102a',.28,.33)
redshade=paint('18 | Shield enamel, shade','800e27',.30,.36)

I=Matrix.Identity(4)
def T(*v):return Matrix.Translation(Vector(v))
def X(a):return Matrix.Rotation(rad(a),4,'X')
def Y(a):return Matrix.Rotation(rad(a),4,'Y')
def Z(a):return Matrix.Rotation(rad(a),4,'Z')
def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def model(name,verts,faces,mats,indices=None,b=.0,M=I):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    if not isinstance(mats,(list,tuple)):mats=[mats]
    for m in mats:me.materials.append(m)
    if indices is not None:
        for f,mi in zip(me.polygons,indices):f.material_index=mi
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me);bm.free();me.update()
    obj=bpy.data.objects.new(name,me);C.objects.link(obj);obj.matrix_world=M
    if b:
        mod=obj.modifiers.new('Narrow chamfer','BEVEL');mod.width=b;mod.segments=1
        mod.limit_method='ANGLE';mod.angle_limit=rad(24);mod.harden_normals=True
        if edge in me.materials[:]:mod.material=me.materials[:].index(edge)
    return obj

def loft(name,rings,mats,b=0,M=I,bands=None,caps=True):
    n=len(rings[0]);v=sum(rings,[]);f=[];mi=[]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i;k=j*n+(i+1)%n
            f.append((a,k,k+n,a+n));mi.append(bands(j,i) if callable(bands) else bands[j] if bands else 0)
    if caps:
        f.extend([list(range(n))[::-1],list(range(len(v)-n,len(v)))]);mi.extend([0,0])
    return model(name,v,f,mats,mi,b,M)

def ellipse(n,phase=0):return [(sin(i*2*pi/n+phase),-cos(i*2*pi/n+phase)) for i in range(n)]
def rings(name,rows,mats,b=0,M=I,n=12,bands=None,shape=None):
    pts=shape or ellipse(n);rr=[]
    for row in rows:
        z,rx,ry,dx,dy,dz=(list(row)+[0,0,0])[:6]
        rr.append([(dx+rx*x,dy+ry*y,z+dz*y) for x,y in pts])
    return loft(name,rr,mats,b,M,bands)

def box(name,pos,dims,m,b=.02,M=I):
    x,y,z=[d/2 for d in dims]
    return rings(name,[(-z,x,y),(z,x,y)],m,b,M@T(*pos),shape=[(-1,-1),(1,-1),(1,1),(-1,1)])

def disk(name,pos,r,depth,m,M=I,axis=(0,-1,0),n=12,b=.008):
    F=M@T(*pos)@Vector(axis).to_track_quat('Z','Y').to_matrix().to_4x4()
    return rings(name,[(-depth/2,r,r),(depth/2,r,r)],m,b,F,n)

def bolt(pos,r=.044,M=I,axis=(0,-1,0),m=lightgold):
    F=M@T(*pos)@Vector(axis).to_track_quat('Z','Y').to_matrix().to_4x4()
    return rings('Hammered rivet',[(-.022,r,r),(.008,r,r),(.56*r,.52*r,.52*r)],m,0,F,8)

def plate(name,outline,depth,m,b=0,M=I):
    return loft(name,[outline,[(x,y+depth,z) for x,y,z in outline]],m,b,M)

def jewel(name,outline,apex,mats,M=I,pattern=None):
    n=len(outline);v=outline+[apex];f=[(i,(i+1)%n,n) for i in range(n)];mi=pattern or [i%len(mats) for i in range(n)]
    center=tuple(sum(p[j] for p in outline)/n for j in range(3));v.append(center)
    f.extend([(i,n+1,(i+1)%n) for i in range(n)])
    return model(name,v,f,mats,mi+[0]*n,0,M)

def star(name,M,r,surf,depth=.09):
    pts=[]
    for i in range(16):
        a=pi*i/8;l=r*(1.0 if i%8==0 else .87 if i%4==0 else .60 if i%2==0 else .34)
        x,z=l*sin(a),l*cos(a)
        pts.append((x,surf(x,z)-.024,z))
    jewel(name,pts,(0,surf(0,0)-depth,0),[gold,lightgold,bronze],M,[1,0,1,0,1,0,0,2,0,1,0,1,0,1,0,1])
    plate('Sun • relief base',pts,.055,gold,0,M)

def strip(name,rows,mats,M=I,colors=None,thick=0):
    n=len(rows[0]);f=[];mi=[]
    for j in range(len(rows)-1):
        for i in range(n-1):
            a=j*n+i;f.append((a,a+1,a+n+1,a+n));mi.append(colors(j,i) if colors else 0)
    o=model(name,sum(rows,[]),f,mats,mi,0,M)
    if thick:
        mod=o.modifiers.new('Thickness','SOLIDIFY');mod.thickness=thick;mod.offset=0
    return o

# Staggered stance. Toe caps and greaves are built about each ankle.
foot=[(0,-1),(.70,-.95),(1,-.63),(1,.54),(.75,.94),(0,1),(-.75,.94),(-1,.54),(-1,-.63),(-.70,-.95)]
ridge=[(0,-1),(.60,-.79),(.93,-.43),(1,.07),(.83,.63),(.50,.90),(0,1),(-.50,.90),(-.83,.63),(-1,.07),(-.93,-.43),(-.60,-.79)]
for s in (-1,1):
    C=group('01  •  Sabatons and leg harness   '+('L' if s==1 else 'R'))
    F=T(.635*s,.115*s,0)@Z(12*s)
    rings('Boot • welt',[(.015,.36,.53,0,-.13),(.07,.405,.59,0,-.15),(.16,.405,.59,0,-.15),(.20,.38,.57,0,-.15)],[void,oxblood,slate],.012,F,bands=[0,2,1],shape=foot)
    rings('Boot • instep',[(.15,.38,.55,0,-.15),(.25,.364,.50,0,-.123),(.395,.294,.308),(.515,.245,.261)],slate,.015,F,shape=foot)
    rings('Sabatons • toe shell',[(.15,.404,.37,0,-.388),(.308,.4,.36,0,-.385,.045),(.418,.355,.232,0,-.418,.075)],[steel,silver,edge],.018,F,bands=[0,1],shape=foot)
    for i in range(2):
        rings('Sabatons • articulated lame',[(.325+.088*i,.383-.026*i,.181,0,-.355+.145*i,.059),(.419+.088*i,.373-.024*i,.181,0,-.323+.145*i,.059),(.467+.088*i,.325-.021*i,.144,0,-.272+.145*i,.059)],[blue,steel,edge],.012,F,bands=[0,1],shape=foot)
    L=F@T(0,0,.43)@Y(-s*7)
    rings('Ankle • flexible joint',[(-.07,.254,.25),(.24,.254,.26)],mail,.01,L)
    rings('Greave • fluted steel',[(.04,.30,.32),(.20,.315,.34),(.59,.377,.39),(.80,.38,.386,.0,.0,-.035)],[steel,silver,edge],.015,L,shape=ridge,bands=lambda j,i:1 if i in [0,11] else 0)
    rings('Greave • ankle brass',[(.139,.344,.36),(.215,.346,.363)],gold,.009,L,shape=ridge)
    rings('Knee • leather strap',[(.652,.395,.40),(.77,.397,.405)],oxblood,.01,L)
    rings('Knee • padded joint',[(.72,.34,.34),(.95,.35,.354),(1.10,.337,.35)],slate,.015,L)
    for d in [-1,1]:disk('Knee • hinge',(d*.352,0,.846),.131,.064,blue,L,(d,0,0))
    K=L@T(0,-.21,.855)
    pts=[(0,-.19,.309),(.277,-.118,.176),(.345,-.062,-.016),(.218,-.14,-.212),(0,-.20,-.327),(-.218,-.14,-.212),(-.345,-.062,-.016),(-.277,-.118,.176)]
    plate('Poleyn • outer band',pts,.15,blue,.022,K)
    jewel('Poleyn • kite',[(x*.94,y-.018,z*.93) for x,y,z in pts],(0,-.329,.026),[silver,steel,edge],K,[2,0,1,1,0,0,0,2])
    bolt((0,-.337,.023),.052,K)
    rings('Cuisse • thigh',[(.98,.317,.323),(1.16,.35,.36),(1.56,.394,.392),(1.84,.366,.365)],[blue,slate],.012,L,bands=[0,1,1],shape=ridge)
    rings('Cuisse • lip',[(1.06,.351,.365),(1.143,.36,.379)],steel,.012,L,shape=ridge)

C=group('02  •  Cuirass and insignia')
rings('Gambeson',[(1.97,.745,.44),(2.42,.66,.467),(3.24,.81,.484),(3.66,.91,.436),(3.91,.491,.38)],mail,.02)
rings('Fauld • flared waist',[(2.065,.933,.56),(2.23,.895,.55),(2.47,.727,.488)],[blue,slate],.018,shape=ridge,bands=[0,1])
rings('Plackart • waist guard',[(2.40,.71,.504),(2.72,.749,.537),(2.91,.83,.57,0,0,.05)],[blue,steel,edge],.015,shape=ridge,bands=[0,1])
rings('Plackart • upper lip',[(2.72,.772,.559,0,0,.063),(2.82,.811,.588,0,0,.063)],silver,.013,shape=ridge)
rings('Breastplate • medial ridge',[(2.847,.757,.56,0,0,.074),(3.038,.901,.644,0,0,.056),(3.44,1.00,.677),(3.70,.887,.532),(3.86,.63,.42)],[silver,steel,edge],.018,shape=ridge,bands=lambda j,i:1 if j==0 or i in (2,3,8,9) else 0)
B=T(0,0,3.29)
def chest(x,z):return -.687+.227*abs(x)+(.60*max(0,z-.15))+.076*max(0,-z)
for s in [-1,1]:
    for j,p in enumerate([[(.16,.062),(.37,.158),(.708,.201),(.596,.073),(.375,.038)],[(.236,-.002),(.565,.026),(.465,-.076),(.32,-.096)]]):
        plate('Insignia • pinion',[(s*x,chest(x,z)-.018,z) for x,z in p],.072,[gold,lightgold][j],.008,B)
star('Insignia • morning star',B,.342,chest,.112)

C=group('03  •  Belt and tabard')
for s in (-1,1):
    H=T(.54*s,0,2.33)@Y(-s*16)@Z(s*9)
    for j in range(2):
        h=-.386+j*.225
        rings('Tasset • lapped hip plate',[(h-.045,.478,.541,0,0,.055),(h+.039,.479,.54,0,0,.051),(h+.298-.079*j,.417,.494,0,0,.041)],[steel,blue,silver,edge],.013,H,shape=ridge,bands=[1,0 if j==1 else 2])
        bolt((s*.22,-.458,h+.144),.036,H,(.3*s,-1,0))

cols=[-1,-.82,-.41,.18,.73,1]
def tabrow(z,w,y,d):
    return [(w*t,y+q,z+d*abs(t)) for t,q in zip(cols,[.061,.014,.026,-.022,.026,.067])]
rows=[tabrow(2.41,.313,-.54,0),tabrow(2.11,.355,-.61,.004),tabrow(1.60,.357,-.635,.062),tabrow(1.485,.346,-.664,.089),tabrow(1.425,.34,-.67,.102),tabrow(1.30,.329,-.679,.122)]
strip('Tabard • folded silk',rows,[red,crimson,gold,lightgold],colors=lambda j,i:(2 if i in (0,2,4) else 3) if j==3 else int(i in (0,2,4)),thick=.038)
star('Tabard • embroidered star',T(0,-.674,1.792),.159,lambda x,z:.10*z,.036)
rings('Belt • leather',[(2.306,.814,.56),(2.35,.818,.569),(2.527,.749,.548),(2.56,.738,.54)],[hide,oxblood],.012,n=16,bands=[1,0,1])
for s in (-1,1):
    for a in [32,68,106,146]:
        F=T(s*.779*sin(rad(a)),-.545*cos(rad(a)),2.439)@Z(s*a)
        box('Belt • keeper',(0,0,0),(.091,.09,.265),bronze if a==32 else oxblood,.012,F)
        bolt((0,-.047,0),.032,F)
box('Buckle • gilt frame',(0,-.58,2.429),(.49,.123,.333),gold,.042)
box('Buckle • recess',(0,-.65,2.429),(.337,.045,.198),oxblood,.018)
box('Buckle • tongue',(.077,-.689,2.43),(.23,.052,.057),lightgold,.012)

# Folded scarf and the two streaming ends behind the far shoulder.
C=group('04  •  Scarf')
rings('Neck seal',[(3.75,.484,.44),(4.29,.52,.45)],slate,.015)
rings('Scarf • wrapped collar',[(3.812,.614,.523,0,0,.084),(3.927,.789,.628,0,0,.094),(4.064,.757,.584),(4.214,.662,.54)],[red,crimson,wine],.014,n=14,bands=[1,0,2])
rings('Scarf • turned fold',[(3.94,.793,.635,0,0,.063),(4.036,.818,.655,0,0,.048),(4.154,.745,.61)],[red,scarlet,crimson],.012,T(0,0,4)@Y(-6)@T(0,0,-4),14,bands=[0,2])
for j in [0,1]:
    path=[(-.50,.27,4.07,.15),(-.97,.45,3.96,.22),(-1.44,.48,3.99,.215),(-1.9,.40,4.16,.175),(-2.28,.32,4.20,.108),(-2.68,.22,4.08,.004)] if not j else [(-.75,.46,4,.15),(-1.39,.55,3.83,.154),(-1.91,.48,3.82,.157),(-2.40,.33,3.68,.002)]
    strip('Scarf • windswept ends',[[(x,y,z-h),(x,y-.54*h,z+.16*h),(x,y,z+h)] for x,y,z,h in path],[red,crimson,scarlet,wine],colors=lambda k,i:(1 if i==0 else 0) if not j else (3 if i==0 else 1),thick=.027)

for s in [-1,1]:
    C=group('05  •  Arm harness   '+('L' if s==1 else 'R'))
    A=T(s*1.14,0,3.59)@Y(-s*17)@X(-6)
    rings('Sleeve • padded', [(-.92,.285,.27),(-.45,.322,.327),(.0,.408,.403),(.149,.36,.363)],mail,.012,A)
    rings('Rerebrace', [(-.654,.34,.359),(-.532,.358,.374),(-.243,.38,.39)],[blue,steel],.012,A,bands=[0,1])
    rings('Rerebrace • lower trim',[(-.674,.351,.371),(-.613,.356,.372)],slate,.009,A)
    rings('Spaulder • lower lame',[(-.469,.477,.472),(-.38,.492,.501),(-.19,.458,.46)],[blue,steel,edge],.012,A,bands=[0,1])
    rings('Pauldron • rolled gilt border',[(-.316,.567,.577),(-.275,.605,.602),(-.203,.613,.61),(-.159,.589,.593)],[gold,bronze,lightgold],.009,A,bands=[1,0,2])
    rings('Pauldron • domed shell',[(-.176,.597,.60),(.066,.561,.555),(.282,.408,.416),(.364,.228,.224)],[silver,steel,edge],.017,A,bands=[1,0,0])
    for a in [-60,0,60]:
        bolt((.581*sin(rad(a)),-.581*cos(rad(a)),-.077),.046,A,(sin(rad(a)),-cos(rad(a)),.15))
    E=A@T(0,0,-.767)
    rings('Elbow • rondel',[(-.195,.244,.268),(-.093,.331,.336),(.086,.343,.341),(.206,.293,.306)],slate,.012,E)
    disk('Couter',(s*.303,0,0),.232,.115,steel,E,(s,0,0),8,.016)
    bolt((s*.366,0,0),.084,E,(s,0,0),gold)
    G=T(s*1.365,-.073,2.855)@X(-26 if s>0 else -32)@Y(s*4)@Z(s*11)
    rings('Vambrace • fluted shell',[(-.644,.263,.245),(-.452,.321,.30),(-.153,.377,.382),(-.066,.344,.346)],[silver,steel,blue,edge],.015,G,shape=ridge,bands=lambda j,i:2 if j==2 else 0 if i in (0,11,1,10) else 1)
    rings('Vambrace • rolled cuff',[(-.217,.383,.38),(-.136,.393,.396),(-.096,.361,.371)],[blue,steel],.009,G,shape=ridge,bands=[0,1])
    rings('Gauntlet • brass cuff',[(-.683,.305,.291),(-.584,.308,.302)],gold,.012,G)
    P=G@T(0,0,-.621)@X(19)@Z(s*9)
    rings('Gauntlet • palm',[(-.50,.23,.245),(-.398,.291,.284),(-.18,.292,.282),(-.006,.231,.219)],mail,.015,P,n=10)
    rings('Gauntlet • metacarpal plate',[(-.32,.286,.313,s*.04,0,.032),(-.208,.314,.323,s*.03),(-.05,.285,.272,s*.018)],[blue,steel,edge],.015,P,n=10,bands=[0,1])
    for k in range(4):
        dy=-.233+.152*k
        Q=P@T(s*(.094-.024*abs(k-1.5)),dy,-.392+.037*abs(k-1))@Y(s*12)
        box('Gauntlet • knuckle',(0,0,0),(.358,.158,.229),blue,.045,Q)
        box('Gauntlet • curled finger',(-s*.112,0,-.091),(.262,.149,.135),slate,.033,Q)
    box('Gauntlet • thumb',(-s*.189,-.204,-.268),(.213,.238,.318),slate,.067,P@Y(s*8))
    box('Gauntlet • thumb plate',(-s*.179,-.246,-.24),(.218,.18,.196),steel,.048,P@Y(s*8))

# The helm turns independently of the body. The visor panels have open vents.
C=group('06  •  Great helm')
H=T(0,-.046,4.958)@Z(6)@X(2)
rings('Helm • skull',[(-.845,.709,.651,0,.09),(-.675,.932,.799,0,.048),(-.13,1.02,.927,0,.016),(.182,1.015,.935),(.428,.939,.876),(.65,.76,.709),(.834,.465,.443),(.887,.19,.21)],[steel,silver,blue,edge],.012,H,16,bands=[2,2,0,1,1,1,0])
rings('Helm • nape rim',[(-.826,.785,.741,0,.072),(-.738,.93,.823,0,.059),(-.67,.964,.846,0,.052)],[blue,steel],.011,H,16,bands=[0,1])
# Cross-sections from the central ridge to a temple.
def mirror(half):return [(-x,y,z) for x,y,z in half[:0:-1]]+half
brow=[(0,-1.122,.095),(.423,-1.021,.168),(.777,-.81,.243),(.967,-.491,.267),(1.047,-.128,.224)]
upper=[(.939*sin(pi*i/8),-.876*cos(pi*i/8),.428) for i in range(5)]
lip=[(0,-1.168,-.087),(.415,-1.024,-.045),(.75,-.824,.024),(.995,-.471,.092),(1.056,-.122,.108)]
chin=[(0,-.946,-.918),(.357,-.858,-.881),(.695,-.661,-.773),(.898,-.369,-.625),(.976,-.07,-.513)]
def shift(line,dy,dz):return [(x,y+dy,z+dz) for x,y,z in line]
def tween(line1,line2,t):return [lerp(a,b,t) for a,b in zip(line1,line2)]
# Deep black eye slit, enclosed under a broad angular overhang.
def inset(line,dz):return [(x*.953,y*.94,z+dz) for x,y,z in mirror(line)]
strip('Sight • dark recess',[inset(brow,.035),inset(lip,-.052)],void,H,thick=.046)
strip('Brow • angled peak',[mirror(upper),shift(mirror(brow),.002,.068),mirror(brow),shift(mirror(brow),.114,.02)],[silver,gold,bronze],H,lambda j,i:j,.042)
for s in [-1,1]:
    def panel(u,t):
        j=min(int(u),3);x,y,z=lerp(lerp(chin[j],chin[j+1],u-j),lerp(lip[j],lip[j+1],u-j),t)
        return (s*x,y,z)
    vs=[];fs=[];mi=[]
    cuts=[(.254,.422),(.652,.82),(1.079,1.269),(1.517,1.707)]
    us=sorted([0,1,2,3,4]+[v for pair in cuts for v in pair]);ts=[0,.237,.767,1]
    for u in us:
        for t in ts:vs.append(panel(u,t))
    for i,u in enumerate(us[:-1]):
        for j in range(3):
            if j==1 and any(abs(u-v[0])<.001 for v in cuts):continue
            a=i*4+j;fs.append((a,a+1,a+5,a+4));mi.append(0 if u<2 else 1)
    o=model('Visor • pierced cheek',vs,fs,[silver,steel,blue],mi,0,H)
    mod=o.modifiers.new('Visor wall','SOLIDIFY');mod.thickness=.042;mod.offset=0;mod.material_offset_rim=2
    mod=o.modifiers.new('Vent bevel','BEVEL');mod.width=.006;mod.segments=1
    strip('Visor • shadow behind vents',[[tuple(Vector(panel(u,t))+Vector((-.023*s,.042,0))) for u in (0,1,2,3)] for t in (.075,.91)],void,H,thick=.025)
    strip('Visor • cheek return',[[panel(4,t),tuple(Vector(panel(4,t))+Vector((-.122*s,.081,0)))] for t in ts],blue,H,thick=.036)
    strip('Helm • temple return',[[(s*x,y,z),(s*(x-.119),y+.063,z)] for x,y,z in [upper[-1],brow[-1],lip[-1]]],steel,H,thick=.028)
    bolt(tuple(Vector(panel(2.44,.345))+Vector((.018*s,-.02,0))),.047,H,(.82*s,-.57,0))
    for r,h,x,m in [(.262,.103,1.026,slate),(.212,.105,1.086,gold),(.153,.077,1.133,bronze),(.112,.076,1.168,lightgold)]:
        disk('Visor • pivot',(s*x,-.185,.067),r,h,m,H,(s,0,0),12,.012)
strip('Visor • cutting edge',[shift(mirror(lip),-.026,-.032),shift(mirror(lip),-.031,.006),shift(mirror(lip),.089,-.01)],[edge,blue],H,lambda j,i:j,.024)
strip('Helm • chin edging',[shift(mirror(tween(chin,lip,.087)),-.025,0),shift(mirror(chin),-.023,0),shift(mirror(chin),.076,.012)],[blue,slate],H,lambda j,i:j,.029)
# Brass comb and the keystone over the eyes.
comb=[(-1.117,.161,.092),(-.896,.44,.081),(-.725,.672,.073),(-.455,.844,.068),(-.176,.905,.068),(.259,.899,.074),(.483,.831,.072),(.754,.633,.071),(.884,.405,.062),(.938,.187,.048)]
strip('Helm • gilt comb',[[(-w,y,z),(0,y-.022,z+.019),(w,y,z)] for y,z,w in comb],[lightgold,gold],H,lambda j,i:i,.035)
jewel('Brow • keystone',[(0,-.945,.455),(.152,-1.063,.233),(0,-1.155,.037),(-.152,-1.063,.233)],(0,-1.194,.245),[gold,lightgold],H,[1,0,1,0])

C=group('07  •  Horsehair crest')
S=H@T(0,.06,.848)@X(-9)
rings('Crest • socket',[(0,.235,.235),(.091,.254,.254),(.157,.172,.172),(.281,.174,.174),(.304,.219,.219),(.369,.22,.22)],[gold,lightgold,bronze],.011,S,12,bands=[0,1,2,0,1])
# Swept sections are normal to the plume spine. Each lock has a raised center.
D=Vector((-.73,.684,0)).normalized();W=Vector((D.y,-D.x,0));up=Vector((0,0,1))
def lock(name,path,spread,palette):
    rr=[]
    for i,(u,h,w,r) in enumerate(path):
        a=path[max(0,i-1)];c=path[min(len(path)-1,i+1)]
        tangent=(D*(c[0]-a[0])+up*(c[1]-a[1])).normalized();normal=W.cross(tangent)
        center=D*u+up*h+W*spread*(u+.1)
        rr.append([tuple(center+W*x*w+normal*y*r) for x,y in ellipse(10)])
    loft(name,rr,palette,0,S,lambda j,i:[0,0,1,1,2,2,2,1,0,0][i])
lock('Panache • central sweep',[(0,.27,.128,.129),(.012,.513,.241,.182),(.175,.756,.307,.245),(.453,.893,.349,.276),(.783,.905,.30,.244),(1.081,.79,.266,.213),(1.331,.535,.203,.178),(1.498,.197,.132,.101),(1.624,-.027,.021,.012)],0,[scarlet,red,crimson])
lock('Panache • near lock',[(0,.322,.104,.131),(.082,.565,.177,.15),(.366,.732,.2,.193),(.711,.708,.172,.172),(1.066,.512,.118,.14),(1.363,.153,.016,.011)],-.24,[red,crimson,wine])
lock('Panache • upper flick',[(.103,.515,.148,.126),(.339,.785,.204,.173),(.732,.903,.209,.193),(1.083,.848,.184,.148),(1.377,.664,.132,.102),(1.688,.37,.009,.012)],.116,[scarlet,red,crimson])

C=group('08  •  Heater shield')
# Back mounted with the inner surface toward the wearer. Local -Y faces out.
U=T(.176,.873,2.87)@Y(12)@X(-4)@Z(180)
outline=[(0,1.364),(.80,1.285),(1.535,1.042),(1.515,.316),(1.378,-.308),(1.07,-.91),(.599,-1.382),(0,-1.834),(-.599,-1.382),(-1.07,-.91),(-1.378,-.308),(-1.515,.316),(-1.535,1.042),(-.80,1.285)]
def field(x,z):return -.367+.174*abs(x)+.041*abs(z)
def border(k,dep):return [(k*x,field(k*x,k*z)+dep,k*z) for x,z in outline]
loft('Shield • perimeter and binding',[border(.975,.23),border(1,.187),border(1,-.033),border(.98,-.084),border(.896,-.084),border(.873,-.046),border(.873,.025),border(.975,.23)],[bronze,slate,gold,lightgold],0,U,[0,1,2,2,3,0,1],False)
def shieldfield(name,k,d,mats,idx):
    ring=border(k,d);n=len(ring)
    model(name,ring+[(0,field(0,0)+d,0)],[(i,(i+1)%n,n) for i in range(n)],mats,idx,0,U)
shieldfield('Shield • enamel',.89,0,[enamel,redshade],[0]*7+[1]*7)
shieldfield('Shield • inner hide',.98,.217,[oxblood,hide],[0]*14)
for k,d,w,m in [(.879,-.035,.039,slate),(.814,-.012,.015,gold),(.790,-.01,.006,lightgold),(.904,.223,.03,bronze)]:
    loft('Shield • inlay',[border(k,d),border(k-w,d)],m,0,U,caps=False)
for x,z in outline:
    x*=.938;z*=.938
    bolt((x,field(x,z)-.086,z),.045,U,(0,-1,0),lightgold)
    bolt((x,field(x,z)+.223,z),.047,U,(0,1,0),gold)
for s in [-1,1]:
    for j,pts in enumerate([[(.253,.28),(.556,.557),(1.089,.678),(1.021,.446),(.597,.317)],[(.481,.20),(.974,.337),(.903,.153),(.625,.098)],[(.291,-.306),(.791,-.36),(.602,-.59),(.456,-.552)],[(.174,-.448),(.527,-.705),(.29,-.954)]]):
        plate('Shield • rays',[(s*x,field(x,z)-.026,z) for x,z in pts],.042,lightgold if j%2==0 else gold,.006,U)
    for z in [.601,-.642]:
        disk('Mount • anchor',(s*.478,field(.478,z)+.23,z),.157,.134,bronze,U,(0,1,0))
        box('Mount • spacer',(s*.478,.114,z),(.21,.462,.157),oxblood,.024,U)
    box('Shield • carrying strap',(s*.478,.24,0),(.159,.094,1.297),hide,.023,U)
star('Shield • solar crest',U,.931,field,.174)
disk('Shield • central boss',(0,-.547,0),.19,.066,bronze,U)
disk('Shield • gold fillet',(0,-.591,0),.162,.055,lightgold,U)
jewel('Shield • garnet',[(.13*sin(i*pi/4),-.622,.13*cos(i*pi/4)) for i in range(8)],(0,-.71,0),[redshade,scarlet,enamel],U,[2,0,0,2,2,1,1,2])

C=group('09  •  Studio')
world=bpy.data.worlds.new('Silver sky');scene.world=world;world.use_nodes=True
bg=world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.42,.53,.72,1);bg.inputs[1].default_value=.48

def aim(obj,at):obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,pos,power,size,col,at=(0,0,3.3)):
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=col
    o=bpy.data.objects.new(name,l);C.objects.link(o);o.location=pos;aim(o,at)

lamp('Key • softbox',(-4,-6,10),1020,5.0,(1,.88,.74))
lamp('Fill • sky',(5,-4,6),680,4.0,(.70,.84,1))
lamp('Contour • high',(1.5,4,9),1290,3.5,(1,.83,.62))
lamp('Contour • blue',(-5,2,5),580,3.0,(.58,.70,1))
cam=bpy.data.cameras.new('Portrait');cam.type='ORTHO';cam.ortho_scale=8.25
o=bpy.data.objects.new('Portrait',cam);C.objects.link(o);scene.camera=o
o.location=(7.8,-17,7.48);aim(o,(-.104,0,3.455))
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_percentage=100;scene.render.resolution_x=900;scene.render.resolution_y=1080
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.filepath='//preview.png'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_location=(0,0,3.5)
        area.spaces.active.region_3d.view_distance=10.5
        area.spaces.active.region_3d.view_rotation=o.rotation_euler.to_quaternion()
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('final.blend'))
