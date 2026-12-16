"""Canyon • a little two-tone trail pickup. Run with Blender in background mode."""
import bpy, bmesh, os
from math import sin, cos, pi
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
out = os.path.dirname(os.path.abspath(__file__))
truck = bpy.data.collections.new('CANYON   /   4×4')
scene.collection.children.link(truck)

def rgb(hexcode):
    def linear(v):
        return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return tuple(linear(int(hexcode[i:i+2],16)/255.) for i in (0,2,4))+(1.,)

def material(label, color, metal=0., rough=.42, glow=0.):
    m=bpy.data.materials.new(label)
    m.diffuse_color=rgb(color)
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=rgb(color)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    if glow:
        shader.inputs['Emission Color'].default_value=rgb(color)
        shader.inputs['Emission Strength'].default_value=glow
    if metal==.18:
        shader.inputs['Coat Weight'].default_value=.23
        shader.inputs['Coat Roughness'].default_value=.28
    return m

paint=material('01   /   Satsuma enamel','F55321',.18,.31)
red=material('02   /   Ember','C63718',.16,.37)
crease=material('03   /   Panel gaps','541F1C',.08)
cream=material('04   /   Vanilla enamel','FFF1CB',.18,.3)
ivory=material('05   /   Ivory vinyl','FFF2C7',.04)
gold=material('06   /   Marigold vinyl','FFBC31',.06)
steel=material('07   /   Satin nickel','BECAD0',.65,.29)
chrome=material('08   /   Brightwork','EFF3EF',.78,.2)
alloy=material('09   /   Pewter','687782',.58,.35)
trim=material('10   /   Graphite','303945',.18,.42)
black=material('11   /   Gaskets','141C27',.03,.5)
shadow=material('12   /   Deep recesses','090F19',0,.75)
liner=material('13   /   Bed liner','34414C',.05,.69)
rubber=material('14   /   Tire walls','202531',0,.68)
tread=material('15   /   Tread','292F39',0,.71)
lamp=material('16   /   Headlamps','FFEBB7',.13,.2,.65)
bright=material('17   /   Lens highlights','FFFAE0',.12,.16,.85)
amber=material('18   /   Indicators','FF920C',.13,.22,.24)
stop=material('19   /   Stop lamps','CE1127',.16,.2,.26)
reflector=material('20   /   Reflectors','F73324',.12,.26,.27)
glass=material('21   /   Smoked blue glass','234059',.32,.21)
# A simple sky tint anchored to the vehicle, including two bands of light.
nt=glass.node_tree
tex=nt.nodes.new('ShaderNodeTexCoord'); tex.location=(-850,180)
sep=nt.nodes.new('ShaderNodeSeparateXYZ'); sep.location=(-650,180)
nt.links.new(tex.outputs['Generated'],sep.inputs[0])
mathnode=nt.nodes.new('ShaderNodeMath'); mathnode.operation='MULTIPLY_ADD'; mathnode.location=(-470,180)
nt.links.new(sep.outputs['X'],mathnode.inputs[0]); mathnode.inputs[1].default_value=-.23
nt.links.new(sep.outputs['Z'],mathnode.inputs[2])
ramp=nt.nodes.new('ShaderNodeValToRGB'); ramp.location=(-260,180)
nt.links.new(mathnode.outputs[0],ramp.inputs[0]); cr=ramp.color_ramp
cr.elements.remove(cr.elements[1]); cr.elements[0].color=rgb('112235')
for t,c in [(.27,'1C354C'),(.285,'2A5066'),(.64,'426D84'),(1.,'7492A2')]:
    cr.elements.new(t).color=rgb(c)
nt.links.new(ramp.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])

# Each assembly is batched into one mesh. Rings follow a cross section in
# one of the three principal planes, or a custom plane for the glazing.
verts=[]; faces=[]; mats=[]
def solid(points,polys,mat):
    off=len(verts)
    verts.extend(points)
    for i,p in enumerate(polys):
        faces.append(tuple(off+j for j in p))
        mats.append(mat[i] if isinstance(mat,list) else mat)

def finish(name,origin=(0,0,0)):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([Vector(p)-Vector(origin) for p in verts],[],faces)
    palette=list(dict.fromkeys(mats))
    for m in palette: mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',[palette.index(m) for m in mats])
    bm=bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh); bm.free(); mesh.update()
    obj=bpy.data.objects.new(name,mesh); truck.objects.link(obj); obj.location=origin
    verts.clear(); faces.clear(); mats.clear()
    return obj

def loft(rings,mat,loop=False,edge_materials=None):
    n=len(rings[0]); f=[]; m=[]
    for i in range(len(rings) if loop else len(rings)-1):
        a=n*i; b=n*((i+1)%len(rings))
        for j in range(n):
            k=(j+1)%n
            f.append((a+j,a+k,b+k,b+j))
            band=mat[i] if isinstance(mat,list) else mat
            m.append(edge_materials[j] if edge_materials else band)
    if not loop:
        f.extend([tuple(reversed(range(n))),tuple(range(b,b+n))])
        m.extend([mat[-2],mat[-1]] if isinstance(mat,list) else [mat,mat])
    solid([p for ring in rings for p in ring],f,m)

def extrusion(p,d,mat):
    loft([p,[Vector(v)+Vector(d) for v in p]],mat)

def side(p,y0,y1,mat):
    extrusion([(x,y0,z) for x,z in p],(0,y1-y0,0),mat)

def rect(a,b,w,h,c=0):
    l=a-w/2; r=a+w/2; d=b-h/2; u=b+h/2
    if c<=0: return [(l,d),(r,d),(r,u),(l,u)]
    c=min(c,w*.499,h*.499)
    return [(l+c,d),(r-c,d),(r,d+c),(r,u-c),(r-c,u),(l+c,u),(l,u-c),(l,d+c)]

def section(axis,t,p):
    if axis=='Z': return [(a,b,t) for a,b in p]
    if axis=='Y': return [(a,t,b) for a,b in p]
    return [(t,a,b) for a,b in p]

def box(center,dims,mat,c=0,bevel=0,axis='Z'):
    i='XYZ'.index(axis); j,k=[v for v in range(3) if v!=i]
    a,b,t=[center[q] for q in (j,k,i)]
    w,h,dep=[dims[q] for q in (j,k,i)]
    v=min(bevel,w*.45,h*.45,dep*.45)
    rings=[]
    for d,e in ([(-dep/2,v),(v-dep/2,0),(dep/2-v,0),(dep/2,v)] if v else [(-dep/2,0),(dep/2,0)]):
        rings.append(section(axis,t+d,rect(a,b,w-2*e,h-2*e,max(c-e*.58,c*.25))))
    loft(rings,mat)

def roundpart(axis,a,b,profile,mat,n=16,loop=False,phase=.5):
    rings=[]
    for pos,r in profile:
        rings.append(section(axis,pos,[(a+r*cos((i+phase)*2*pi/n),b+r*sin((i+phase)*2*pi/n)) for i in range(n)]))
    loft(rings,mat,loop)

def rod(a,b,r,mat,n=8):
    a,b=Vector(a),Vector(b); w=(b-a).normalized()
    u=w.orthogonal().normalized()*r; v=w.cross(u)
    loft([[p+cos(i*2*pi/n)*u+sin(i*2*pi/n)*v for i in range(n)] for p in (a,b)],mat)

def line(points,r,mat,n=6):
    for a,b in zip(points,points[1:]): rod(a,b,r,mat,n)

axles=(-1.74,1.68)
hub=.572
# Frame rails, live axles, springs, running boards and mud guards
for s in (-1,1):
    box((0,s*.597,.534),(5.28,.151,.215),black,.035,.018)
    box((-.036,s*1.064,.512),(1.70,.216,.085),trim,.06,.017)
    box((-.036,s*1.17,.516),(1.57,.016,.034),steel,.008,axis='Y')
    for x in (-.65,.59):
        box((x,s*.85,.525),(.102,.53,.09),black,.012)
    for x in axles:
        side([(x-.7,.59),(x-.7,.636),(x,.49),(x+.7,.636),(x+.7,.59),(x,.441)],s*.535,s*.63,alloy)
        side([(x+.59,.665),(x+.639,.665),(x+.718,.232),(x+.67,.232)],s*.817,s*1.139,rubber)
for x in axles:
    roundpart('Y',x,hub,[(-.99,.09),(.99,.09)],trim,10)
    roundpart('Y',x,hub,[(-.215,.092),(-.125,.167),(.125,.167),(.215,.092)],black,10)
    box((x,0,.789),(1.35,1.384,.516),shadow,.045,.045)
box((0,0,.695),(5.21,1.323,.274),trim,.065,.03)
box((-.27,0,.48),(1.184,1.16,.15),black,.034,.035)
rod((1.96,-.52,.456),(2.66,-.52,.399),.074,alloy,10)
roundpart('X',-.52,.398,[(2.61,.08),(2.731,.08),(2.732,.062),(2.608,.062)],steel,10,True)
finish('01   /   Ladder frame & suspension')

# Twenty-sided balloon tires with alternating shoulder blocks and steel wheels.
for axle,x in enumerate(axles):
    for s in (-1,1):
        y=.963
        def wheel(pro,m,n=20,loop=False):
            roundpart('Y',x,hub,[(s*(y+t),r) for t,r in pro],m,n,loop)
        wheel([(-.194,.30),(-.214,.449),(-.184,.506),(-.134,.546),(.134,.546),(.184,.506),(.214,.449),(.214,.36),(.194,.30)],rubber,20,True)
        wheel([(.213,.389),(.22,.407),(.213,.424)],tread,20,True)
        for i in range(20):
            for d in (-1,1):
                a=(i+(.29 if d<0 else .0))*pi/10
                def block(angle):
                    points=[]
                    for t,r in [(.004,.53),(.004,.572),(.141,.572),(.198,.52),(.198,.474)]:
                        th=angle+.045*(t/.198)
                        points.append((x+r*sin(th),s*(y+t*d),hub+r*cos(th)))
                    return points
                loft([block(a-.126),block(a+.126)],tread)
        wheel([(-.193,.309),(.198,.309),(.22,.322),(.234,.316),(.234,.286),(.214,.274),(.147,.266),(.147,.185),(.19,.13)],
              [alloy,alloy,chrome,cream,cream,cream,cream,cream,black,cream],16)
        for i in range(8):
            a=i*pi/4
            u,v=x+.215*sin(a),hub+.215*cos(a)
            roundpart('Y',u,v,[(s*(y+.146),.037),(s*(y+.153),.034)], [alloy,trim,black],6)
        wheel([(.178,.119),(.207,.119),(.221,.105),(.226,.085)],steel,12)
        wheel([(.223,.084),(.245,.084),(.26,.069)],trim,12)
        wheel([(.258,.049),(.263,.049)],chrome,12)
        for i in range(6):
            a=i*pi/3
            roundpart('Y',x+.145*sin(a),hub+.145*cos(a),[(s*(y+.168),.021),(s*(y+.208),.021)],chrome,6)
        finish('02   /   Wheel   '+('F' if axle==0 else 'R')+('L' if s<0 else 'R'),(x,s*y,hub))

# Outer skins. Openings are drawn directly in the panel outline.
base=.59; belt=1.43
front=-2.67; rear=2.67; endcab=.54; bed=.574

def arch(x,r):
    return [(x-r*cos(i*pi/8),base+r*sin(i*pi/8)) for i in range(9)]
for s in (-1,1):
    for i,x in enumerate(axles):
        start,stopx=(front+.074,endcab) if not i else (bed,rear-.074)
        contour=[(start,base)]+arch(x,.659)+[(stopx,base),(stopx,belt),(start,belt)]
        side(contour,s*(.674 if not i else .895),s*1.06,paint)
        for a,b in [(start,x-.659),(x+.659,stopx)]:
            loft([[(a,s*1.06,.591),(a,s*1.013,.533),(a,s*.91,.533),(a,s*.91,.591)],
                  [(b,s*1.06,.591),(b,s*1.013,.533),(b,s*.91,.533),(b,s*.91,.591)]],red)
        stations=[(.665,.69),(.665,1.046),(.724,1.059),(.703,1.126),(.69,1.174),(.671,1.199),(.636,1.199),(.62,1.174),(.62,1.052),(.62,.69)]
        # Sweep the stepped flare section around the opening.
        flare=[[(u,s*y,v) for (r,y) in stations for u,v in [arch(x,r)[j]]] for j in range(9)]
        loft(flare,black,edge_materials=[shadow,paint,paint,trim,trim,trim,black,black,shadow,shadow])
        # Faceted belt rail
        loft([section('X',a,[(s*y,z) for y,z in [(.908,1.428),(1.06,1.43),(1.047,1.478),(1.003,1.526),(.908,1.526)]]) for a in (start,stopx)],paint)
    # Wrap the rear corners underneath the lights.
    loft([section('Z',z,[(rear-.026,s*.896),(rear-.001,s*w),(rear-.074,s*u),(rear-.074,s*.896)])
          for z,w,u in [(.59,.986,1.06),(1.43,.986,1.06),(1.478,.975,1.047),(1.526,.954,1.003)]],paint)
# Single continuous front face with turned corners.
loft([section('Z',z,[(front,-w),(front,w),(front+.074,u),(front+.074,-u)])
      for z,w,u in [(.59,.986,1.06),(1.43,.986,1.06),(1.478,.978,1.047),(1.526,.955,1.003)]],paint)
box(((front+.074+endcab)/2,0,1.361),(endcab-front-.074,1.942,.330),paint)
box((front+.141,0,.899),(.134,1.965,.618),paint)
box((-.285,0,.917),(1.65,1.956,.655),paint)
box((.556,0,1.028),(.06,2.052,.911),crease)
finish('03   /   Coachwork & arch flares')

# Stamped cargo box. The wheel tubs follow the arches into the lined floor.
box((1.6,0,.993),(2.02,1.345,.195),red)
deck=[(.646,-.91),(1.12,-.91),(1.12,-.672),(2.24,-.672),(2.24,-.91),(2.54,-.91)]
deck += [(x,-y) for x,y in reversed(deck)]
extrusion(section('Z',1.076,deck),(0,0,.038),liner)
for x,length in [(.808,.348),(2.442,.21)]:
    box((x,0,.858),(length,1.812,.47),paint)
box((.629,0,1.045),(.11,1.868,.961),paint)
box((.691,0,1.308),(.024,1.81,.416),liner)
box((.633,0,1.526),(.126,1.934,.028),trim,.012,.006)
for i in range(-6,7):
    box((1.608,i*.132,1.119),(1.716,.06,.03),liner,0,.009)
for s in (-1,1):
    box((1.625,s*.903,1.301),(1.865,.044,.419),liner)
    side([(1.091,1.094),(1.235,1.244),(1.417,1.311),(1.943,1.311),(2.125,1.244),(2.269,1.094)],s*.66,s*.912,liner)
    box((1.615,s*.947,1.532),(2.087,.151,.039),trim,.026,.009)
    for x in (.786,2.445):
        box((x,s*.951,1.551),(.118,.064,.008),black,.008)
    box((2.598,s*.841,1.054),(.142,.25,.926),paint,.01,.005)
box((2.59,0,1.034),(.16,1.624,.98),paint,.01,.009)
box((2.506,0,1.313),(.018,1.776,.404),liner)
box((2.59,0,1.527),(.17,1.8,.037),trim,.012,.006)
finish('04   /   Cargo box • ribbed floor & tubs')

# Hood and cab share a shoulder line.
loft([section('Z',1.525,rect(-1.868,0,1.579,1.938,.051)),
      [(-2.61,-.918,1.567),(-1.156,-.918,1.616),(-1.111,-.872,1.616),(-1.111,.872,1.616),(-1.156,.918,1.616),(-2.61,.918,1.567),(-2.641,.884,1.567),(-2.641,-.884,1.567)]],paint)
loft([[(-2.493,-.508,1.561),(-1.197,-.633,1.606),(-1.197,.633,1.606),(-2.493,.508,1.561)],
      [(-2.378,-.449,1.595),(-1.223,-.56,1.655),(-1.223,.56,1.655),(-2.378,.449,1.595)]],paint)
for s in (-1,1):
    box((-1.891,s*.971,1.526),(1.44,.011,.006),crease)
    for i in range(6):
        box((-1.29-i*.044,s*.726,1.61-i*.0015),(.022,.177,.015),red,.005)

def cabring(z):
    t=(z-1.526)/.819
    x0=-1.202+.494*t; x1=.54-.061*t; w=1.003-.117*t
    return section('Z',z,rect((x0+x1)/2,0,x1-x0,2*w,.074))
loft([cabring(1.526),cabring(2.345)],paint)
# Rolled drip edge and pressed ivory roof
loft([section('Z',z,rect(x,0,length,w,c)) for z,x,length,w,c in [
    (2.31,-.123,1.246,1.834,.075),(2.332,-.123,1.302,1.896,.087),
    (2.363,-.123,1.302,1.896,.087),(2.425,-.114,1.176,1.782,.12),
    (2.441,-.105,1.043,1.609,.146)]],cream)
finish('05   /   Single cab, hood & hardtop')

# Flush window laminates with a narrow nickel reveal and rubber seals.
def pane(poly,project,amounts,materials):
    ux=sum(p[0] for p in poly)/len(poly); uy=sum(p[1] for p in poly)/len(poly)
    rings=[]
    for dx,dy,t in amounts:
        rings.append([project(ux+(x-ux)*dx,uy+(y-uy)*dy,t) for x,y in poly])
    loft(rings,materials+[black,glass])

def sideglass(x,z,t):
    return (x,s*(1.003-(z-1.526)*.117/.819+t),z)
def windshield(y,z,t):
    return (-1.202+(z-1.526)*.494/.819-t,y,z)
def backglass(y,z,t):
    return (.54-(z-1.526)*.061/.819+t,y,z)
for s in (-1,1):
    pane([(-1.008,1.586),(.273,1.586),(.326,1.638),(.291,2.191),(.232,2.25),(-.614,2.25),(-.681,2.208),(-1.008,1.669)],
          sideglass,[(1,1,-.003),(1,1,.01),(.988,.975,.018),(.942,.898,.02),(.929,.874,.011)], [crease,steel,black,trim])
    extrusion([sideglass(x,z,.013) for x,z in [(-.751,1.623),(-.719,1.623),(-.528,2.225),(-.559,2.225)]],(0,s*.01,0),trim)
    extrusion([sideglass(x,z,.015) for x,z in [(-1.006,1.603),(-.783,1.603),(-.927,1.796),(-1.006,1.675)]],(0,s*.012,0),black)
    box((-.354,s*.999,1.58),(1.314,.036,.031),steel,.008,.005,'Y')
pane([(-.833,1.621),(.833,1.621),(.868,1.667),(.785,2.232),(.74,2.274),(-.74,2.274),(-.785,2.232),(-.868,1.667)],windshield,
     [(1,1,-.003),(1,1,.012),(.987,.965,.019),(.95,.885,.019),(.943,.87,.013)],[crease,steel,black,trim])
pane(rect(0,1.938,1.57,.56,.062),backglass,[(1,1,-.003),(1,1,.011),(.952,.88,.019),(.941,.857,.014)],[crease,black,trim])
for y in (-.267,.267):
    rod(backglass(y,1.691,.021),backglass(y,2.183,.021),.014,trim)
finish('06   /   Glazing, vent windows & seals')

# Two-tone side sweeps. Clip the artwork at the cab gap and the door shut.
def crop(poly,bound,d):
    pts=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[0]-bound)*d>=0: pts.append(a)
        if (a[0]-bound)*(b[0]-bound)<0:
            pts.append((bound,a[1]+(b[1]-a[1])*(bound-a[0])/(b[0]-a[0])))
    return pts

def stripe(u):
    return [(-.921,.738+u*.17),(.008-u*.073,.738+u*.17),(.681-u*.073,1.294+u*.126),(2.595,1.294+u*.126)]
for s in (-1,1):
    for l,r,m in [(0,.333,gold),(.4,1,ivory)]:
        art=stripe(l)+stripe(r)[::-1]
        for a,b in [(-1,.343),(.359,.539),(.575,2.61)]:
            side(crop(crop(art,a,1),b,-1),s*1.059,s*1.062,m)
    # Fine panel reveals and rocker
    outline=[(-.964,1.43),(-.964,.756),(-.906,.661),(.288,.661),(.351,.724),(.351,1.43)]
    line([(x,s*1.06,z) for x,z in outline],.0085,crease)
    for x0,x1 in ((-.964,-1.066),(.351,.382)):
        line([(x0,s*1.06,1.43),((x0+x1)/2,s*1.047,1.478),(x1,s*1.003,1.526)],.008,crease)
    line([sideglass(x,z,.002) for x,z in [(-1.066,1.526),(-1.066,1.647),(-.716,2.237),(-.634,2.289),(.277,2.289),(.344,2.217),(.382,1.526)]],.006,crease)
    box((-.281,s*1.061,.625),(1.372,.015,.026),red,.008,axis='Y')
    box((.147,s*1.064,1.366),(.231,.019,.077),crease,.023,.005,'Y')
    box((.151,s*1.083,1.378),(.243,.046,.043),chrome,.012,.008,'Y')
    roundpart('Y',.232,1.29,[(s*1.06,.024),(s*1.075,.024)],steel,10)
    # Mirror stalk and cap
    rod((-.903,s*.987,1.66),(-.93,s*1.202,1.721),.031,trim)
    box((-.935,s*1.245,1.801),(.125,.235,.172),trim,.034,.021,'X')
    box((-.87,s*1.245,1.803),(.009,.203,.14),steel,.024,axis='X')
    box((-.997,s*1.245,1.813),(.012,.18,.103),paint,.014,axis='X')
    # Wiper arms follow the slope of the windshield
    a=-.712+(s+1)*.392
    rod(windshield(a,1.642,.032),windshield(a+.34,1.714,.038),.012,black)
    rod(windshield(a+.085,1.699,.034),windshield(a+.675,1.754,.034),.016,trim,6)
finish('07   /   Sunset graphics, doors & mirrors')

# Recessed grille, round sealed beams and corner signals
box((-2.681,0,1.242),(.056,1.94,.453),steel,.068,.016,'X')
box((-2.708,0,1.242),(.03,1.885,.394),black,.055,.01,'X')
box((-2.724,0,1.242),(.01,1.103,.36),shadow,.018,axis='X')
for j in range(-2,3):
    box((-2.741,0,1.244+j*.061),(.036,1.09,.023),trim,.006,.005,'X')
for s in (-1,1):
    box((-2.741,s*.553,1.242),(.045,.027,.358),alloy,.008,.004,'X')
    yy=s*.744
    roundpart('X',yy,1.242,[(-2.716,.187),(-2.744,.187),(-2.771,.168),(-2.774,.146),(-2.753,.138)], [trim,steel,chrome,alloy,trim,alloy],16)
    roundpart('X',yy,1.242,[(-2.754,.141),(-2.785,.13),(-2.801,.102)], [lamp,lamp,lamp,bright],16)
    box((-2.679,s*.742,.942),(.03,.346,.109),crease,.02,.005,'X')
    box((-2.705,s*.742,.942),(.038,.307,.083),amber,.014,.008,'X')
    box((-2.513,s*1.067,1.233),(.128,.024,.075),steel,.012,.004,'Y')
    box((-2.513,s*1.081,1.233),(.104,.012,.054),amber,.009,.004,'Y')
# A small geometric wing badge
box((-2.766,0,1.244),(.033,.306,.126),black,.032,.006,'X')
for depth,scale,m in [(-2.791,1,chrome),(-2.796,.74,paint)]:
    extrusion([(depth,y*scale,1.244+z*scale) for y,z in [(-.153,0),(-.068,-.057),(.068,-.057),(.153,0),(.068,.057),(-.068,.057)]],(.009,0,0),m)
box((-2.802,0,1.244),(.016,.112,.021),cream,.005,axis='X')
# Bumpers with rubber end pads
for s in (-1,1):
    box((2.642*s,0,.722),(.269,2.092,.243),black,.064,.025)
    box((2.71*s,0,.717),(.258,2.221,.203),steel,.095,.036)
    for d in (-1,1):
        box((2.826*s,d*.651,.72),(.094,.141,.236),trim,.02,.019,'X')
    box((2.825*s,0,.701),(.047,.494,.176),chrome,.016,.006,'X')
    box((2.853*s,0,.701),(.018,.469,.15),black,.01,.003,'X')
    # Custom pressed plate, 1978
    paths=[[(0,.83),(.44,1),(.44,0)],[(0,0),(.8,0),(1,.2),(1,1),(0,1),(0,.51),(1,.51)],
           [(0,1),(1,1),(.32,0)],[(0,0),(1,0),(1,1),(0,1),(0,0)],[(0,.5),(1,.5)]]
    for i,path in enumerate(paths):
        j=min(i,3)
        line([(s*2.864,s*((j-1.5)*.086+(u-.5)*.05),.654+v*.094) for u,v in path],.008,ivory,4)
    for d in (-1,1):
        roundpart('X',d*.202,.704,[(2.862*s,.011),(2.868*s,.011)],alloy,6)
box((-2.546,0,.55),(.29,1.844,.151),trim,.045,.029)
box((-2.693,0,.545),(.028,1.03,.072),black,.017,.009,'X')
finish('08   /   Bumpers, grille & headlamps')

# Tailgate inset and three-part light clusters
box((2.675,0,1.214),(.017,1.498,.299),red,.05,axis='X')
box((2.684,0,1.206),(.018,1.439,.254),paint,.041,.006,'X')
box((2.699,0,1.362),(.024,.342,.092),trim,.022,.008,'X')
box((2.719,0,1.379),(.026,.283,.034),steel,.011,.006,'X')
for s in (-1,1):
    box((2.673,.796*s,1.199),(.012,.014,.657),crease)
    box((2.681,.905*s,1.222),(.049,.161,.46),black,.023,.009,'X')
    for z,h,m in [(1.078,.113,lamp),(1.235,.18,stop),(1.379,.091,amber)]:
        box((2.715,.905*s,z),(.044,.134,h),m,.011,.009,'X')
    box((2.524,s*1.065,1.208),(.129,.024,.069),crease,.014,.006,'Y')
    box((2.524,s*1.078,1.208),(.104,.013,.048),reflector,.009,.004,'Y')
    box((2.684,s*.541,.922),(.033,.152,.051),steel,.01,.008,'X')
finish('09   /   Tailgate hardware & lamps')

# Soft-box studio. Keep the backdrop out of the saved asset.
world=bpy.data.worlds.new('Daylight'); scene.world=world
bg=world.node_tree.nodes.get('Background'); bg.inputs[0].default_value=(.64,.76,1,1); bg.inputs[1].default_value=.56
studio=bpy.data.collections.new('Studio   /   preview')
scene.collection.children.link(studio)
def aim(name,pos,target,data):
    ob=bpy.data.objects.new(name,data); studio.objects.link(ob)
    ob.location=pos; ob.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return ob
camdata=bpy.data.cameras.new('Product view')
camdata.type='ORTHO'; camdata.ortho_scale=7.22
scene.camera=aim('Camera',(-8.55,-11,7.5),(0,0,1.125),camdata)
for name,loc,p,size,color in [('Key',(-5,-2,7.5),820,4.0,(1,.867,.706)),('Fill',(3,-5,4),300,4.8,(.756,.875,1)),('Rim',(2.15,3.75,8.1),890,5.5,(1,.933,.786)),('Bounce',(-5,2,3),145,3.5,(.75,.88,1))]:
    l=bpy.data.lights.new(name,'AREA'); l.energy=p; l.shape='DISK'; l.size=size; l.color=color
    aim(name,loc,(0,0,1),l)
scene.render.engine='CYCLES'
scene.cycles.samples=32; scene.cycles.max_bounces=5; scene.cycles.use_denoising=True
scene.render.resolution_x=1600; scene.render.resolution_y=1200; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Very High Contrast'
scene.view_settings.exposure=-.55
scene.render.filepath=os.path.join(out,'preview.png')
for ob in studio.objects: ob.hide_set(True)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='MATERIAL'; space.shading.light='STUDIO'
            space.overlay.show_overlays=False
            space.region_3d.view_distance=7.8
            space.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
            space.region_3d.view_location=(0,0,1.1)
            space.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
print('Asset triangles',sum(sum(len(f.vertices)-2 for f in obj.data.polygons) for obj in truck.objects))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'final.blend'))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
bpy.context.object.data.materials.append(material('Backdrop','99B0C0',0,.89))
bpy.ops.render.render(write_still=True)

