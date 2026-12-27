"""分片裙甲与袍摆。片的宽度沿腰围给出，单独包边、回折，开衩处两侧各自随腿。"""
def fold(value,t):
    if callable(value):return value(t)
    if isinstance(value,(float,int)):return value
    return lerp(value[0],value[1],t)
def fallBind(p,s=None):
    x,y,z=p
    if y>HIP+5:return body(p)
    if s is None:
        return seatBind(p)
    # Split panels are bound to the leg they belong to, including their
    # overlap across the median, never interpolated between both knees.
    rear=ease(1.3,-21.6,z)
    long=coat in ('gown','tails') or hem<=68 or code in ('MM1','MM3','MM7','CM2')
    # The back of a long skirt is free to travel behind the raised knee.
    h=ease(HIP+5,HIP-13-rear*7.78,y)
    h*=1-(.452 if long else .35)*rear
    w=weave(body(p),'thigh_'+choose(s),h)
    if y<KNEE+11:
        k=(.397 if not long else .28)*(1-.936*rear)
        if code=='MM5':
            k+=.397*rear
        w=weave(w,'calf_'+choose(s),k*ease(KNEE+5,KNEE-22,y))
    return w
def hipAt(a,y,d=0):
    sx=sin(a);cz=cos(a)
    if y>=98:
        return contour(a,y,d+.083)
    legs=role=='M' or code in ('CW3','MW4','MW2','MR2','MR6')
    width,f,b=curve([(32,28.617,12.636,-21.983),(56,25.712,11.021,-19.619),
        (73,22.274,10.893,-17.047),(81,21.583,10.881,-15.612),
        (89,21.381 if F else 19.717,10.616,-16.222),(94,21.211 if F else 18.331,9.621,-16.724),
        (98,*[trunk(98)[k] for k in [0,2,1]])],y)
    if legs:
        width+=bell(y-69,9)*1.427
        f+=bell(y-67,8)*1.16
        b-=bell(y-67,9)*1.026
    if code=='MM5':
        k=ease(95,40,y)
        width+=5.322*k;b-=3.743*k;f+=3.621*k
    width-=(.763 if F else 1.142)*ease(97,79,y)
    po=lerp(.869,.9 if role=='K' else .96,ease(89,98,y))
    x=(width+d)*powc(sx,po)
    z=(f+b)*.5+((f-b)*.5+d)*powc(cz,po)
    return V((x,y,z))
def foldClip(p,n,c,w,r=.419):
    pin(p+n*.092,n,r,c,w,n=6)
def patchUV(a,y):
    c=cos(a)
    if code=='CW4':
        return 0,chestUV(.5+.464*sin(a),lerp(.48,.884,ease(109,hem,y)))
    if c>0 and code in ['CW1','CW2','CW3','CW5','CW4','CR1','CR2','CM1']:
        v=lerp(panelY(113),.961,ease(111.736,hem-.731,y))
        return 0,chestUV(.5+.486*sin(a),v)
    i=0 if c>0 else 2
    f=views[i];floor=level(y)
    # Prevent the coat from sampling the hanging hands at either side.
    alpha=curve([(40,122),(66,106),(81,98),(92,94),(100,91),(106,82),(111,64)],y)[0]
    if not F:alpha+=11.6
    return 1,turn(i,.5+(.48 if c>0 else -.48)*sin(a),floor,limit=alpha*f['box'][3]/952)
class Lame:
    def __init__(a,s,start,end,low,c,top=110.74,lift=1.317,edge=None,rib=.383,num=9,steps=6,
                 pleat=0,trim=True,dot=False,depth=.53,both=True,split=True,side=True):
        a.s=s;a.start=start;a.end=end;a.top=top;a.low=low;a.lift=lift;a.pleat=pleat
        a.w=(lambda p:fallBind(p,s)) if split else fallBind
        a.c=c;a.edge=edge or metal;a.rib=rib;a.depth=depth
        a.rows=steps;a.cols=num
        a.panel(num,steps,both)
        if trim:
            path=[a.point(t,1,.077) for t in span(num)]
            rope(path,rib,a.edge,a.w,5,look=lambda t:a.normal(t,.99))
            if side:
                for u in [0,1]:
                    path=[a.point(u,t,.049) for t in span(steps)]
                    rope(path,rib*.727,a.edge,a.w,5,look=lambda t:a.normal(u,t))
        if dot:
            for u in [.136,.864]:
                p=a.point(u,.841,.126);n=a.normal(u,.841)
                foldClip(p,n,a.edge,a.w,rib*1.33)
    def az(a,u,t):
        return a.s*lerp(fold(a.start,t),fold(a.end,t),u)
    def normal(a,u,t):
        return radial(a.az(u,t))
    def point(a,u,t,d=0):
        y=lerp(fold(a.top,u),fold(a.low,u),t)
        phi=a.az(u,t)
        h=fold(a.lift,t)*(1-.789*ease(105.6,110.67,y))
        k=.063+.339*sin(u*pi)**.89*(.373+.627*t)
        if heavy and a.c!='fabric':
            k+=.538*(1-abs(2*u-1)**.69)*sin(pi*(t*.82+.14))
            k+=.296*bell(u-.239,.084)*t
            if code in ('MW2','CK2','MW6','MK2'):k+=.491*bell(u-.344,.116)
            if code in ('MK3','MW4','CK5'):k+=.348*cos(8*pi*u)*t
        k+=a.pleat*t*cos(phi*14-.186*t)
        return hipAt(phi,y,d+k+h)
    def panel(a,num,steps,both):
        # Bevel strip round the lower lip. Double walls share their physical
        # edge ring so the lining is visible from below and behind.
        g=a.c
        pattern=g=='fabric'
        baseC=cloth if pattern else g
        us=span(num)
        ts=span(steps)
        cross=sat(a.rib*2.37/max(4,abs(fold(a.top,.5)-fold(a.low,.5))),.017,.132)
        if ts[-2]<1-cross:ts.insert(-1,1-cross)
        else:ts[-2]=1-cross
        ids=[];hues=[];inners=[]
        floor=patina(baseC,.39)
        for j,t in enumerate(ts):
            row=[];inked=[];inside=[]
            for i,u in enumerate(us):
                q=a.point(u,t)
                row.append(B.pt(q,a.w))
                if both:inside.append(B.pt(q-a.normal(u,t)*a.depth,a.w))
                shade=1.19-abs(2*u-1)*.351
                val=.689+.308*shade*sin(pi*(t*.869+.051))+.067*cos(13*u-1.361*t)
                val+=.187*bell(u-.281-.119*t,.127)+.144*bell(u-.653,.093)
                val+=.136*sin(u*19+1.453*t)+.082*cos(33*u+4.188*t)
                val-=.196*bell(t-.13,.148)+.067*bell(t-.84,.089)
                if a.pleat:val+=.151*cos(a.az(u,t)*14.)
                if code in ('MW2','MK2','MW7','CK2','CW6','CK3'):val+=.139*cos(4*u*pi)
                if code in ('MW5','MK5','MW4'):val+=.104*sin(23*u+t*3.91)
                if j==len(ts)-2:val=.648+.114*sin(10*u)
                if j==len(ts)-1:val=.687+.137*cos(7*u)
                inked.append(patina(a.edge if j==len(ts)-1 else baseC,min(val,1.164 if heavy else 1.079)))
            ids.append(row);hues.append(inked);inners.append(inside)
        def faces(indices):return [indices[j][i] for j,i in ij]
        for j in range(1,len(ts)):
            for i in range(num):
                ij=[(j-1,i),(j-1,i+1),(j,i+1),(j,i)]
                c=faces(hues)
                if j==len(ts)-1:
                    c=[patina(a.edge,.88),patina(a.edge,1.12),patina(a.edge,1.59),patina(a.edge,.943)]
                if pattern and j<len(ts)-1:
                    azi=a.az((i+.5)/num,.5*(ts[j]+ts[j-1]))
                    uv=[patchUV(a.az(us[q],ts[m]),a.point(us[q],ts[m]).y) for m,q in ij]
                    if len({v[0] for v in uv})==1 and abs(cos(azi))>.123:
                        c=uv[0][0],[v[1] for v in uv]
                    else:c=patina(baseC,.613)
                B.face(faces(ids),c,False,a.s>0)
                if both:B.face(faces(inners),floor,False,a.s<0)
        if not both:return
        ring=[(0,i) for i in range(num)]+[(j,num) for j in range(len(ts)-1)]
        ring+=[(len(ts)-1,i) for i in range(num,0,-1)]+[(j,0) for j in range(len(ts)-1,0,-1)]
        for loc,end in zip(ring,ring[1:]+ring[:1]):
            j,i=loc;m,q=end
            B.face([ids[m][q],ids[j][i],inners[j][i],inners[m][q]],patina(a.edge,.529),True,a.s>0)
    def groove(a,v,c=None,r=.246,u0=0,u1=1):
        path=[a.point(u,fold(v,u),.161) for u in span(max(6,round(a.cols*(u1-u0))),u0,u1)]
        rope(path,r,c or a.edge,a.w,5,look=a.normal(.5,.683))
    def welt(a,u,c=None,r=.397,t0=0,t1=1):
        path=[a.point(fold(u,v),v,.181) for v in span(max(6,round(a.rows*(t1-t0))),t0,t1)]
        ribbon(path,r,c or a.edge,a.w,lambda v:a.normal(fold(u,v),v),.346)
    def stud(a,u,v,r,dye=None,aspect=1,points=4):
        p=a.point(u,v,.294);n=a.normal(u,v)
        gemcut(p,n,r,dye or jewel,aspect,points,a.w,a.edge,simple=True)
    def rail(a,u,v0,v1,r,edge,c=None):
        ps=[a.point(u,v,.24) for v in span(10,v0,v1)]
        ribbon(ps,lambda t:r*(.041+.959*sin(pi*t)**.724),c or metal,a.w,a.normal(u,.67),.41,edge)
    def pendant(a,u,r,c=None):
        p=a.point(u,1);n=a.normal(u,1)
        pin(p-Y*r*.81,n,r*.81,c or pearl,a.w,n=7,depth=1.05)
def sharpen(y,r):
    return lambda t:y+r*(abs(2*t-1)**.886)
def scallop(y,r):
    return lambda u:y+r*(1-sin(pi*u)**.741)
def legSkirt():
    for s in [-1,1]:
        if role=='K':knightThigh(s)
        elif role=='W':warriorThigh(s)
        elif role=='M':silkThigh(s)
        else:leatherThigh(s)
def overskirt():
    # The bottom return slips underneath the waist and covers the hip seam.
    lower=103.97 if code in ('CK1','CR4','MR2','MR4') else 101.74
    if code[:2]=='CW':
        coatOfMail()
    else:
        c=patina(cloth,.811) if heavy else colorMix(cloth,base,.281)
        if code in ('CK1','CK2','MW6','CK4','CK6','MR3','MR6','MM3'):c=patina(base,.627)
        def point(a,y,d=0):
            return contour(a,y-(2.681 if heavy else 1.374)*abs(cos(a))**7*(1-ease(lower,107,y)),d+.337-.137*ease(108,110,y))
        grating(span(40,0,TAU),[lower,lower+.267,lower+.923,lower+1.331,106.711,107.473,109.144,110.34],point,
            lambda a,y:patina(metal if y-lower<.61 else c,.752+.14*sin(a*15)+.129*cos(a*8)-.26*ease(104,109,y)),chestBind,True,finish='mantle')
        if code in ('MK7','MW6','CR4','MR4','CR5','CR6','MR3','MM1','CM5','CK2','MM6','MR2','CK6','MM3','CK1'):
            for k in [-1,1]:
                path=[point(a*k,lower+1.287,.123) for a in span(12,0,.934)]
                rope(path,.157,metal,chestBind,4)
                p=point(k*.164,lower+2.466,.179)
                pin(p,radial(k*.164),.384,metal,chestBind,n=6)
