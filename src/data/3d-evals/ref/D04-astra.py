"""Twelve tread spiral staircase. Run in Blender with --python solution.py.
Append -- preview to also photograph the staircase on a studio floor.
"""
import bpy
from mathutils import Vector
from math import pi, sin, cos, asin, atan, sqrt, radians
import os, sys

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
TAU = 2*pi
N = 12
pitch = TAU / N
rise = .197
outer = 1.16
rail_r = 1.087
rail_h = .93
start = radians(-65)


def group(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

column = group('01  |  Column and foundation')
treads = group('02  |  Twelve oak treads')
carriers = group('03  |  Cantilever supports')
spindles = group('04  |  Balustrade')
rail = group('05  |  Continuous handrail')
studio = group('06  |  Studio')


def material(name, rgb, metal=0, rough=.35):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*rgb, 1)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    return m

steel = material('Midnight blue | satin powder coat', (.028,.048,.064), .52, .29)
iron = material('Blued iron | support plate', (.016,.024,.032), .58,.32)
bronze = material('Champagne bronze | satin turned', (.59,.314,.105), .84,.27)
black = material('Recesses | black oxide', (.008,.011,.015), .45,.35)


def oak_shader(for_rail=False):
    # Growth rings are distorted cylinders along each individual stave.
    # The handrail carries its own curved longitudinal coordinate field.
    m = material('Oiled oak | ' + ('bent rail' if for_rail else 'edge glued treads'),(.47,.211,.065),0,.36)
    nt = m.node_tree
    link = nt.links.new
    bs = nt.nodes.get('Principled BSDF')
    bs.location = (1920,280)
    nt.nodes.get('Material Output').location = (2230,280)
    bs.inputs['Coat Weight'].default_value = .16
    bs.inputs['Coat Roughness'].default_value = .34
    def node(kind,x,y):
        n = nt.nodes.new('ShaderNode'+kind)
        n.location = (x,y)
        return n
    def connect(value,inp):
        if isinstance(value,(float,int,tuple)):
            inp.default_value=value
        else:
            link(value,inp)
    def math(op,a,b,x,y):
        n=node('Math',x,y)
        n.operation=op
        connect(a,n.inputs[0]); connect(b,n.inputs[1])
        return n.outputs[0]
    def vector(op,a,b,x,y):
        n=node('VectorMath',x,y)
        n.operation=op
        connect(a,n.inputs[0]); connect(b,n.inputs[1])
        return n.outputs[0]
    def noise(coord,mult,detail,x,y):
        v=vector('MULTIPLY',coord,mult,x,y)
        n=node('TexNoise',x+190,y)
        link(v,n.inputs['Vector'])
        n.inputs['Scale'].default_value=1
        n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=.57
        return n.outputs[0]
    if for_rail:
        n=node('Attribute',-2410,200)
        n.attribute_name='BentWood'
        pos=n.outputs['Vector']
    else:
        pos=node('TexCoord',-2410,200).outputs['Object']
    seed=node('ObjectInfo',-2410,-220).outputs['Random']
    pos=vector('ADD',pos,seed,-2170,240)
    broad=noise(pos,(2.8,9,8),3.7,-1930,870)
    pore=noise(pos,(43,950,860),2.,-850,-360)
    grain=noise(pos,(6,158,143),3.4,-850,-800)
    xyz=node('SeparateXYZ',-1930,200)
    link(pos,xyz.inputs[0])
    s=math('MULTIPLY',xyz.outputs[1],8.6,-1750,210)
    index=math('FLOOR',s,0,-1570,20)
    local=math('FRACT',s,0,-1570,300)
    rnd=node('TexWhiteNoise',-1380,0)
    rnd.noise_dimensions='1D'
    link(index,rnd.inputs['W'])
    variation=rnd.outputs[0]
    off=math('MULTIPLY',variation,1.8,-1180,110)
    u=math('SUBTRACT',local,off,-995,260)
    v=math('SUBTRACT',xyz.outputs[2],seed,-1550,-370)
    v=math('MULTIPLY',v,8.6,-1360,-340)
    v=math('ADD',v,1.08,-1170,-280)
    uv=node('CombineXYZ',-790,280)
    link(u,uv.inputs[0]); link(v,uv.inputs[1])
    length=node('VectorMath',-600,315); length.operation='LENGTH'
    link(uv.outputs[0],length.inputs[0])
    warp=math('MULTIPLY',broad,.19,-580,645)
    dist=math('ADD',length.outputs[1],warp,-400,335)
    wobble=math('MULTIPLY',grain,.018,-395,0)
    dist=math('ADD',dist,wobble,-200,340)
    phase=math('MULTIPLY',dist,167,0,340)
    wave=math('SINE',phase,0,185,340)
    late=math('MAXIMUM',wave,0,370,340)
    late=math('POWER',late,3.3,555,340)
    val=math('MULTIPLY',pore,.44,165,-220)
    for i,(tex,weight) in enumerate([(grain,.54),(broad,.34),(variation,.149),(late,-.153)]):
        factor=math('MULTIPLY',tex,weight,175+185*i,-440)
        val=math('ADD',val,factor,365+185*i,-180)
    ramp=node('ValToRGB',1410,530)
    cr=ramp.color_ramp
    cr.elements[0].position=.33; cr.elements[0].color=(.072,.019,.006,1)
    cr.elements[1].position=.915; cr.elements[1].color=(.585,.265,.078,1)
    cr.elements.new(.65).color=(.315,.108,.028,1)
    link(val,ramp.inputs[0]); link(ramp.outputs[0],bs.inputs['Base Color'])
    bump=node('Bump',1580,-100)
    bump.inputs['Strength'].default_value=.24
    bump.inputs['Distance'].default_value=.00032
    link(val,bump.inputs['Height']); link(bump.outputs[0],bs.inputs['Normal'])
    return m

wood = oak_shader()
bent = oak_shader(True)


def mesh(name,verts,faces,mat,col,bevel=0,smooth=False):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.materials.append(mat)
    me.update()
    obj=bpy.data.objects.new(name,me)
    col.objects.link(obj)
    if smooth or bevel:
        for f in me.polygons:
            f.use_smooth=True
        if not smooth:
            me.set_sharp_from_angle(angle=radians(39))
    if bevel:
        b=obj.modifiers.new('Soft machined edges','BEVEL')
        b.width=bevel
        b.segments=4
        b.limit_method='ANGLE'
        b.angle_limit=radians(38)
        b.harden_normals=True
        w=obj.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
        w.keep_sharp=True
    return obj


def bridge(count,rows):
    return [(i*count+j,i*count+(j+1)%count,(i+1)*count+(j+1)%count,(i+1)*count+j)
            for i in range(rows-1) for j in range(count)]


def solid(name,rings,mat,col,bev=0,smooth=False):
    count=len(rings[0])
    verts=[p for row in rings for p in row]
    faces=bridge(count,len(rings))
    faces.extend([tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))])
    return mesh(name,verts,faces,mat,col,bev,smooth)


def lathe(name,profile,mat,col,bev=0,res=96):
    unit=[(cos(i*TAU/res),sin(i*TAU/res)) for i in range(res)]
    return solid(name,[[(r*x,r*y,z) for x,y in unit] for z,r in profile],mat,col,bev)


def disc(name,r,z1,z2,mat,col,bev=.001,res=96):
    return lathe(name,[(z1,r),(z2,r)],mat,col,bev,res)


def array(template,placements):
    name=template.name
    for i,(x,y,z,angle) in enumerate(placements):
        if i:
            ob=template.copy()
            template.users_collection[0].objects.link(ob)
        else:
            ob=template
        ob.name=f'{name}  {i+1:02d}'
        ob.location=(x,y,z)
        ob.rotation_euler.z=angle


def on_circle(radius,a,z):
    return (radius*cos(a),radius*sin(a),z,a)


def arc(c,r,lo,hi,n):
    return [(c[0]+r*cos(lo+(hi-lo)*i/n),c[1]+r*sin(lo+(hi-lo)*i/n)) for i in range(n+1)]


def sector(name,r,R,a,inner_f,outer_f,z1,z2,mat,col,bev):
    # Tangent plan fillets, including the two corners of the concave edge.
    t=a-asin(outer_f/(R-outer_f))
    q=a-asin(inner_f/(r+inner_f))
    def at(rad,angle):
        return (rad*cos(angle),rad*sin(angle))
    outline=arc(at(R-outer_f,-t),outer_f,-a-pi/2,-t,12)
    outline+=arc((0,0),R,-t,t,50)[1:-1]
    outline+=arc(at(R-outer_f,t),outer_f,t,a+pi/2,12)
    outline+=arc(at(r+inner_f,q),inner_f,a+pi/2,q+pi,10)
    outline+=arc((0,0),r,q,-q,24)[1:-1]
    outline+=arc(at(r+inner_f,-q),inner_f,pi-q,3*pi/2-a,10)
    return solid(name,[[(x,y,z) for x,y in outline] for z in (z1,z2)],mat,col,bev)

# Base, fixing bolts and stacked hub sleeves
height=N*rise
axis=[(0,0,(i+1)*rise,start+(i+.5)*pitch) for i in range(N)]
disc('Column core',.134,.015,height+.056,black,column,.003,128)
disc('Foot gasket',.252,0,.011,black,column,.002,128)
disc('Anchor flange',.255,.009,.037,steel,column,.004,128)
lathe('Flared pedestal',[(.035,.189),(.045,.189),(.05,.173),(.071,.158),(.08,.158)],steel,column,.002,128)
anchors=[on_circle(.218,start+pitch*.5+(i+.5)*TAU/8,0) for i in range(8)]
array(disc('Bolt washer',.018,.037,.040,iron,column,.0006,40),anchors)
array(disc('Hex bolt',.013,.04,.052,bronze,column,.0012,6),anchors)
array(disc('Column sleeve',.155,-rise+.015,.007,steel,column,.002,128),axis)
array(disc('Hub reveal',.153,.008,.014,bronze,column,.0009,128),axis)
disc('Capital',.157,height+.015,height+.06,steel,column,.005,128)
disc('Capital trim',.151,height+.059,height+.064,bronze,column,.001,128)
disc('Oak cap',.146,height+.064,height+.085,wood,column,.006,128)

# Each of the twelve tread assemblies is a solid oak sector bedded on a steel shoe.
array(sector('Oak tread',.156,outer,pitch*.523,.012,.034,-.061,0,wood,treads,.005),axis)
array(sector('Recessed plate',.147,outer-.032,pitch*.471,.009,.023,-.077,-.061,iron,carriers,.0028),axis)
web=[(.145,-.077),(.145,-.171),(.247,-.171),(.915,-.103),(.971,-.092),(.977,-.077)]
# Extrusion direction is -Y so the winding of the XZ outline faces outward.
beam=solid('Tapered cantilever', [[(x,y,z) for x,z in web] for y in (.046,-.046)],steel,carriers,.004)
array(beam,axis)

# Two spindles on each wedge. The upper seat follows the pitch of the rail.
slope=rise/(pitch*rail_r)
beta=atan(slope)
for j,f in enumerate((.25,.75)):
    tag=('Leading','Trailing')[j]
    points=[on_circle(rail_r,start+(i+f)*pitch,(i+1)*rise) for i in range(N)]
    h=rail_h+(f-.5)*rise
    def pins(part,profile,mat,bev=.0008):
        array(lathe(tag+' | '+part,profile,mat,spindles,bev,40),points)
    pins('anchorage',[(-.086,.016),(-.077,.018)],steel)
    pins('base shoe',[(0,.029),(.006,.029),(.011,.023),(.017,.0195),(.041,.0195)],steel)
    pins('ferrule',[(.04,.0196),(.048,.0196)],bronze)
    pins('baluster',[(.046,.013),(.068,.013),(.108,.0118),(h-.105,.0118),(h-.09,.013)],steel)
    pins('neck',[(h-.092,.015),(h-.079,.015),(h-.074,.012),(h-.04,.012)],bronze)
    # Slightly heavier terminal posts at the two ends of the run.
    for ob in spindles.objects:
        if ob.name.startswith(tag) and ob.name.endswith(('01','12')[j]):
            ob.scale.x=ob.scale.y=1.34

# Swept mouldings in a perpendicular frame on the constant-pitch helix.
# Profile coordinates are (radius outward, vertical in the inclined section).
# Increasing station points in the direction of ascent.
def sweep(name,profile,mat,from_step=0,to_step=N,segments=512,bev=.001):
    rings=[]
    coords=[]
    for i in range(segments+1):
        u=from_step+(to_step-from_step)*i/segments
        a=start+u*pitch
        z=rail_h+(u+.5)*rise
        ring=[]
        for r,v in reversed(profile):
            ring.append(((rail_r+r)*cos(a)+v*sin(beta)*sin(a),
                         (rail_r+r)*sin(a)-v*sin(beta)*cos(a), z+v*cos(beta)))
            coords.extend((u*pitch*rail_r/cos(beta),r,v))
        rings.append(ring)
    ob=solid(name,rings,mat,rail,bev)
    if mat==bent:
        attr=ob.data.attributes.new('BentWood','FLOAT_VECTOR','POINT')
        attr.data.foreach_set('vector',coords)
    return ob

# Domed palm grip with a flattened underside and rounded lower shoulders.
grip=arc((.031,-.015),.011,-pi/2,0,10)
grip+=[(.042*cos(pi*i/48),.034*sin(pi*i/48)) for i in range(49)]
grip+=arc((-.031,-.015),.011,pi,1.5*pi,10)
def bar(w,z1,z2):
    return [(-w,z1),(w,z1),(w,z2),(-w,z2)]
sweep('Steam bent oak | palm grip',grip,bent,bev=.0028)
sweep('Bronze inlay',bar(.030,-.032,-.026),bronze,bev=.001)
sweep('Helical backing rail',bar(.024,-.047,-.032),steel,bev=.002)
for i,(a,b) in enumerate(((-.014,0),(N,N+.014))):
    sweep(('Start','Finish')[i]+' | bronze end plate',grip,bronze,a,b,3,.0015)

# Studio camera and lighting
world=bpy.data.worlds.new('Soft daylight')
scene.world=world
bg=world.node_tree.nodes['Background']
bg.inputs['Color'].default_value=(.72,.8,.95,1)
bg.inputs['Strength'].default_value=.36

def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def softbox(name,pos,power,width,color,target=(0,0,1.55)):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='DISK'; data.size=width
    data.energy=power; data.color=color
    o=bpy.data.objects.new(name,data)
    studio.objects.link(o); o.location=pos
    aim(o,target)

softbox('Key | linen',(-3.6,-4.3,6.4),690,4,(1,.87,.74))
softbox('Fill | sky',(4.6,-1.3,4.3),475,3.2,(.81,.90,1))
softbox('Rim | upper window',(.7,3.4,5.7),610,3,(1,.92,.78))
cam=bpy.data.objects.new('Staircase | portrait',bpy.data.cameras.new('Orthographic lens'))
studio.objects.link(cam)
scene.camera=cam
cam.data.type='ORTHO'

def view(az,el,scale,center):
    az=radians(az); el=radians(el)
    cam.location=(9*cos(el)*cos(az),9*cos(el)*sin(az),center+9*sin(el))
    aim(cam,(0,0,center)); cam.data.ortho_scale=scale

view(66.25,32,4.15,1.87)
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.max_bounces=6
scene.cycles.use_denoising=True
scene.render.resolution_x=1200
scene.render.resolution_y=1560
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//preview.png'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.region_3d.view_location=(0,0,1.61)
            space.region_3d.view_distance=5.35
            space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            space.region_3d.view_perspective='ORTHO'


def photo_setup():
    # Only the photograph needs a floor. Keep the deliverable free of scenery.
    ground=material('Studio | warm stone',(.555,.535,.486),0,.76)
    mesh('Studio floor',[(-70,-70,0),(70,-70,0),(70,70,0),(-70,70,0)],[(0,1,2,3)],ground,studio)
    scene.cycles.device='CPU'

if __name__=='__main__':
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('final.blend'))
    if 'preview' in sys.argv:
        photo_setup()
        bpy.ops.render.render(write_still=True)
