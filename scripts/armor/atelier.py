"""Surface station charts, hand-tooled relief atlas and game-space material response."""
import numpy as np
import zlib,struct,tempfile
# Signed UVs are internal markers for parametric grid charts. They are resolved before making meshes.
def plateType(c):
    if type(c)==str:c=tone(c)
    r,g,b=c[:3]
    if r>.065 and r>g*1.27 and g>b*1.51 and r>b*2.01:return 0 if r>.265 else 3
    if max(r,g,b)<.10:return 4 if heavy else 2
    if r>g*1.39 and r>b*1.447:return 3 if role=='R' else 4
    if b>r*1.52 and g>r*1.31 and not heavy:return 2
    if max(r,g,b)>.513 and min(r,g,b)>.25:return 4
    if heavy:return 4
    return 3 if role=='R' else 2

def gridmap(rows,ramps,loop,join):
    h=len(rows);w=len(rows[0])
    if w<2 or h<2:return None
    idx=plateType(ramps[h//2][w//2])
    def station(length,close,other,otherCount,xAxis):
        temp=[0.]
        for i in range(length-1+int(close)):
            b=(i+1)%length
            L=0
            for j in other:
                u,v=(rows[j][i],rows[j][b]) if xAxis else (rows[i][j],rows[b][j])
                L+=(B.pts[u]-B.pts[v]).length
            temp.append(temp[-1]+max(.000026,L/otherCount))
        pixels=(384 if xAxis else 310)
        ext=min(pixels,max(temp[-1]*2012.,min(pixels,(length+1)*1.59+9.)))
        coords=[(v/temp[-1]-.5)*ext for v in temp]
        def val(x):
            if xAxis:return -2-((idx+.5)/5+x/2304)
            return -2-(192+x)/2304
        return [(val(a),val(b)) for a,b in zip(coords,coords[1:])]
    xx=[0,w//2,w-1];yy=[0,h//2,h-1]
    return station(w,loop,yy,3,True),station(h,join,xx,3,False)

def faceChart(pts,zone):
    # planar caps and tiny inlays use their own planar projections, scaled in real centimetres
    a=pts[0];e=max((p-a for p in pts[1:]),key=lambda p:p.length_squared).normalized()
    n=max((e.cross(p-a) for p in pts[1:]),key=lambda p:p.length_squared).normalized()
    f=n.cross(e)
    if n.length<.95:return [((zone+.5)/5+.02*cos(TAU*j/len(pts)),.082+.02*sin(TAU*j/len(pts))) for j in range(len(pts))]
    mid=sum(pts,V())/len(pts)
    width=max((q-mid).length for q in pts)
    scale=sat(.075/max(width,.00001),.01,1.217)
    coords=[((zone+.5)/5+(q-mid).dot(e)*scale,192/2304+(q-mid).dot(f)*scale) for q in pts]
    return coords
def preparePaint(block):
    # 12 hero patterns above five 460 by 384 microtexture strips.
    glass=set()
    for a,b in block.glass:glass.update(range(a,b))
    pos=0
    for face,material in zip(block.faces,block.kinds):
        n=len(face)
        if material==2:
            u,v=block.uv[pos]
            c=block.cols[pos]
            if u< -1:
                coords=[(-2-u,-2-v) for u,v in block.uv[pos:pos+n]]
            elif u==v==0:
                coords=faceChart([block.pts[i] for i in face],1 if face[0] in glass else plateType(c))
            else:
                coords=[(u,1-(1-v)*2048/2304) for u,v in block.uv[pos:pos+n]]
            if face[0] in glass:
                coords=faceChart([block.pts[i] for i in face],1)
            block.uv[pos:pos+n]=coords
            for k in range(pos,pos+n):
                r,g,b,a=block.cols[k]
                lift=1.147 if v!=0 and u>=0 else 1.062
                y=r*.26+g*.635+b*.105
                # retain the cool hue of contact shadows and the warm bounce on gold
                grade=lift*(.955+.088*sat(y*1.8))
                block.cols[k]=tuple(sat((y+1.085*(i-y))*grade) for i in (r,g,b))+(a,)
        pos+=n

def guardCharts(ob):
    me=ob.data
    me.calc_loop_triangles()
    uv=me.uv_layers.active.data
    # Detect quantisation collapse before writing 16-bit runtime UVs.
    bad=set()
    for tri in me.loop_triangles:
        ux,uy,z=[uv[j].uv for j in tri.loops]
        x1,y1=round(ux.x*65535),round(ux.y*65535)
        x2,y2=round(uy.x*65535),round(uy.y*65535)
        x3,y3=round(z.x*65535),round(z.y*65535)
        if not (x2-x1)*(y3-y1)-(x3-x1)*(y2-y1):bad.add(tri.polygon_index)
    for i in bad:
        f=me.polygons[i]
        n=len(f.vertices)
        u,v=uv[f.loop_start].uv
        su,sv=sat(u,.004,.996),sat(v,.004,.996)
        r=.00234
        for k,j in enumerate(f.loop_indices):
            uv[j].uv=(su+r*cos(TAU*k/n),sv+r*sin(TAU*k/n))
    ob['补展端面']=len(bad)
    ob['工艺']='沿弧长展纹，微纹共用区，三视图裁片与独立金工表面'

def artpng(path,t):
    # RGB rows, no colour transform or application-specific encoding
    def chunk(kind,data):
        return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data))
    h,w=t.shape[:2]
    rows=b''.join(b'\0'+np.ascontiguousarray(row).tobytes() for row in t)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2 if t.ndim==3 else 0,0,0,0))+chunk(b'IDAT',zlib.compress(rows,3))+chunk(b'IEND',b''))

_NORMAL_PATH=None
def masterSwatch(canvas):
    global _SWATCH_PATH,_FINISH_PATH,_NORMAL_PATH
    out=Path(_SWATCH_DIR.name)
    _SWATCH_PATH=out/'工艺彩绘.png';_FINISH_PATH=out/'遮蔽_粗糙_金属.png';_NORMAL_PATH=out/'雕纹法线.png'
    # Sixteen engraved fields plus a clear enamel stripe. Strip edge padding survives mipmaps.
    masks=[(89,128),(96,128),(133,108),(97,86),(189,2),(158,9),(149,22),(116,94),
           (151,6),(174,4),(149,20),(98,142),(81,155),(46,55),(178,0),(147,8),(103,125)]
    orm=np.full((2304,2304,3),255,np.uint8)
    height=np.zeros((2304,2304),np.float32)
    def encode(a):return np.clip(np.rint(a),0,255).astype('uint8')
    def gauss(x,w=1):return np.exp(-(x/w)**2)
    def wave(x):return np.sin(x*TAU)
    def mod(x,r):return (x+.5*r)%r-.5*r
    def noise(x,y,f,s=0):
        a=x/f;b=y/f
        i=np.floor(a);j=np.floor(b)
        k=(a-i);k=k*k*(3-2*k)
        h=(b-j);h=h*h*(3-2*h)
        def value(i,j):return 2*((np.sin(i*127.1+j*311.7+s*23.13)*43758.5453123)%1)-1
        return (value(i,j)*(1-k)+value(i+1,j)*k)*(1-h)+(value(i,j+1)*(1-k)+value(i+1,j+1)*k)*h
    for index,(r,m) in enumerate(masks):
        if index<12:
            l=index%4*576;t=index//4*640;w,h=576,640
        else:
            l=round((index-12)*2304/5);t=1920;w=round((index-11)*2304/5)-l;h=384
        label=canvas[t:t+h,l:l+w]
        y,x=np.mgrid[0:h,0:w].astype(float)
        rough=noise(x,y,5,3)
        grain=noise(x*.42,y*2.91+.793*x,7,31)
        brush=noise(x*.81+y*.42,y*.67-x*.31,23,17)
        pin=noise(x,y,1.91,3)
        d=np.minimum(np.minimum(y,h-y),np.minimum(x,w-x))
        fade=np.clip((d-4)/17.,0,1)
        delta=label.astype(float)-236 if index<12 else np.zeros_like(y)
        # The height field is kept independent of the painted edge light.
        z=pin*.118+grain*.137+brush*.38+rough*.144
        if index in (0,1,2,3,7,11,12,14,15,16):
            z+=.276*noise(x+y*.36,y-.531*x,19.44,13)
        if index in (0,1,2,11,12,16):
            # faceted metal, debossed hairlines and a broken burnishing pass
            gouge=gauss(mod(y*.56+x*.184+1.24*wave(x/293),54),.827)*np.clip(brush*4-1,0,1)
            z+=.193*grain-.857*gouge
            if index==2:z+=.338*noise(x+brush*1.17,y-grain*.731,13.4,8)
            if index==12:
                line=mod(y-3.5*wave(x/63.),68)
                q=np.abs(line)-18
                stamp=gauss(np.abs(mod(x,56))+.76*np.abs(line)-13.5,1.66)
                z=z*.41+fade*(.453*stamp+.274*gauss(q,1.762)-.319*gauss(q+2.15,1.138))
                delta=2.19*grain+3.23*brush-11.67*stamp+3.83*pin-6.23*gauss(q,1.911)
            if index==16:delta=2.81*grain+4.23*brush+4.89*rough-16*gouge
        if index in (4,5,6,10,14):
            # Warp and weft cross in a repeating broken twill.
            u=x+.46*y;v=y-.57*x
            thread=.516*wave(u/6.7+.057*wave(v/7.55))+.346*wave(v/6.073)*np.cos(.71*u)
            z=z*.69+thread
            if index==14:delta=6*thread+4.39*rough+3.88*pin+4.22*grain
        if index in (8,9,15):
            pores=gauss(rough+.22*noise(x,y,14.5),.191)
            z=z*.76+.92*rough-.263*pores
            if index==15:delta=6.1*rough-8.13*pores+4.51*brush+2.73*grain
        if index==13:
            # Facet cuts are modelled. Keep the enamel smooth, with a cool internal sheen.
            z=z*.068
            delta=3.2*brush+2.3*wave((x-y*.292)/71.5)+2.5*grain
        if index in [1,3,5,6,7,9,10,11]:
            filtered=(delta+np.roll(delta,1,axis=0)+np.roll(delta,-1,axis=0)+np.roll(delta,1,axis=1)+np.roll(delta,-1,axis=1))*.2
            z+=filtered*.044
        if index==7:
            # Small stepped bosses under the scale lip.
            q=mod(y,41);a=mod(x+np.floor((y+20.5)/41)*16.7,33.4)
            z+=.45*gauss(q-.015*a*a+6,2.74)
        height[t:t+h,l:l+w]=z*fade
        if index<12:label[:]=encode(235.2+1.304*delta+1.619*grain)
        else:label[:]=encode(245.44+fade*delta)
        dst=orm[t:t+h,l:l+w]
        dst[:,:,0]=encode(254.-np.clip(-delta*.45,0,34)-10*np.clip(-z-.29,0,1))
        dst[:,:,1]=encode(r+brush*9.7+grain*6.991+pin*3.8-delta*.81)
        dst[:,:,2]=encode(m+brush*min(m*.11,11.13)+.226*delta)
    # Central height derivatives in the glTF tangent frame (positive green points up).
    gy,gx=np.gradient(height)
    nm=np.stack([-gx,gy,np.full_like(gx,1.067)],axis=-1)
    nm/=np.sqrt(np.sum(nm*nm,axis=-1,keepdims=True))
    artpng(_SWATCH_PATH,canvas)
    artpng(_NORMAL_PATH,encode(127.5+127.5*nm))
    artpng(_FINISH_PATH,encode(orm.reshape(1152,2,1152,2,3).mean(axis=(1,3))))
    return _SWATCH_PATH
def setNormal(mat):
    tree=mat.node_tree
    ns=tree.nodes
    b=next(t for t in ns if t.type=='BSDF_PRINCIPLED')
    for node in list(ns):
        if node.type=='BUMP':ns.remove(node)
    nm=ns.new('ShaderNodeNormalMap');nm.location=(-253,-596)
    nm.uv_map='Handpaint';nm.inputs['Strength'].default_value=.735
    tex=ns.new('ShaderNodeTexImage');tex.location=(-779,-612)
    im=bpy.data.images.load(str(_NORMAL_PATH),check_existing=False)
    im.colorspace_settings.name='Non-Color'
    im.pack();im.filepath='//'+_NORMAL_PATH.name
    tex.image=im;tex.label='浮雕 ｜ 切线空间'
    tree.links.new(tex.outputs[0],nm.inputs['Color'])
    tree.links.new(nm.outputs[0],b.inputs['Normal'])
    node=next(t for t in ns if t.type=='SEPARATE_COLOR')
    mix=ns.new('ShaderNodeMixRGB');mix.location=(-116,549);mix.label='浅沟遮蔽';mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=.84
    paint=b.inputs['Base Color'].links[0].from_socket
    tree.links.new(paint,mix.inputs[1]);tree.links.new(node.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],b.inputs['Base Color'])
