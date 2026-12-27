"""战士用的编环与鳞片。"""
def mailSkirt(c,trim=None,limit=-15.41,gap=.81,rows=7,columns=21,flare=1.76,start=3.21,dyed=True):
    # Each link follows the outward normal of the curtain. Alternate rows interlock.
    trim=trim or leather
    def phi(a,t):
        v=gap+(.16*(1-t)**2 if gap else 0)
        return lerp(v,TAU-v,a)
    def fn(a,t,bump=0):
        ang=phi(a,t)
        sag=sin(a*pi)**2
        waviness=.68*sin(11*a)*sin(a*pi)+.68*(1-sag) if gap else .42*sin(7*ang)
        y=lerp(limit+waviness,start-(.384 if gap else .81),t)
        if code=="CW6":y+=(3.58 if not F else 1.02)*ease(.051,.781,-cos(ang))*(1-t)+.561*(1-t)
        v=flare*(1-t)**1.38-.62*bell(t-.35,.28)+.21*sin(a*(17 if gap else 3*TAU)+t*3)+bump
        return ringp(ang,y,9.92+v,12.32+v,-1.47-(1-t)*.72)
    grating(28,10,fn,lambda a,t:patina(c,.35+.12*sin(15*a-8*t)-.084*cos(8*a+26*t)))
    for i in range(rows):
        t=.101+i*.794/max(rows-1,1)
        for j in range(columns-i%2 if gap else columns):
            a=.036+.928*(j+.5*(i%2))/(columns-1) if gap else (j+.5*(i%2))/columns
            p=fn(a,t,.561)
            aa=phi(a,t)
            nor=radial(aa+(.318 if i%2 else -.313))
            v=V((cos(aa),0,-sin(aa)))
            # Narrow, dark side and silver glint on the outward curve of the wire.
            A,D=frame(nor)[:2]
            size=(1.394 if gap else 1.48)*(1+.098*(1-t))*(21/columns)*((pi-gap)/2.38)
            path=farc(p,A,D,size,1.542*(7/rows),0,TAU,8)
            rope(path,.201*size,c,HED,4,look=nor,closed=True)
    width=.52 if dyed else .24
    for a in ([0,1] if gap else []):
        aa=phi(a,.5)
        rope([fn(a,t,.09) for t in span(10)],width,trim,HED,7,look=radial(aa))
        belt=[fn(.021 if not a else .979,t,.57) for t in span(10)]
        if dyed:
            ribbon(belt,.61,trim,HED,radial(aa),.36)
            for i in [1,8]:pin(belt[i]+radial(aa)*.34,radial(aa),.46,metal)
    rope([fn(a,.012,.543) for a in span(48)],.314 if not gap else width*.91,trim,HED,6,closed=not gap)
    if code in ("MW6","CW6"):
        rope([fn(a,.964,.678) for a in span(48)],.47,metal if gap else tone("512335"),HED,6,closed=not gap)
        if gap:rope([fn(a,.054,.648) for a in span(38)],.261,metal,HED,6)
def kettle(c,band,r=16.33,drop=3.41,curveBack=1.45,corner=0):
    def fn(a,u,d=0):
        radius=lerp(10.4,r,u)
        k=max(cos(a),0)
        y=3.44-drop*u+.83*sin(pi*u)+1.44*k**3+1.98*k**5*u+corner*abs(sin(a))**3*u-curveBack*max(-cos(a),0)*u
        return ringp(a,y+d,radius,radius+1.98)
    def surf(a,t):return fn(a,t)
    s=span(44,0,TAU);l=[0,.09,.19,.36,.63,.82,.92,.98,1]
    grating(s,l,surf,lambda a,t:enamel(c,1-t,a,-.29*bell(t,.14)),loop=True,rev=True,finish='shell')
    grating(s,[0,.3,.66,1],lambda a,t:fn(a,t,-.42),lambda a,t:patina(c,.48+.21*t),loop=True)
    arcLine(lambda a:fn(a,1,-.18),0,TAU,.368,band,44,closed=True,look=Y)
    arcLine(lambda a:fn(a,.11,.12),0,TAU,.31,band,44,closed=True,look=Y)
    for j in range(16):
        a=(j+.5)*pi/8
        pin(fn(a,.37,.087),radial(a,.94),.34,band,n=6)
def lappets(s,c,trim,length=14,curved=0):
    # Hinged side cheek leaves, with enough space to look sideways.
    def main(u,t):
        a=s*(.868+.78*u-.07*sin(pi*t)+.13*t)
        h=lerp(3.76,-length*(1-u*.29)+.49*sin(pi*u),t)
        r=10.61+.38*cos(pi*t)+.56*sin(pi*u)+curved*t**2+(1.021*ease(.43,.841,u) if code=="MW5" else 0)
        return ringp(a,h,r,r+2.58,-1.04+1.38*t**1.62)
    grating(8,[.0,.07,.21,.4,.65,.84,1],main,lambda u,t:enamel(c,1-t,u*5,-.21*bell(t,.21)),rev=s>0,finish='steel')
    for h in (0,1):arcLine(lambda u:main(u,h),0,1,.31,trim,9)
    for q in [0,1]:arcLine(lambda u:main(q,u),0,1,.31,trim,11)
    for t in [.19,.87]:pin(main(.13,t)+radial(s)*.2,radial(s),.47,trim,n=6)
def chestnut(s,c,trim,stone=None):
    """Swept decorative shell pulled back from the wearer's eye."""
    def fn(t,a):
        return ringp(a*s,-12+15.91*t-(1-t)*4.37*cos(a)**2,10.8+2.25*(1-t)**2,13.24+1.88*(1-t)**2)
    for k in range(3):
        lo=k*.271
        hi=lo+.442
        def plate(u,t):
            a=lerp(.77,1.67,u)+.26*t
            p=fn(lerp(lo,hi,t),a)
            return p+radial(a*s)*(1.01*(1-t)+.42*k)
        grating(8,[0,.136,.47,.73,1],plate,lambda u,t:enamel(c,t,u),rev=s<0,finish='plate')
        arcLine(lambda u:plate(u,0),0,1,.31,trim,9)
        arcLine(lambda t:plate(0,t),0,1,.27,trim,7)
        pin(plate(.87,.24),radial(s*1.54),.41,stone or trim,n=6)
def crestRidge(col,trim,w=1.25):
    for i in range(8):
        a=i*pi/4
        def p(t):return capSurf(a,t,.242)
        ts=span(14,.111,.968)
        ribbon([p(t) for t in ts],lambda t:w*(1.03-.39*t),col,HED,lambda t:radial(a,2.4*t**2),.32,trim)
        for t in [.31,.547,.739]:
            q=radial(a,1.89*t*t)
            pin(p(t)+q*.37,q,.34 if t>.71 else .445,metal,n=7)
    disk(capSurf(0,1),Y,2.67,trim,.85,14)
    pin(capSurf(0,1)+Y*.62,Y,1.71,metal,n=10)
def warriorCap(k):
    steelBlued=tone('59607a');brass=tone('e9ac4c');bronzeRed=tone('ba5727')
    if k in (1,2):
        cold=tone('69778f') if k==2 else tone('777483')
        carapace(cold)
        mailSkirt(steel,leather if k==1 else patina(base,.73),limit=-15.31,gap=.783)
        crestRidge(tone('655357') if k==1 else steelBlued,brass if k==1 else sil,.77)
        coronet(cold,2.61,brass if k==1 else cold,16,.219,.21)
        if k==2:
            kettle(cold,patina(sil,.86),16.6,3.67,1.22)
            for s in (-1,1):
                p=browPoint(s*.12,.44,.62,2.61)
                bevelPoly([p+V((s*x,y,0)) for x,y in [(-.19,-.94),(1.36,-.94),(1.36,2.18),(.92,2.21),(.72,1.69),(.22,2.18),(-.19,2.18)]],Z,brass,.61,edge=bronze)
                pin(p+Z*.39,Z,.19,bronze,n=6)
            hoop(browPoint(0,.26,.71,2.61),Z,1.31,brass,.29,HED,.97,12,begin=-.08,end=pi+.08)
            for s in (-1,1):
                ribbon([hp(s*8.66,3.41,6.91),hp(s*9.06,-1.76,7.32),hp(s*8.82,-3.22,7.71)],1.17,leather,HED,radial(s*.96),.43,sil)
                pin(hp(s*9.19,-2.72,8.17),radial(s*.91),.64,brass,n=7)
        else:
            pts=[hp(0,t,11.98+.57*bell(t+2.66,3.37)) for t in span(13,5.1,-4.06)]
            ribbon(pts,lambda t:.87+.42*sin(pi*t)**1.42,steel,HED,Z,.79,brass)
            bevelPoly([hp(-1.02,-3.91,12.39),hp(1.02,-3.91,12.39),hp(0,-4.88,12.41)],Z,steel,.77,HED,brass,.27,.21)
            p=browPoint(0,.65,.78,2.61)
            bevelPoly([p+V((u,v,0)) for u,v in [(-2.92,-.85),(-2.78,.22),(0,2.38),(2.78,.22),(2.92,-.85)]],Z,brass,.76,HED,bronze)
            rope([p+V((u,v,.49)) for u,v in [(-1.54,-.18),(-.82,.73),(0,.03),(.72,.6),(1.38,-.19)]],.155,leather,HED,5)
        for s in (-1,1):
            a=s*1.28
            pin(browPoint(a,.5,.46,2.61),radial(a),.47,brass)
    if k==3:
        sea=tone('27636b')
        carapace(sea,6,brass)
        aventail(sea,brass,3,False,True)
        coronet(sea,3.12,brass,0,.47,.34)
        crest=capSurf(0,1)
        plume(crest,-1,bone,length=25.5,height=14.8,count=21)
        for s in (-1,1):
            chestnut(s,tone('abbdcc'),sil)
            for j in range(3):
                pts=[capSurf(s*aa,v,.52) for aa,v in zip(span(10,.17+.15*j,1.14+j*.26),span(10,.32+j*.132,.51+j*.145))]
                ribbon(pts,lambda t:.34*sin(pi*t)**.7+.027,ivory,HED,radial(s*.98,.42),.31)
        for s in (-1,1):lappets(s,sea,brass,10.46,.06)
        temple(sea,brass,2.22,ivory)
        gemcut(browPoint(0,.61,.47,3.12),Z,1.65,jewel,1.23,4,seat=brass)
    if k==4:
        soot=tone('3d3446')
        darkInner(ink);carapace(soot,6,bronzeRed)
        pin(capSurf(0,1),Y,.86,bronzeRed,n=9)
        mailSkirt(tone('626172'),bronzeRed,limit=-16.86,gap=1.04,columns=19,rows=6,flare=1.36)
        coronet(patina(soot,1.04),3.18,bronzeRed,14,.41,.29)
        gateFace(vPoint,tone('58424a'),bronzeRed,3,1,1.01,.94,.17,.136,.808)
        for s in [-1,1]:
            a=.853*s
            p=browPoint(a,.49,.81,3.18)
            d=radial(a,.43)
            disk(p,d,3.36,leather,.86,6,cut=True)
            path=[p,p+V((s*2.63,6.15,1.32)),p+V((s*6.41,8.74,-1.64)),p+V((s*1.84,16.41,-5.27))]
            if s>0:path=[bez(path,t) for t in [0,.16,.47,.73]]
            sweepHorn(path,3.68,bronzeRed,bands=2,trim=brass,n=9,sides=6,broken=s>0,tip=brass)
            pin(p+radial(a)*3.09,radial(a),.73,brass,n=6)
        ribbon([browPoint(s,.61-abs(s)*-1.38,.54,3.18) for s in [-.32,-.21,0,.21,.32]],.53,brass,HED,Z,.42)
        temple(soot,bronzeRed,2.22)
    if k==5:
        steelDark=tone('3a364d')
        mailSkirt(tone('8a8493'),leather,limit=-16.18,gap=.71)
        carapace(steelDark,6,brass)
        pin(capSurf(0,1)+Y*.12,Y,1.39,metal,n=9)
        coronet(steelDark,3.94,brass,0,.38,.25)
        for s in [-1,1]:
            for a in (.46,.59):
                highlightPath([capSurf(s*a,t,.34) for t in span(12,.29,.939)],brass,.24)
            spiral=[]
            p=hp(s*9.63,6.19,-.34)
            for t in span(22):
                a=t*1.625*pi-.19;r=lerp(8.7,2.1,t)
                spiral.append(p+V((s*(6.5-r*cos(a)),r*sin(a),-5+14.6*t)))
            # A spiralling, fluted ram horn, ending past the temple.
            frames=[]
            for j,z in enumerate(spiral):
                vel=(spiral[min(22,j+1)]-spiral[max(j-1,0)]).normalized()
                u=Z.cross(vel).normalized();v=vel.cross(u).normalized()
                frames.append((u,v))
            def form(a,j):
                u,v=frames[j];t=j/22
                r=4.43*(1-.95*t)**.72*(1+.061*cos(j*pi))
                return spiral[j]+r*(u*cos(a)+v*sin(a))
            grating(span(11,0,TAU),list(range(23)),form,lambda a,j:patina(brass,.91+.33*sin(a)+.17*sin(3*a)+.102*(j%2)),loop=True,cap=True)
            for j in range(1,21,2):
                rope([form(a,j) for a in span(11,0,TAU)],.154*(1-j*.029),bronze,HED,4,closed=True)
        chain=[capSurf(0,t,.51) for t in span(23,.29,.975)]
        braid(chain,.98,brass,gold,turns=4)
        path=[hp(0,h,12.47+.6*bell(h+2,3.1)) for h in span(20,5.62,-5.13)]
        ribbon(path,lambda t:1.4-.72*t,steelDark,HED,Z,.41,brass)
        for j in range(3):hoop(path[3+5*j]+Z*.64,Z,.55,brass,.169,HED,1.8,10)
        temple(steelDark,gold,2.18)
    if k==6:dragonMask(False)
