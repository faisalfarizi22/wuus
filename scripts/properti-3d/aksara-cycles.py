"""Reconstruct the actual tour mesh and camera, then render an offline colour/depth pair.
Run with Blender's bpy Python distribution. No Blender runtime is shipped to the browser.
"""
from pathlib import Path
import argparse, gzip, json, math, struct
import bpy
import numpy as np
from mathutils import Vector, Matrix

parser = argparse.ArgumentParser()
parser.add_argument('--width', type=int, default=1920)
parser.add_argument('--samples', type=int, default=32)
parser.add_argument('--out', required=True, type=Path)
parser.add_argument('--hip',action='store_true')
parser.add_argument('--save', action='store_true')
parser.add_argument('--offset', type=float, default=0., help="Metres along local camera X")
parser.add_argument('--fov', type=float, default=None, help="Vertical field of view")
parser.add_argument('--room',default='kamar-utama')
args=parser.parse_args()
suite=args.room=='kamar-utama'
out=args.out.resolve()
out.mkdir(parents=True,exist_ok=True)
folder=Path(__file__).resolve().parents[2]/'public/tours/koleksi'
meta=json.loads((folder/'paksara.json').read_text())
room=next(r for r in meta['rooms'] if r['id']==args.room)
data=gzip.decompress((folder/'haksara.bin').read_bytes())
nv,ni=struct.unpack_from('<II',data)
v=np.frombuffer(data,dtype='<f4',offset=8,count=nv*11).reshape(nv,11)
faces=np.frombuffer(data,dtype='<u4',offset=8+nv*44,count=ni).reshape(-1,3)
# Blender uses right-handed Z-up. Mirror Z-forward so camera right is +X.
def point(x,y,z): return Vector((x,-z,y))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.render.threads_mode='FIXED'
s.render.threads=8
if args.hip:
    devices=bpy.context.preferences.addons['cycles'].preferences
    devices.compute_device_type='HIP'
    devices.refresh_devices()
    for device in devices.devices:device.use=device.type=='HIP'
    if any(d.use for d in devices.devices):s.cycles.device='GPU'
s.cycles.samples=args.samples
s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.032
s.cycles.max_bounces=7
s.cycles.diffuse_bounces=4
s.cycles.glossy_bounces=3
s.cycles.sample_clamp_indirect=4
s.render.resolution_x=args.width
s.render.resolution_y=round(args.width*9/16)
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.render.filepath=str(out/'aksara.png')
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=-.57
s.world=bpy.data.worlds.new('Soft sky')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.73,.84,1,1)
bg.inputs[1].default_value=.45
def obj(name,data,loc=(0,0,0)):
    o=bpy.data.objects.new(name,data)
    s.collection.objects.link(o)
    o.location=loc
    return o
def light(name,kind,xyz,energy,col,radius,target=None):
    l=bpy.data.lights.new(name,kind)
    l.energy=energy
    l.color=col
    if kind=='SUN':l.angle=radius
    elif kind=='AREA':l.shape='DISK';l.size=radius
    else:l.shadow_soft_size=radius
    o=obj(name,l,point(*xyz))
    if target:o.rotation_euler=(point(*target)-o.location).to_track_quat('-Z','Y').to_euler()
a,p=room['yaw'],room['pitch']
sa,ca,sp,cp=math.sin(a),math.cos(a),math.sin(p),math.cos(p)
eye=point(room['x'],room['y'],room['z'])
forward=point(sa*cp,sp,ca*cp)
right=point(ca,0,-sa)
up=point(-sa*sp,cp,-ca*sp)
camera=bpy.data.cameras.new('Tour optics')
camera.sensor_fit='VERTICAL'
camera.sensor_height=24.
fov=args.fov or room['fov']
camera.lens=12/math.tan(math.radians(fov/2))
eye+=right*args.offset
camera.clip_start=.033
s.camera=obj(room['name'],camera,eye)
s.camera.matrix_world=Matrix((right,up,-forward)).transposed().to_4x4()
s.camera.location=eye
# Reuse the owner-provided atlases directly. Blender image space has V up.
atlas=bpy.data.images.load(str(folder/'atlas-koleksi.webp'))
samples=bpy.data.images.load(str(folder/'aksara-surfaces.webp'))
sky=bpy.data.images.load(str(folder/'sky.webp'))
materials={}
def woven_tile(name,repeats,rows):
    # Tile the yarns in cloth UV space, not screen space. Stagger alternate
    # over-under rows with a small continuous offset to break up repetition.
    n=768
    v0,u0=np.indices((n,n),dtype=np.float32)/n
    tau=2*math.pi
    warp=u0*repeats+.04*np.sin(tau*(3*v0+2*u0))
    weft=v0*rows+.044*np.cos(tau*(4*u0-v0))
    twill=np.abs((warp%1)-.5)
    strand=weft-twill*.93
    fibre=.5+.24*np.cos(tau*strand)+.105*np.cos(tau*warp*3)+.071*np.cos(tau*(strand*3+warp))
    fibre+=.05*np.sin(tau*(5*warp+strand*2))+.03*np.cos(tau*(u0*9+2*v0))
    image=bpy.data.images.new(name,n,n,alpha=False)
    image.colorspace_settings.name='Non-Color'
    rgba=np.ones((n,n,4),dtype='f')
    rgba[:,:,:3]=fibre[:,:,None]
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image

yarns={1:woven_tile('Cotton twill',18,36),2:woven_tile('Wool loops',11,22)}
def surface(layer,shade,is_light,pattern=0):
    key=(layer,shade,is_light,pattern)
    if key in materials:return materials[key]
    m=bpy.data.materials.new('Layer %02d'%layer)
    materials[key]=m
    m.use_nodes=True
    T=m.node_tree
    link=T.links.new
    node=T.nodes.new
    bs=T.nodes.get('Principled BSDF')
    rgb=tuple(x**2.2 for x in shade)+(1.,)
    if layer==21:
        image=node('ShaderNodeTexImage')
        image.image=sky
        light_path=node('ShaderNodeEmission')
        link(image.outputs['Color'],light_path.inputs['Color'])
        light_path.inputs['Strength'].default_value=2.25
        link(light_path.outputs[0],T.nodes.get('Material Output').inputs['Surface'])
        return m
    wood=layer in (1,2,10)
    cloth=layer==9
    bs.inputs['Base Color'].default_value=rgb
    bs.inputs['Roughness'].default_value=.43 if wood else .88 if cloth else .66
    if cloth:
        bs.inputs['Sheen Weight'].default_value=.13
        bs.inputs['Sheen Roughness'].default_value=.68
    if wood:
        bs.inputs['Specular IOR Level'].default_value=.21
    if layer==15 and abs(shade[0]-.604)<.005:
        bs.inputs['Metallic'].default_value=.68
        bs.inputs['Roughness'].default_value=.32
    if is_light:
        bs.inputs['Emission Color'].default_value=(1.,.76,.46,1.)
        bs.inputs['Emission Strength'].default_value=1.45
    if layer < 15:
        uv=node('ShaderNodeTexCoord')
        wrap=node('ShaderNodeVectorMath');wrap.operation='FRACTION'
        link(uv.outputs['UV'],wrap.inputs[0])
        fit=node('ShaderNodeVectorMath');fit.operation='MULTIPLY_ADD'
        fit.inputs[1].default_value=(.996,-.996/21,0.)
        fit.inputs[2].default_value=(.002,1-(layer+.002)/21,0.)
        link(wrap.outputs[0],fit.inputs[0])
        tile={0:2,1:0,2:0,4:1,6:1,9:3}.get(layer)
        if tile is not None:
            fit.inputs[1].default_value=(.996,-.996/4,0.)
            fit.inputs[2].default_value=(.002,1-(tile+.002)/4,0.)
        image=node('ShaderNodeTexImage')
        image.image=samples if tile is not None else atlas
        link(fit.outputs[0],image.inputs[0])
        tint=node('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
        tint.inputs[0].default_value=.58 if wood else .09 if cloth and pattern in (1,3,4,5,6,7) else .68
        scale=.61 if wood else .82 if cloth else .57 if layer==7 else .88
        tint.inputs[1].default_value=tuple(c*scale for c in rgb[:3])+(1.,)
        link(image.outputs['Color'],tint.inputs[2])
        link(tint.outputs[0],bs.inputs['Base Color'])
        if cloth:
            # Alternating rib and weft at millimetre scale. The baked pass is denoised.
            weave=node('ShaderNodeTexWave')
            weave.wave_type='BANDS'
            weave.inputs['Scale'].default_value=66
            weave.inputs['Distortion'].default_value=.47
            link(uv.outputs['UV'],weave.inputs['Vector'])
            grain=node('ShaderNodeMixRGB')
            grain.blend_type='MULTIPLY'
            grain.inputs[0].default_value=.034
            link(tint.outputs[0],grain.inputs[1])
            link(weave.outputs['Color'],grain.inputs[2])
            link(grain.outputs[0],bs.inputs['Base Color'])
        bump=node('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.17 if wood else .072 if cloth else .12
        bump.inputs['Distance'].default_value=.002 if wood else .0009
        if pattern in yarns:
            fibre=node('ShaderNodeTexImage')
            fibre.image=yarns[pattern]
            link(uv.outputs['UV'],fibre.inputs['Vector'])
            fabric=node('ShaderNodeMixRGB')
            fabric.blend_type='MULTIPLY'
            fabric.inputs[0].default_value=.29 if pattern==1 else .52
            link(grain.outputs[0],fabric.inputs[1])
            link(fibre.outputs['Color'],fabric.inputs[2])
            link(fabric.outputs[0],bs.inputs['Base Color'])
            link(fibre.outputs['Color'],bump.inputs['Height'])
            bump.inputs['Strength'].default_value=.39
            bump.inputs['Distance'].default_value=.0018 if pattern==1 else .0038
        else:
            link(image.outputs['Color'],bump.inputs['Height'])
        link(bump.outputs[0],bs.inputs['Normal'])
    return m

aux=np.frombuffer(data,dtype='u1',offset=8+nv*44+ni*4).reshape(nv,3)
layers=v[:,10].astype('int32')%64
pos=v[:,:3].copy()
pos=pos[:,[0,2,1]]
pos[:,1]*=-1
# Reuse actual triangles and UV coordinates. Do not render the distant outer shell
# except the sky. The glass and foliage are handled separately in the web tour.
tris=faces[:,[0,2,1]]
center=v[tris,0:3].mean(axis=1)
local=(center[:,0]<.5)&(center[:,0]>-3.5)&(center[:,1]>3.22)&(center[:,2]<3.32)&(center[:,2]>-1.06)
ti=layers[tris[:,0]]
# Long floor, wall and ceiling faces may span the centre line of two rooms.
local |= (ti==1)&(abs(center[:,1]-3.254)<.0002)
local |= (ti==15)&(abs(center[:,1]-6.05)<.01)
if not suite:
    # Use the complete floor for window bounce, including the stair opening.
    height=center[:,1]
    local=((height>3.18)&(height<6.5) if room['floor'] else (height>-.2)&(height<3.26))
    local &= (abs(center[:,0])<3.4)&(center[:,2]>-.93)&(center[:,2]<6.08)
    # The live sliding panel is open at a bathroom viewpoint.
    if args.room in ('kamar-mandi','mandi-atas'):
        entry=meta['entry']
        local &= tris[:,0]<entry['first']+entry['frontCount']
tris=tris[((ti<=20)&local)|(ti==21)]
families={}
for tri in tris:
    i=tri[0]
    kind=layers[i]
    glow=bool(aux[i,0]==58 and aux[i,1]==0 and aux[i,2]==210)
    shade=tuple(float(x) for x in v[i,7:10])
    pattern=round(float(v[i,3])/64) if kind==9 else 0
    if kind==2:
        x,y,z=v[tri,:3].mean(axis=0)
        if 3.25<=y<=6.14 and x< -2.792 and .128<z<3.06:
            pattern=6
    families.setdefault((kind,shade,glow,pattern),[]).append(tri)
for key,part in families.items():
    group=np.array(part)
    used,indices=np.unique(group.ravel(),return_inverse=True)
    m=bpy.data.meshes.new('Aksara surface')
    m.from_pydata(pos[used].tolist(),[],indices.reshape((-1,3)).tolist())
    m.update()
    uv=m.uv_layers.new()
    coords=v[group.ravel(),3:5].copy()
    if key[0]==2 and key[3] in (6,7,8):
        # Match the direction and physical grain size in the interactive view.
        wx,wy,wz=v[group.ravel(),:3].T
        across=wy if key[3]==8 else wx if key[3]==7 else wz
        along=wx if key[3]==8 else wy
        depth=wx if key[3]==6 else wz
        coords[:,0]=(across+depth)/.64+.043*coords[:,0]
        coords[:,1]=1-along-.043*coords[:,1]
    if key[0]==21:coords[:,1]=1-coords[:,1]
    uv.data.foreach_set('uv',coords.ravel())
    m.materials.append(surface(*key))
    o=obj('Aksara %02d'%key[0],m)
    if key[0]==21:
        o.visible_shadow=False
        o.visible_diffuse=False
    if key[0] in (7,9):
        m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),dtype=bool))
# Micro-bevel for sunlit hard-surface details without changing the model mesh.
    if key[0] in (0,1,2,6,15):
        nodes=m.materials[0].node_tree
        bs=nodes.nodes.get('Principled BSDF')
        bevel=nodes.nodes.new('ShaderNodeBevel')
        bevel.samples=3
        bevel.inputs['Radius'].default_value=.0022
        old=bs.inputs['Normal'].links
        if old:nodes.links.new(old[0].from_socket,bevel.inputs['Normal'])
        nodes.links.new(bevel.outputs['Normal'],bs.inputs['Normal'])
# Soft exterior daylight and lamps in the original room positions.
# Inset planks and seams on the exposed wood floor.
def piping(pts, radius, hexcolor, label):
    path=bpy.data.curves.new(label,'CURVE')
    path.dimensions='3D'
    path.bevel_depth=radius
    path.bevel_resolution=2
    line=path.splines.new('POLY')
    line.points.add(len(pts)-1)
    for q,xyz in zip(line.points,pts):q.co=(*point(*xyz),1.)
    path.materials.append(surface(15,tuple(x/255 for x in bytes.fromhex(hexcolor)),False))
    obj(label,path)
if suite:
    for j in range(14):
        x=-2.8+.21*j
        piping([(x,3.254,.14),(x,3.254,3.02)],.001,'604430','Plank joint')
    for edge in (-.184,.184):
        pts=[]
        for q in range(161):
            u=(q/160-.5)*1.96
            z=-.58+edge
            t=min(math.pi/2,max(0,abs(u)-.634)/.174)
            baseline=3.258+.533+.179*math.cos(t)-.174-max(0,abs(u)-.634-.174*math.pi/2)
            h=baseline+.009*(1-u*u)+.0016*math.cos(12*u+1.6*z)+.0012*math.sin(17*u-3*z)+.001*math.cos(10*edge)-.0009
            pts.append((-1.74-z-.0025*math.sin(u*6),h,1.56+math.copysign(.634+.179*math.sin(t),u) if abs(u)>.634 else 1.56+u))
        piping(pts,.0013,'987657','Folded runner hem')
    # Trace the actual compressed pillow perimeter in local coordinates.
    # The narrow welt catches the light without adding wrinkles across the bed.
    def pillow_welt(x,y,z,w,h,ry,rx,colour):
        curve=[]
        for k in range(4):
            for q in range(56):
                t=q/28-1.
                u,b=((t,1.),(1.,-t),(-t,-1.),(-1.,t))[k]
                px=u*w*.5*(1-.054*abs(b)**6+.011*math.cos(b*6)*abs(u)**3)
                py=b*h*.5*(1-.065*abs(u)**6+.031*math.sin(u*6+x*11))
                pz=py*math.sin(rx)
                curve.append((-1.74-z+px*math.sin(ry)-pz*math.cos(ry),3.258+y+py*math.cos(rx),1.56+x+px*math.cos(ry)+pz*math.sin(ry)))
        piping(curve+curve[:1],.0028,colour,'Linen welt')
    for sign in (-1,1):
        pillow_welt(sign*.3408,.66,.786,.64468,.46,.026*sign,.24,'d4c8b6')
        pillow_welt(sign*.32234,.609,.594,.612446,.34,-.04*sign,.34,'e8dcca')
    pillow_welt(0,.66,.401,.6248,.212,0,.23,'b49371')
    light('Daylight','SUN',(-.459,5.54,-1),7.25,(1.,.915,.809),.038,(0.,4.85,0.))
    light('Window','AREA',(-1.35,4.77,.017),91,(.72,.86,1.),1.78,(-1.64,4.05,1.69))
    light('Clerestory','AREA',(-2.91,5.93,1.63),15,(.88,.94,1.),.83,(-1.72,4.1,1.6))
    for z in (.56,2.68):
        # The simplified shade mesh has closed ends. Model its two pools of light
        # outside the caps to illuminate the panelling and the surface below.
        light('Lampshade top','AREA',(-2.504,4.234,z),5.4,(1.,.645,.378),.181,(-2.782,4.528,z))
        light('Lampshade bottom','AREA',(-2.504,4.037,z),1.85,(1.,.667,.42),.208,(-2.709,3.799,z))
        light('Reading light','POINT',(-2.5,4.27,z),3.7,(1.,.58,.27),.069)
        light('Nightstand','AREA',(-2.5,4.035,z),1.2,(1.,.64,.31),.173,(-2.5,3.7,z))
    light('Bounce','AREA',(-.61,5.92,2.11),5.5,(1.,.804,.55),.94,(-1.2,3.5,1.32))
else:
    floor=3.25*room['floor']
    light('Sky','SUN',(-1.2,6,-3),4.1,(1.,.94,.86),.055,(0.,3.,.8))
    light('Front window','AREA',(1.35,floor+1.65,.19),92,(.84,.91,1.),1.58,(1.11,floor+.85,2.4))
    light('Rear window','AREA',(1.65,floor+(2.51 if floor else 1.52),5.79),18 if floor else 32,(.88,.94,1.),.44 if floor else .87,(1.81,floor+.8,4.25))
    light('Soft ceiling','AREA',(room['x'],floor+2.69,room['z']),32,(1.,.86,.73),.91,(room['x'],floor+.82,room['z']))
    if room['floor']:
        light('Study window','AREA',(-.26,4.76,5.78),52,(.9,.95,1.),.78,(-.13,4.01,4.73))
        light('Reading lamp','AREA',(.69,5.19,5.59),9,(1.,.87,.74),.52,(.66,3.73,5.31))
        light('Side window','AREA',(2.77,5.12,1.51),63,(.84,.91,1.),1.21,(1.36,4.13,1.64))
        light('Desk lamp','POINT',(.606,4.37,1.174),3.6,(1.,.77,.53),.09)
    else:
        light('Shelf','AREA',(2.57,1.59,4.62),15,(1.,.78,.58),.64,(2.332,.87,4.62))
        light('Pendant','POINT',(1.85,1.727,1.67),16,(1.,.84,.65),.16)
        light('Living','AREA',(-1.41,2.77,1.63),25,(1.,.86,.67),1.16,(-1.33,.42,1.83))
s.use_nodes=True
s.view_layers[0].use_pass_z=True
nt=s.node_tree
depth=nt.nodes.new('CompositorNodeOutputFile')
depth.base_path=str(out)
depth.format.file_format='OPEN_EXR'
depth.format.color_mode='BW'
depth.format.color_depth='32'
depth.file_slots[0].path='depth-'
nt.links.new(nt.nodes.get('Render Layers').outputs['Depth'],depth.inputs[0])
if args.save:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'aksara.blend'))
print('Rendering',len(tris),'triangles',flush=True)
bpy.ops.render.render(write_still=True)
z=bpy.data.images.load(str(out/'depth-0001.exr'),check_existing=False)
pixels=np.empty(len(z.pixels),dtype='f4')
z.pixels.foreach_get(pixels)
np.save(out/'depth.npy',pixels.reshape((z.size[1],z.size[0],4))[::-1,:,0])
(out/'camera.json').write_text(json.dumps(dict(x=eye.x,y=eye.z,z=-eye.y,yaw=a,pitch=p,fov=fov)))
print('Saved',out,flush=True)
