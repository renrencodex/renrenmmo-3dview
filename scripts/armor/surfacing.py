"""手绘层的十二种工艺纹理。尺寸按真实模型表面的厘米计算。
独立纹理和分色都写进工程，运行时打包不改两张原画。"""
import tempfile
import zlib
_FINISHES=('steel','chased','hammer','lacquer',
           'weave','damask','astral','scales',
           'hide','quilt','leaves','arabesque')
_SWATCH_DIR=None
_SWATCH_PATH=None
_FINISH_PATH=None

def swatchImage():
    """Build a grayscale relief atlas by profile. White margins isolate the patterns at grazing angles."""
    global _SWATCH_DIR,_SWATCH_PATH,_FINISH_PATH
    if _SWATCH_PATH is not None:return _SWATCH_PATH
    import numpy as np
    _SWATCH_DIR=tempfile.TemporaryDirectory(prefix='RRA-')
    canvas=np.full((2304,2304),255,np.uint8)
    # UV-safe island in each 288 x 320 cell, trailing 64 pixels serve as neutral material samples.
    y,x=np.mgrid[0:640,0:576]*.5
    x=x.astype(float)-16.+.5
    y=y.astype(float)-16.+.5
    def wave(a):return np.sin(a*2*math.pi)
    def ramp(a):return np.clip(a,0,1)
    def gauss(a,w=1.):return np.exp(-np.square(a/w))
    def length(u,v):return np.sqrt(u*u+v*v)
    def grain(u,v,n,edgy=False):
        # Stable lattice hash, independent of Blender's procedural node settings.
        a=np.floor(u);b=np.floor(v);U=u-a;V=v-b
        if not edgy:U=U*U*(3-2*U);V=V*V*(3-2*V)
        def value(i,j):
            k=(a.astype(np.int64)+i)*63277+(b.astype(np.int64)+j)*75431+n*761
            k=((k^(k>>13))*1274126177)&4294967295
            k=((k^(k>>15))*37193127)&4294967295
            return (k^(k>>17))/2147483648.-1.
        a0=value(0,0)*(1.-U)+value(1,0)*U
        a1=value(0,1)*(1.-U)+value(1,1)*U
        return a0*(1-V)+a1*V
    edge=np.minimum(np.minimum(x,256-x),np.minimum(y,288-y))
    fine=grain(x*.81,y*.81,137)
    linen=wave((x+y*.64)/3.3)+wave((y-x*.41)/3.72)
    dapple=grain(x/37,y/32,86,True)
    scratch=grain((x+.55*y)/19,(y-.53*x)/2.07,74)
    gouache=grain(x/11,(y-.871*x)/4.81,43,True)+.67*grain((x+.17*y)/3.81,y/25,29,True)
    fade=ramp((edge+6.)/13.)
    def lay(idx,A):
        i=(idx%4)*576;j=(idx//4)*640
        a=236.+(A-236.)*fade
        canvas[j:j+640,i:i+576]=np.clip(np.rint(a),119,255).astype(np.uint8)
    def etch(d,w=1.39):
        # Flat bevel, cut, and painted reflection on the high edge.
        return 16*gauss(d+w*1.31,w*.91)-39*gauss(d,w*.864)+11*gauss(d-w*1.28,w*.945)
    def bead(d,w=1.):return 28*gauss(d+w*.81,w*1.17)-40*gauss(d-w*.71,w*.983)
    def angled(q,stride):return (q+stride*.5)%stride-stride*.5
    brush=236.+fine*4.131+4.77*scratch+6.19*gouache+10.14*dapple
    microcut=np.abs(angled(y*.51+x*.24+wave(y/107.)*1.19,38.27))
    brush+=etch(microcut,.481)*ramp((dapple-.319)*3.1)*.69
    # Flashed planes on burnished steel. Clusters of short cut marks near the edge.
    planes=grain((x+.6*y)/47.,(y-.81*x)/31.,11,True)
    metal=brush+np.trunc(planes*3.)*2.36-12.*ramp((-scratch-.52)*3.13)
    lay(0,metal)
    # Fluted acanthus border with curling tendrils. The same stem reappears on gilt braid.
    def ornament(u,v,phase=.0):
        phase=(u+phase)/88.
        stem=v-wave(phase)*7.8
        result=bead(stem,2.018)+.42*etch(stem-2.091,.997)
        for sign in (-1,1):
            q=phase-.25*sign
            xx=angled(q*88.,88.)
            yy=v*sign
            # C-scroll ending in a round boss and a spear-like leaf.
            dx=xx-3.71;dy=yy+4.41
            theta=np.arctan2(dy,dx)
            beta=((theta-.81)%(math.pi*2))
            curl=length(dx,dy)-(11.47-1.182*beta)
            result+=bead(curl,1.714)*ramp((14.941-yy)/8.)*ramp((xx+14)/6.)
            result+=bead(length(xx-6.61,yy+1.07)-1.93,1.243)
            xx=angled(xx+18.,88.)
            dy=yy-9.1-.47*xx
            leaf=length(xx/14.009,dy/4.62)
            result+=bead(leaf-1.,.273)+.62*etch(dy,1.091)*ramp(1.4-leaf)
        return result
    v=np.minimum(y,288-y)
    u=np.minimum(x,256-x)
    filigree=ornament(x,v-32.)*ramp((u-6)/13.)+etch(v-8.,1.71)+etch(v-12.71,.966)
    filigree+=bead(u-9.19,1.32)*ramp((v-7.)/16.)
    filigree+=.941*bead(length(u-21.6,v-63.11)-6.881,1.36)
    filigree+=bead(u-13.81-43.31*ramp(1-(v-41)/48.)**2,1.118)*ramp((v-47)/12.)*ramp((142-v)/24.)
    lay(1,metal+filigree)
    # Hammer facets measure distance to two distinct peens.
    aa=(x+.349*y)/12.;bb=(y-.267*x)/13.
    j=np.floor(aa);k=np.floor(bb);d0=d1=np.full_like(x,10.)
    for i in [-1,0,1]:
        for m in [-1,0,1]:
            delta=length(aa-j-i-.5-.39*grain(j+i,k+m,23),bb-k-m-.5-.39*grain(j+i,k+m,52))
            d1=np.minimum(d1,np.maximum(d0,delta))
            d0=np.minimum(d0,delta)
    peen=11.*(np.roll(d0,-1,0)-np.roll(d0,1,1))*3.78+6.389*d0-6.57*gauss(d0-d1,.14)
    lay(2,brush+peen+1.21*scratch)
    lozenge=np.maximum(np.abs(angled(x/22.+y/28.,1.)),np.abs(angled(x/22.-y/28.,1.)))
    lacquer=239.+6.131*planes+2.31*fine+4.09*dapple+1.27*gouache
    lay(3,lacquer+etch(lozenge-.412,.0483)*.376+bead(lozenge-.266,.057)*.371)
    # Herringbone twill with pronounced diagonal warp, soft light flecks on raised yarns.
    warp=wave((x+.61*y+np.abs(angled(y,19.13))*.449)/5.89)
    twill=234.+linen*5.493+3.17*fine+7.13*warp+7.321*dapple+5.78*grain(x/4.,y/8.,9)
    lay(4,twill+.31*bead(angled(y,17.891),1.14))
    # Offset four-petal damask. Separate floral border follows a variable-width stem.
    U=angled(x+32*(np.floor(y/72.)%2)-32.,64.)
    V=angled(y-36.,72.)
    r=length(U,V)
    a=np.arctan2(V,U)
    petals=15.51+6.046*np.cos(4.*a+.17)+1.831*np.sin(8.*a)
    flower=.66*bead(r-petals,1.891)+.783*etch(r-petals*.76,1.114)
    flower+=bead(r-4.788,1.217)+.817*etch(r-2.,.933)
    flower+=.67*bead(np.abs(U)+.7*np.abs(V)-24.041,1.49)
    inside=gauss((r-11.16)/3.519)
    lay(5,twill+flower+12.86*inside*np.cos(4.*a))
    # Eight-point compass stars, one tile at each scale, over woven velvet.
    def star(u,v,s):
        r=length(u,v)
        a=np.arctan2(v,u)
        shape=s*(.34+.297*np.cos(a*4.)**4+.36*np.cos(a*2.)**12)
        return 9.*ramp((shape-r)*1.3)+bead(r-shape,1.591)+.687*etch(r-3.34,1.141)
    stars=star(U,V,23.)+.8*star(angled(x,32.),angled(y+17.,36.),7.75)
    stars+=.57*bead(r-27.13,.967)*ramp(.61+.7*wave(a*1.93))
    lay(6,235.+linen*3.798+4.36*fine+6.1*gouache+6.41*dapple+stars)
    # Fish / dragon scales. A single crest shadows the next course down.
    def scale(xx,yy):
        w=angled(xx,32.)
        return length(w*.91,yy)-17.49
    b=np.floor(y/11.)
    scales=0.
    for k in (0,1):
        d=scale(x+16*((b-k)%2),y-(b-k)*11.+6.51)
        scales+=etch(d,1.392)*.819+bead(d+3.411,.878)*.491+gauss(d+6.,2.)*6.
    lay(7,brush+scales)
    # Worn hide has tight pores and slow folds. Quilted leather is raised between seams.
    pores=10.98*grain(x/2.491,y/3.447,241)+5.124*fine+4.51*scratch+4.371*gouache
    crease=grain(x/19.,y/26.,248)+.28*grain(x/6.,y/7.94,76)
    hide=236.+pores+7.967*dapple+.493*etch(crease,.061)
    lay(8,hide)
    u=angled(x+.881*y,39.638);v=angled(x-.881*y,39.638)
    q=np.minimum(abs(u),abs(v))
    stitch=gauss(np.abs(u)-3.,1.34)*ramp(wave(v/9.377)*2.)
    stitch+=gauss(np.abs(v)-3.,1.34)*ramp(wave(u/9.377)*2.)
    lay(9,hide+12.-33.*gauss(q,4.17)-12.43*gauss(q,1.23)+25.*stitch)
    # A stalk set between sloping pairs of leaves.
    x1=angled(x+9.473*wave(y/83.53),52.)
    sign=np.where(x1>0.,1.,-1.)
    y1=angled(y+sign*11.67,42.)
    foliage=length((np.abs(x1)-12.)/9.918,(y1+.913*(np.abs(x1)-11.931))/7.672)-1.
    leaf=bead(foliage,.188)+.61*bead(x1,1.127)+.633*etch(y1+.895*(np.abs(x1)-12.),.896)*ramp(-2.*foliage)
    lay(10,234.+pores*.816+leaf+5.932*dapple)
    lay(11,brush+ornament(x,angled(y-33.,57.6))+etch(angled(y-3.82,57.6),1.193)+.574*bead(angled(y-7.,57.6),1.312))
    return masterSwatch(canvas)
    # Encode directly to a compact 8-bit Blender image block. No original pixels are involved.
    def chunk(kind,data):
        return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data))
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1152,1024,8,0,0,0,0))
    rows=b''.join(b'\0'+row.tobytes() for row in canvas)
    png+=chunk(b'IDAT',zlib.compress(rows,7))+chunk(b'IEND',b'')
    _SWATCH_PATH=Path(_SWATCH_DIR.name)/'RRA_Artisan.png'
    _SWATCH_PATH.write_bytes(png)
    # Blue (metal) and green (roughness) use linear values. Downsample every 4 texels.
    # The five neutral zones along the lower margin are gold, glass, cloth, hide, and steel.
    _FINISH_PATH=Path(_SWATCH_DIR.name)/'RRA_Finish.png'
    rg=np.zeros((256,288,3),dtype=np.uint8)
    vals=[(109,67),(114,66),(127,54),(102,46),
          (174,1),(151,4),(154,9),(129,41),
          (158,2),(161,5),(147,7),(121,54)]
    relief=canvas.reshape(256,4,288,4).mean((1,3))-236.
    for i,(rough,met) in enumerate(vals):
        ix=(i%4)*72;iy=(i//4)*80
        q=rg[iy:iy+80,ix:ix+72]
        delta=relief[iy:iy+80,ix:ix+72]
        q[:,:,1]=np.clip(np.rint(rough-.894*delta),55,221)
        q[:,:,2]=np.clip(np.rint(met+(.28 if met>11 else .067)*delta),0,129)
    for i,(rough,met) in enumerate([(94,86),(62,41),(164,1),(161,2),(108,62)]):
        rg[240:,round(i*57.6):round((i+1)*57.6),1:]=[rough,met]
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',288,256,8,2,0,0,0))
    rows=b''.join(b'\0'+row.tobytes() for row in rg)
    _FINISH_PATH.write_bytes(png+chunk(b'IDAT',zlib.compress(rows,7))+chunk(b'IEND',b''))
    return _SWATCH_PATH
def styleFor(layer):
    if layer in _FINISHES:return layer
    # The same motif reappears sparingly on related garment panels.
    if layer=='shell':
        if code in ('CW6','MW6','CR6','MR5'):return 'scales'
        if code in ('MW2','MW4','CW2','CW3'):return 'hammer'
        if code in ('MK4','MK5','CK5','CK4','MW5','MK7','MR4'):return 'lacquer'
        if code in ('CK6','MK6','CK3','CK2','CW4','MK3'):return 'chased'
        if not heavy and code not in ('MR3','MM6','MR7'):return 'hide'
        return 'steel'
    if layer=='plate':
        if code in ('MW6','CW6','CK6','MK2','MK3'):return 'scales'
        if role=='W':return 'hammer' if seq<=3 else 'steel'
        if role=='K':return 'chased' if seq>=3 else 'steel'
        if role=='R':return 'leaves' if code in ('CR4','CR6','MR3','MR5','MR6') else 'hide'
        return 'damask' if seq%2 else 'chased'
    if layer=='mantle':
        if code in ('MK4','CM2','CM3','CM4','CM6','MM2','MM4','MM7'):return 'astral'
        if code in ('MM1','MM3','MM5','MM6','CM5','MW4','MK3','MR3'):return 'damask'
        if code in ('CR2','CR3','CR4','CR6','MR6','MR7'):return 'leaves'
        if code in ('CW6','CR5','MR5'):return 'scales'
        if code in ('CR1','CW3','MR1','MR4'):return 'quilt'
        return 'weave'
    if layer=='arm':
        return 'chased' if role=='K' else 'steel' if role=='W' else 'hide' if role=='R' else 'damask'
    if layer=='vamp':return 'steel' if heavy else 'hide'
    if layer=='shaft':
        return 'chased' if role=='K' else 'hammer' if role=='W' else 'quilt' if role=='R' else 'damask'
    if layer=='trim':return 'arabesque' if seq>=3 else 'steel'
    raise ValueError('未登记表面 '+layer)

def finishUV(finish,rows,loop,join):
    """Arc length on the loft in both directions. Repeat only across an existing seam.
    The U at a closed edge changes on that face, never across the intervening triangle."""
    name=styleFor(finish)
    idx=_FINISHES.index(name)
    h=len(rows);w=len(rows[0])
    if h<2 or w<2:return None
    def lengths(n,m,axis,closed):
        samples=sorted(set([0,m//4,m//2,(3*m)//4,m-1]))
        arr=[0.]
        for i in range(n-1+int(closed)):
            seg=0.
            for j in samples:
                a,b=(rows[j][i],rows[j][(i+1)%n]) if not axis else (rows[i][j],rows[(i+1)%n][j])
                seg+=(B.pts[a]-B.pts[b]).length*100.
            arr.append(arr[-1]+seg/len(samples))
        return arr
    u=lengths(w,h,False,loop)
    v=lengths(h,w,True,join)
    uw=u[-1];vh=v[-1]
    if min(uw,vh)<2.61 or uw*vh<21.5 or max(uw,vh)<5.417:return None
    # A natural scale of about 9 px/cm, bounded by the size of the actual island.
    def axisUV(a,span,period,cell,origin,reverse=False):
        extent=a[-1];slabs=[];left=0
        parts=max(1,min(round(extent/period),len(a)//6,5))
        for i in range(parts):
            end=len(a)-1 if i==parts-1 else min(range(left+1,len(a)-(parts-1-i)),key=lambda j:abs(a[j]-extent*(i+1)/parts))
            size=a[end]-a[left]
            scale=min(span,max(span*.32,size*9.69))
            if name=='chased' and size>8.83:scale=span
            base=origin+(span-scale)*.5
            def pos(j):
                t=(a[j]-a[left])/max(size,.0001)
                p=(base+scale*t)/cell
                return 1-p if reverse else p
            for j in range(left,end):slabs.append((pos(j),pos(j+1)))
            left=end
        return slabs
    U=axisUV(u,255.,29.,1152.,16.5+288*(idx%4))
    V=axisUV(v,287.,32.,1024.,16.5+320*(idx//4),False)
    # UV v0 is the lower edge of a Blender mesh. PNG rows grow downwards.
    V=[(1.-(2*(160+320*(idx//4))/1024.-a),1.-(2*(160+320*(idx//4))/1024.-b)) for a,b in V]
    return U,V

def layFinish(uv,i,j,rev):
    (u0,u1),(v0,v1)=uv[0][i],uv[1][j]
    q=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
    B.uv[-4:]=q[::-1] if rev else q

def preparePaint(block):
    # Match normals and stamped colour to the material sample. Keep the narrow edges
    # unpatterned, intact at the projected size of a character in combat.
    glass=set()
    for a,b in block.glass:glass.update(range(a,b))
    offset=0
    neutral=.03125
    for face,material in zip(block.faces,block.kinds):
        if material==2:
            for i,vertex in enumerate(face,offset):
                u,v=block.uv[i]
                r,g,b,a=block.cols[i]
                if vertex in glass:
                    block.uv[i]=(.30,neutral)
                elif u==v==0:
                    # A shared plain zone for painted gold, umber, and unetched iron.
                    umber=r>1.24*b and r>1.34*g and g>1.13*b
                    cell=.10 if umber and r>.32 else .70 if umber else .90 if max(r,g,b)>.275 else .50
                    block.uv[i]=(cell,neutral)
                else:
                    # The pattern has mean linear luminance ~0.84. Keep the darks legible.
                    def lift(x):return min(1.,x*(1.164-.066*x))
                    block.cols[i]=(lift(r),lift(g),lift(b),a)
        offset+=len(face)
