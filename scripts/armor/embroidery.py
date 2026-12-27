"""组合细绣，边线与花样随绸带转折，不悬在布面外。"""
def stitchedVine(point,normal,n,c,thread,thick=.119,light=False):
    # Sew the stem as a sine, then lay alternating leaves up from it.
    def curve(t):return .23*sin(TAU*n*t)
    path=[point(t,curve(t)) for t in span(14*n)]
    rope(path,thick,c,HED,4)
    for j in range(n):
        for side in [-1,1]:
            k=0 if side>0 else .5
            def at(t,d):return point((j+k+.023+t*.436)/n,d*side)
            a=(j+k+.22)/n
            g=normal(a)
            for u in range(1 if light else 2):
                p=at(.0,.046-u*.04)
                q=at(.441,.927-u*.847)
                r=at(1-u*.091,.591-u*.381)
                leaf(p,q,r,thick*(1.53-u*.414),c if not u else thread,HED,g,depth=.123,n=5)
            if not light:
                p=at(.151,.623)
                pin(p,g,.181,thread,n=5)
def paisleyTail(controls,r,c,edge,thread,normal):
    path=arc(controls,32)
    frames=[]
    for i,p in enumerate(path):
        d=(path[min(i+1,32)]-path[max(i-1,0)]).normalized()
        u=i/32
        n=Quaternion(d,.68*sin(u*pi)+.18*u)@normal
        a=n.cross(d).normalized()
        b=d.cross(a)
        frames.append((a,b))
    def at(u,v,d=0):
        u=sat(u)
        i=min(31,int(u*32));k=u*32-i
        a,b=(frames[i][j].lerp(frames[i+1][j],k) for j in (0,1))
        p=path[i].lerp(path[i+1],k)
        w=r*(.571+.46*sin(u*pi)+.19*u-.56*u**4)
        return p+a*w*v+b*(d+.48*cos(3.53*v)*sin(u*pi)+.413*v*cos(u*8.1))
    def gen(u,v):return patina(c,.871+.217*cos(9.21*u+2.94*v)+.18*sin(v*4.17))
    grating(32,span(10,-1,1),at,gen,finish='weave')
    for v in [-1,1]:
        rope([at(t,v) for t in span(32)],.19,edge,HED,5)
        rope([at(t,v*.841,.052) for t in span(32)],.079,thread,HED,4)
    for j in [0,1]:
        rope([at(j,v) for v in span(7,-1,1)],.169,edge,HED,4)
    stitchedVine(lambda u,v:at(.043+.912*u,v*.979,.153),lambda t:frames[round(32*t)][1],4,edge,thread,.17)
