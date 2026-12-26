"""Pack aligned Cycles depth/colour captures as compact Gaussian grids.
This is direct multi-view RGB-D sampling, without neural training or borrowed assets.
"""
import argparse, gzip, json, math, struct
from pathlib import Path
from PIL import Image
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument('captures', type=Path)
parser.add_argument('--dest',type=Path,default=Path(__file__).resolve().parents[2]/'public/tours/koleksi')
parser.add_argument('--room',default='kamar-utama')
args=parser.parse_args()
suite=args.room=='kamar-utama'
dest=args.dest
dest.mkdir(parents=True,exist_ok=True)
source=Path(__file__).resolve().parents[2]/'public/tours/koleksi'
room=next(r for r in json.loads((source/'paksara.json').read_text())['rooms'] if r['id']==args.room)
# Each grid represents anisotropic Gaussians in 3D. Mean = unproject(x,y,z).
# Covariance is factored in camera ray coordinates; X/Y radii are proportional
# to depth * pixel pitch so pixels near the viewer get finer spatial coverage.
for name in (['full','left','right','compact'] if suite else [args.room]):
    folder=args.captures/('full' if name=='compact' else name)
    cfg=json.loads((folder/'camera.json').read_text())
    if abs(cfg['yaw']-room['yaw'])>.00001 or abs(cfg['pitch']-room['pitch'])>.00001:
        raise ValueError('View orientation has changed')
    if not suite and any(abs(room[k]-cfg[k])>.0001 for k in ('x','y','z','fov')):
        raise ValueError('Camera moved, render again')
    depth=np.load(folder/'depth.npy')
    h,w=depth.shape
    image=Image.open(folder/'aksara.png')
    if image.size!=(w,h):raise ValueError('Unaligned depth and colour')
    if name=='compact':
        # A 2x2 footprint shares one Gaussian. Keep foreground at silhouettes
        # so the depth never lands in the gap between a pillow and the wall.
        if w%2 or h%2:raise ValueError('Compact mode needs even dimensions')
        h,w=h//2,w//2
        block=depth.reshape(h,2,w,2)
        near=block.min(axis=(1,3))
        far=block.max(axis=(1,3))
        depth=np.where(far-near<.045,block.mean(axis=(1,3)),near)
        image=image.resize((w,h),Image.Resampling.LANCZOS)
    # Leave sky and through-window vegetation to the original interactive engine.
    valid=np.isfinite(depth)&(depth>.08)&(depth<5.5)
    z=np.where(valid,depth,0)
    z=np.round(z*2048).astype('<u2')
    focal=h*.5/math.tan(math.radians(cfg['fov']*.5))
    header=struct.pack('<4sHHffffff', b'WGS1',w,h,cfg['x'],cfg['y'],cfg['z'],cfg['yaw'],cfg['pitch'],focal)
    # Horizontal depth deltas compress smooth surfaces. Colour compression is independent of depth.
    diff=np.diff(z,axis=1,prepend=np.zeros((h,1),dtype='<u2'))
    base=dest/('aksara-'+name)
    base.with_suffix('.wgs').write_bytes(gzip.compress(header+diff.tobytes(),compresslevel=6,mtime=0))
    image.convert('RGB').save(base.with_suffix('.webp'),quality={'full':96,'compact':91}.get(name,88),method=5)
    print(name,w,h,int(valid.sum()),sum(base.with_suffix(ext).stat().st_size for ext in ['.wgs','.webp']))
