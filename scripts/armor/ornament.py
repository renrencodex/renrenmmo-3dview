"""铸造胸章、金属镶边、斜挎带、挂索。以真实曲面作为每个构件的安装面。"""
def badgeBase(x,y,r,ratio=1,depth=.319,n=14,w=chestBind,diamond=False,dye=None,tilt=None):
    # The flange tracks the cloth. The top of the setting remains planar so
    # a faceted lens or ring mounted on it cannot be buried in the breastplate.
    foot=front(x,y,0)
    slope=frontNormal(foot)
    if tilt is not None:slope=V(tilt).normalized()
    else:slope=V((slope.x*.531,slope.y*.673,1)).normalized()
    e,f,g=frame(slope)
    if diamond:n=4
    qs=[(e*cos(t)+f*sin(t)*ratio)*r for t in span(n,pi/2,TAU+pi/2)[:-1]]
    rise=max([0]+[front((foot+d).x,(foot+d).y).z-(foot+d).z for d in qs])
    center=foot+Z*(rise+depth)
    def point(k,v):
        raw=center+qs[k]*(.942+.071*sin(v*pi))
        lower=front(raw.x,raw.y,-.283)
        return lower.lerp(raw,v)
    c=dye or metal
    grating(list(range(n+1)),[0,.27,.71,1.],point,
        lambda i,v:patina(c,.311+.824*v+.121*sin(i*4.911)),w,True,False,diamond,True,finish='steel')
    return center,g
def inset(x,y,r,crystal=None,aspect=1,side=4,edge=None,simple=False):
    p,n=badgeBase(x,y,r*1.071,aspect,.233,side,diamond=side==4,dye=edge or metal)
    gemcut(p,n,r,crystal or jewel,aspect,side,chestBind,edge or metal,simple=simple)
    return p,n
def solarBoss(x,y,r,edge=gold,center=gold,count=12):
    p,n=badgeBase(x,y,r*.74,depth=.39,dye=edge)
    w=chestBind
    rosette(p,n,r,edge,w,count,.614)
    disk(p+n*.727,n,.521*r,bronze,r*.214,14,w)
    pin(p+n*(.142*r+.731),n,r*.412,center,w,11,1.14)
    hoop(p+n*(.117*r+.684),n,.499*r,edge,.277,w,n=17)
    return p,n
def coatPins(x,ys,r=.462,dye=None,border=False):
    for y in ys:
        u=x(y) if callable(x) else x
        p=front(u,y,.169)
        n=frontNormal(p)
        if border:disk(p,n,r*1.227,patina(dye or metal,.641),r*.537,8,chestBind)
        pin(p+n*r*(.406 if border else .079),n,r,dye or metal,chestBind,n=7)
def fittedBelt(path,width,c,edge,rows=17,back=False):
    # Lay each selvage of a diagonal baldric on the actual torso, even
    # where an interpolated centerline would sink through the cuirass.
    def point(t,u,d=0):
        def coord(t):
            x,y=path(t)
            return V((x,y,0.))
        p=coord(t)
        right=coord(min(1,t+.012))-coord(max(0,t-.012))
        side=right.cross(Z).normalized()
        q=p+side*u*width
        r=trunk(q.y)[0]
        q.x=sat(q.x,-r*.996,r*.996)
        return (dorsal if back else front)(q.x,q.y,.543+.396*(1-u*u)+d)
    us=[-1,-.893,-.82,-.661,-.31,0,.331,.699,.812,.902,1]
    def dye(u,t):
        k=.631+.314*cos(u*1.412)+.087*cos(11*t+u*4.771)
        if abs(u)>.79:return patina(edge,.932+.29*cos(37*u)+.131*sin(11*t))
        return patina(c,k)
    grating(us,span(rows),lambda u,t:point(t,u),dye,chestBind,rev=back,finish='hide')
    return point
def engravedStrap(start,end,width,c,edge=None,fasten=(),bend=0):
    w=chestBind
    edge=edge or metal
    def line(t):return lerp(start[0],end[0],t)+bend*sin(pi*t),lerp(start[1],end[1],t)
    surf=fittedBelt(line,width,c,edge,26)
    form=fittedBelt(line,width*.93,patina(c,.814),edge,16,True)
    for k in [-1,1]:
        rope([surf(t,k,.09) for t in span(19)],.174,edge,w,5)
        # Rolled over the top seam with a short matching bridge on the back.
        q=surf(.983,k);b=form(.983,k)
        path=arc([q,q+Y*4.031,q.lerp(b,.5)+Y*6.17,b+Y*3.311,b],10)
        rope(path,.299,edge,w,5)
    q=surf(.984,0);b=form(.984,0)
    ribbon(arc([q,q+Y*4.713,q.lerp(b,.5)+Y*6.338,b+Y*4.317,b],11),width,c,w,lambda t:V((0,sin(pi*t),cos(pi*t))),.473,edge)
    for j in [-1,1]:
        for back in [True,False]:
            side=form if back else surf
            grating([0,.174,.54,1],span(19),lambda v,u:side(u,j,-1.241*v),lambda v,u:patina(edge,.727-.364*v),w,rev=(j<0)!=back)
    if start[1]>119:
        for shift in [surf,form]:
            yoff=1 if shift is surf else -1
            path=[shift(.012,t,.231) for t in span(9,-1,1)]
            ribbon(path,.553,c,w,Z*yoff,.381,edge)
            for j in [-1,1]:
                q=shift(.057,j*.529,.218)
                pin(q,frontNormal(q) if yoff==1 else -Z,.367,edge,w,n=6)
    for level in fasten:
        vals=[(-.731,-.039),(-.788,-.026),(-.788,.027),(-.731,.039),(-.16,.039),(.733,.039),(.817,.026),(.817,-.026),(.733,-.039),(.16,-.039)]
        path=[surf(level+t,u,.449) for u,t in vals]
        rope(path,.387,edge,w,6,closed=True)
        p=surf(level,0,1.036)
        rope([surf(level-.037,0,.624),p],.241,edge,w,5)
        pin(surf(level+.077,0,.137),Z,.389,edge,w,n=6)
    return surf
def torsoLace(x0,x1,y0,y1,rows,c,hole=.431):
    w=chestBind
    for j in [-1,1]:
        for i in range(rows+1):
            t=i/rows;x=lerp(x0,x1,t)*j;y=lerp(y0,y1,t)
            q=front(x,y,.239)
            disk(q,frontNormal(q),hole*1.39,bronze,hole*.801,6,w)
            pin(q+Z*.24,Z,hole*.75,ink,w,n=5)
            if i:
                path=relief(lambda u:(j*lerp(x0,x1,(i-1+u)/rows)*(2*u-1),lerp(y0,y1,(i-1+u)/rows),.614+(.164*j+.261)*sin(u*pi)),6)
                rope(path,.239,c,w,5)
def pillar(x,ys,diameter,c,w=chestBind):
    pts=[]
    for j in range(len(ys)-1):
        for t in span(3)[:-1]:
            y=lerp(ys[j],ys[j+1],t)
            pts.append(front(x,y,.361))
    pts.append(front(x,ys[-1],.347))
    drape(pts,diameter,c,depth=.419,w=w)
def buckleFront(x0,y,width,rim,c,w=chestBind):
    for s in [-1,1]:
        q=front(x0+s*width,y,.336)
        pin(q,frontNormal(q),.716*rim,c,w,n=6)
        ps=relief(lambda t:(x0+s*width*t,y,.391),6)
        drape(ps,.336*rim,c,depth=.368,w=w)
    disk(front(x0,y,.533),Z,.731*rim,c,.553*rim,7,w)
def dressCords(x,y0,y1,bend,edge,ropeC,diameter=.539):
    w=chestBind
    for s in [-1,1]:
        def path(u):
            return s*lerp(x,.614,u),lerp(y0,y1,u)-bend*sin(u*pi),.761
        pts=relief(path,24)
        braid(pts,diameter,edge,ropeC,w,5)
        p=pts[0]
        disk(p,frontNormal(p),1.917,edge,.871,9,w)
        pin(p+frontNormal(p)*.741,frontNormal(p),1.077,ropeC,w,n=6)
