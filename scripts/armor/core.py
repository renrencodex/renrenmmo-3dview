"""人人大陆 · 七部位成衣制作。长度按厘米，人物坐标为 X 左、Y 上、Z 前。"""
import bpy
import sys,os,math,json,struct,hashlib,re,time
from math import sin,cos,pi,sqrt,atan2,exp,floor,ceil,radians
from mathutils import Vector,Matrix,Quaternion
from pathlib import Path
V=Vector
BASE=Path(__file__).resolve().parent
def read(f):
    return json.loads(Path(f).read_text(encoding='utf-8-sig'))
def write(f,obj):
    p=Path(f)
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def sat(t,a=0,b=1):
    return max(a,min(b,t))
def lerp(a,b,t):
    return a+(b-a)*t
def ease(a,b,x):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)
def line(a,b,x):
    return sat((x-a)/(b-a))
def sgn(x):
    return 1 if x>=0 else -1
def powc(x,p):
    return sgn(x)*abs(x)**p
def bell(v,w):
    return exp(-((v/w)**2))
def tone(c,k=1):
    if type(c)==str:
        c=[int(c[j:j+2],16)/255 for j in (0,2,4)]
        c=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c]
    return tuple(sat(a*k) for a in c[:3])
def oddColor(c):
    return tuple(c[:3])+(1.,)
def curve(arr,t):
    if t<=arr[0][0]:return arr[0][1:]
    for a,b in zip(arr,arr[1:]):
        if t<=b[0]:
            q=sat((t-a[0])/(b[0]-a[0]))
            return [lerp(x,y,q) for x,y in zip(a[1:],b[1:])]
    return arr[-1][1:]
def choose(x):
    return 'l' if x>=0 else 'r'
def coords(x,y,z):
    return V((x*.01,-z*.01,y*.01))
def invcoords(p):
    return V((p[0]*100,p[2]*100,-p[1]*100))
def asmat(a):
    return Matrix([a[i:i+4] for i in range(0,16,4)]).transposed()
XYZ=Matrix.Rotation(pi/2,4,'X')
def mconv(a):
    return XYZ@a@XYZ.inverted()
def linmap(t,u,v):
    return lerp(u,v,sat(t))
def mixweights(a,b,t):
    if t<=0:return {a:1.}
    if t>=1:return {b:1.}
    if a==b:return {a:1.}
    return {a:1-t,b:t}
def weights(w):
    if isinstance(w,str):return {w:1.}
    d={k:t for k,t in w.items() if t>1e-5}
    if len(d)>4:d=dict(sorted(d.items(),key=lambda it:-it[1])[:4])
    n=sum(d.values())
    assert n>1e-6
    return {k:t/n for k,t in d.items()}
def weave(a,b,t):
    a=weights(a);b=weights(b)
    return weights({k:lerp(a.get(k,0),b.get(k,0),t) for k in sorted(set(a)|set(b))})
def body(p):
    x,y,z=p
    if y<110:return mixweights('pelvis','spine_01',ease(99,111,y))
    if y<123:return mixweights('spine_01','spine_02',ease(110,122,y))
    return mixweights('spine_02','spine_03',ease(123,136,y))
def leg(p):
    x,y,z=p
    d=choose(x)
    if y>79:return mixweights('pelvis','thigh_'+d,ease(HIP+5,HIP-12,y))
    if y<25:return mixweights('calf_'+d,'foot_'+d,ease(ANK+11,ANK+.5,y))
    return mixweights('calf_'+d,'thigh_'+d,ease(KNEE-5,KNEE+5,y))
def boot(p):
    x,y,z=p
    d=choose(x)
    if y>ANK+1:return mixweights('foot_'+d,'calf_'+d,ease(ANK+1,ANK+10,y))
    return mixweights('foot_'+d,'ball_'+d,ease(2.6,9.7,z))
def arm(p):
    x,y,z=p
    u=abs(x);d=choose(x)
    if u<ROOT+5:return mixweights('clavicle_'+d,'upperarm_'+d,ease(ROOT-4,ROOT+5,u))
    if u<WRIST-9:return mixweights('upperarm_'+d,'lowerarm_'+d,ease(ELBOW-5,ELBOW+5,u))
    return mixweights('lowerarm_'+d,'hand_'+d,ease(WRIST-4,WRIST+2,u))
def worldUV(x,y):
    return (sat(x/1536),sat(1-y/1024))
def sheet(name,u,t,guard=.045):
    block=panels[name]
    x,y,w,h=block['box']
    rows=block['rows']
    t=sat(t,.018,.982)
    idx=t*(len(rows)-1)
    i=int(idx);q=idx-i
    a,b=[lerp(v,k,q) for v,k in zip(rows[i],rows[i+1])]
    return worldUV(lerp(a,b,linmap(u,guard,1-guard)),y+(h-1)*t)
def lookup(fig,y):
    rows=fig['rows']
    i=sat((y-fig['box'][1])/4,0,len(rows)-1.001)
    j=int(i)
    return tuple(lerp(a,b,i-j) for a,b in zip(rows[j][1:],rows[j+1][1:]))
def turn(view,u,y,limit=None,half=None):
    fig=views[view]
    y=sat(y,fig['box'][1]+2,fig['box'][1]+fig['box'][3]-4)
    L,R=lookup(fig,y)
    c=fig['center']
    if view==1:c=(L+R)/2
    if half is not None:
        L=max(L,c-half);R=min(R,c+half)
    if limit is not None:
        L=c-limit
        R=c+limit
    return worldUV(lerp(L,R,linmap(u,.04,.96)),y)
def rawPanel(name,u,t,x0=.0,x1=1):
    x,y,w,h=panels[name]['box']
    return worldUV(x+linmap(u,x0,x1)*(w-1),y+sat(t,0,1)*(h-1))
# Each object holds a true set of closed polygon shells. UV seams are per loop.
class Block:
    def __init__(self,name):
        self.name=name
        self.pts=[];self.w=[];self.faces=[];self.uv=[];self.cols=[];self.kinds=[];self.smooth=[];self.glass=[];self.localToBind=None
    def pt(self,p,w):
        p=V(p)
        if self.localToBind is not None:p=self.localToBind(p)
        assert all(math.isfinite(c) for c in p)
        self.pts.append(coords(*p))
        self.w.append(weights(w(p) if callable(w) else w))
        return len(self.pts)-1
    def face(self,inds,surface,flat=False,flip=False):
        if len(set(inds))<3:return
        if isinstance(surface,str):surface=tone(surface)
        if len(surface)==2 and type(surface[0])==int and isinstance(surface[1],(list,tuple)) and len(surface[1])==len(inds):
            kind,uv=surface
            col=(1.,1.,1.)
        else:
            kind,uv,col=2,[(0.,0.)]*len(inds),surface
        if type(col)==list and type(col[0]) in (list,tuple):
            assert len(col)==len(inds)
            ramps=[oddColor(c) for c in col]
        else:ramps=[oddColor(col)]*len(inds)
        if flip:inds,uv,ramps=inds[::-1],uv[::-1],ramps[::-1]
        self.faces.append(inds);self.kinds.append(kind);self.cols.extend(ramps)
        self.uv.extend(uv);self.smooth.append(not flat)
    def make(self,rig,group):
        name='Outfit_'+self.name
        mesh=bpy.data.meshes.new(name+'_Surface')
        mesh.from_pydata(self.pts,[],self.faces)
        mesh.update()
        ob=bpy.data.objects.new(name,mesh)
        group.objects.link(ob)
        for m in MATS:mesh.materials.append(m)
        for f,k,s in zip(mesh.polygons,self.kinds,self.smooth):
            f.material_index=k
            f.use_smooth=s
        uv=mesh.uv_layers.new(name='Handpaint')
        uv.data.foreach_set('uv',[q for v in self.uv for q in v])
        color=mesh.color_attributes.new(name='Inlay',type='BYTE_COLOR',domain='CORNER')
        color.data.foreach_set('color',[v for col in self.cols for v in col])
        for name in sorted(set().union(*(set(w) for w in self.w))):
            assert name in rig.data.bones,name
            g=ob.vertex_groups.new(name=name)
            for j,w in enumerate(self.w):
                if name in w:g.add([j],w[name],'REPLACE')
        if self.glass:
            mesh['facet_ranges']=[v for pair in self.glass for v in pair]
        mod=ob.modifiers.new('角色骨骼','ARMATURE')
        mod.object=rig
        ob.parent=rig
        ob['slot']=self.name
        ob['set_id']=item['id']
        ob['item']=next(p['id'] for p in item['parts'] if p['slot']==self.name)
        if self.name=='feet':ob['heel_cm']=item['height']
        return ob

def use(name):
    global B
    B=pieces[name]
def painted(tex,mapper):
    def brush(a,t,j,coords):
        return tex,[mapper(i,h,a,j) for i,h in coords]
    return brush
def tube(rings,n,profile,w,paint,caps=None,smooth=True,flip=False,lock=True,ang=(0,2*pi)):
    # profile(angle, ring value, ring index, segment index) returns a point in game cm.
    nn=n if lock else n+1
    prev=None
    def edge(ids,col,rev=False):
        B.face(ids,col,True,flip!=rev)
    for l,r in enumerate(rings):
        ring=[]
        for j in range(nn):
            a=lerp(*ang,j/n)
            ring.append(B.pt(profile(a,r,l,j),w))
        if l:
            lower=rings[l-1]
            for j in range(n):
                k=(j+1)%nn
                a,b=lerp(*ang,j/n),lerp(*ang,(j+1)/n)
                coords=[(a,lower),(b,lower),(b,r),(a,r)]
                paintval=paint((a+b)/2,(lower+r)/2,l,coords) if callable(paint) else paint
                B.face([prev[j],prev[k],ring[k],ring[j]],paintval,not smooth,flip)
                if B.kinds[-1]==2:
                    zone=plateType(B.cols[-1])
                    left=(zone+.5)/5-.052;v=192/2304-.052
                    U=[(-2-left-.104*j/n,-2-left-.104*(j+1)/n)]
                    T=[(-2-v-.104*(l-1)/(len(rings)-1),-2-v-.104*l/(len(rings)-1))]
                    layFinish((U,T),0,0,flip)
        elif caps is not None:
            edge(ring,caps,True)
        prev=ring
    if caps is not None:edge(prev,caps)
def span(n,start=0,end=1):
    return [lerp(start,end,i/n) for i in range(n+1)]
def shell(yvals,n,form,w,paint,caps=None,power=1,smooth=True):
    def func(a,y,k,j):
        x,z,r,d=form(y,k)
        return (x+r*powc(sin(a),power),y,z+d*powc(cos(a),power))
    tube(yvals,n,func,w,paint,caps,smooth)
def ringY(x,y,z,r,d,h,w,col,profile=None,n=20,power=1):
    if profile is None:profile=[(.0,.956),(.18,1),(.79,1),(1,.967)]
    path=[y+(t-.5)*h for t,q in profile]
    def shape(t,k):
        q=profile[k][1]
        return x,z,r*q,d*q
    shell(path,n,shape,w,col,tone(col,.61),power)
def bead(pos,scale,w,col,n=10,steps=6,flat=False,angle=0):
    def fn(a,t,k,j):
        q=cos(t);rx,ry,rz=scale
        x=rx*q*sin(a);y=ry*sin(t);z=rz*q*cos(a)
        return pos[0]+x*cos(angle)-y*sin(angle),pos[1]+x*sin(angle)+y*cos(angle),pos[2]+z
    tube(span(steps,-pi*.476,pi*.476),n,fn,w,col,col,not flat)
def cord(points,radii,w,col,n=8,flat=False,axis=None):
    pts=[V(p) for p in points]
    if len(pts)<2:return
    if isinstance(radii,(int,float)):radii=[radii]*len(pts)
    frames=[]
    for i,p in enumerate(pts):
        normal=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if not frames:
            ref=V(axis) if axis else V((0,0,1))
            if abs(ref.dot(normal))>.965:ref=V((0,1,0))
            if abs(ref.dot(normal))>.965:ref=V((1,0,0))
            a=ref.cross(normal).normalized()
        else:
            u=frames[-1][0]
            a=(u-normal*normal.dot(u)).normalized()
            if a.length<.1:a=normal.orthogonal().normalized()
        b=normal.cross(a).normalized()
        frames.append((a,b))
    def fn(a,t,k,j):
        rx,ry=radii[k] if isinstance(radii[k],(tuple,list)) else (radii[k],radii[k])
        u,v=frames[k]
        return pts[k]+u*rx*cos(a)+v*ry*sin(a)
    tube(list(range(len(pts))),n,fn,w,col,col,not flat)
def manyedge(pts,z,depth,w,color,trim=None,edge=.33):
    # Convex relief, visible on its front, rear and bevels.
    x0=sum(p[0] for p in pts)/len(pts);y0=sum(p[1] for p in pts)/len(pts)
    if sum(pts[j][0]*pts[(j+1)%len(pts)][1]-pts[j][1]*pts[(j+1)%len(pts)][0] for j in range(len(pts)))<0:pts=pts[::-1]
    def fn(a,t,k,j):
        q=(.89,1,1,.88)[k];x,y=pts[j]
        return lerp(x0,x,q),lerp(y0,y,q),z+depth*t
    tube([-.55,-.33,.31,.55],len(pts),fn,w,lambda a,t,j,vals:trim if j==3 and trim else tone(color,.86 if j==2 else .62),color,False)
def gem(pos,r,w,color,aspect=1,n=6):
    x,y,z=pos
    manyedge([(x+r*sin(2*pi*i/n),y+r*aspect*cos(2*pi*i/n)) for i in range(n)],z,r*.38,w,metal,shine)
    bead((x,y,z+.25*r),(.7*r,.71*r*aspect,.39*r),w,color,n,4,True)
def tassel(pos,len_,scale,w,col):
    x,y,z=pos
    bead(pos,(scale,scale,scale),w,metal,8,4)
    ringY(x,y-.23*len_,z,scale*.9,scale*.9,scale*1.2,w,shine,n=8)
    for j in range(5):
        t=j/4-.5
        cord([(x+t*scale,y-len_*.22,z),(x+t*scale*1.85,y-len_*.6,z+scale*.2),(x+t*scale*2.4,y-len_+abs(t)*scale,z+scale*.54)],[.2*scale,.46*scale,.38*scale],w,tone(col,.72+.28*(j%2)),5)

def lipY(x,y,z,r,d,h,w,col,n=20,power=1,gauge=.67):
    # A folded rim, with returns on the inside and a free opening in the centre.
    path=[(-.39,-gauge),(-.5,-gauge*.57),(-.5,-gauge*.26),(-.26,0),(.29,0),(.5,-gauge*.21),(.5,-gauge*.69),(.39,-gauge),(-.39,-gauge)]
    def wall(a,t,k,j):
        v,t=path[k]
        return x+(r+t)*powc(sin(a),power),y+h*v,z+(d+t)*powc(cos(a),power)
    def coating(a,t,j,uv):
        return tone(col,[.61,.76,.96,1,1.13,.85,.61,.31][j-1])
    tube(list(range(len(path))),n,wall,w,coating,None)
