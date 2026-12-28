"""军盔的札甲、飞檐、悬饰、护法兽面。"""
def pagodaStack(levels,c,edge,dome=True,fan=0):
    # Low-pitched hipped roofs. Every corner rises from the curved eaves.
    if dome:carapace(c,8,edge)
    for j in range(levels):
        horiz=17.2*(1-j*.196)
        h0=1.14+j*5.86+.68*(j>0)*fan
        def pt(a,t,d=0):
            x=sin(a);z=cos(a)
            sq=.81 if fan else .97
            r=lerp(horiz,horiz*(.46 if j==levels-1 else .55),t)
            if fan:r+=.73*t+.21*sin(t*pi)
            rise=(3.74 if fan else 1.16)*abs(sin(2*a))**4*max(0,1-t)**3.4
            rise+=.65*abs(cos(a))**9+(.54 if fan else 0)*abs(sin(a))**7
            y=h0+5.91*t**1.31+rise+d
            if fan and j==0:y+=2.28*max(0,z)**3*(1-t)**1.26+.74*abs(x)**3*(1-t)
            return hp(r*powc(x,sq),y,-1.37+(r+.84)*powc(z,sq))
        moonTile(pt,j,c,edge)
        def color(a,t):
            return enamel(c,t,a,.07*cos(a*16)-.18*bell(.85-t,.19))
        grating(span(48,0,TAU),[0,.052,.13,.29,.54,.7,.92,1],lambda a,t:pt(a,t),color,loop=True,finish='lacquer')
        grating(span(48,0,TAU),[0,.43,.94],lambda a,t:pt(a,t,-.51),patina(c,.46),loop=True,rev=True)
        arcLine(lambda a:pt(a,0,-.084),0,TAU,.47,edge,48,closed=True)
        arcLine(lambda a:pt(a,.089),0,TAU,.146,edge,48,closed=True)
        for i in range(8):
            a=pi*i/4
            path=[pt(a,t,.168) for t in ([0,.067,.156,.296,.544,.713,.92] if fan else span(6))]
            ribbon(path,lambda t:.37+.16*(1-t),edge,HED,lambda t:radial(a,1.7-t),.27)
            if fan and i%2:
                p=pt(a,0)
                sweepHorn([p,p+radial(a,.05)*1.68,p+radial(a,1.63)*3.57],.91,edge,n=6,sides=6)
            elif not i%2:
                pin(pt(a,.14,.36),radial(a,.72),.62,edge,n=6)
        if fan and j<levels-1:
            # Fill under the next tier without clipping through the roof.
            def column(a,t):
                r=horiz*.65-.79*t
                return ringp(a,h0+1.53+5.42*t,r,r+.63)
            grating(span(26,0,TAU),[0,.46,1],column,lambda a,t:patina(c,.413+.096*cos(8*a)),loop=True)
        if j==levels-1:
            h=max(h0+5.93,15.64)
            for l in [0,1]:
                disk(hp(0,h-1.43+l*1.17,-1.37),Y,5.6-2.41*l,edge,.88,16,aspect=1.21)
            cabochon(hp(0,h+1.42,-1.37),Y,2.19,2.19,2.56,edge,n=13) if fan else pin(hp(0,h+.64,-1.37),Y,2.19,edge,n=12,depth=1.42)
            for k in range(8):
                a=k*pi/4
                pin(ringp(a,h-.21,2.69,2.69),radial(a,.88),.72,edge,n=7)
def brigand(c,trim,levels=3,start=3.61,end=-15.2,style=0):
    gap=.731
    def shape(a,t,j,d=0):
        h=lerp(end,start,(j-.15+1.39*t)/levels)
        r=10.82+(1-(j-.15+1.17*t)/levels)**2*3.57+1.53*(1-t)**2+d
        u=a+.12*sin((t+j)*pi/levels) if a<1.24 else a-.12*sin((t+j)*pi/levels) if a>TAU-1.24 else a
        return ringp(u,h+1.12*abs(sin(a))**3+.31*cos(a*4),r,r+2.11,-1.66)
    for j in range(levels):
        def fn(a,t):return shape(a,t,j)
        us=span(32,gap,TAU-gap)
        grating(us,[0,.07,.16,.45,.63,.78,1],fn,lambda a,t:enamel(c,t,a,-.336*ease(.54,.93,t)+.085*cos(a*32)),finish='plate')
        arcLine(lambda a:shape(a,.038,j,.07),gap,TAU-gap,.396,trim,32)
        for a in (gap,TAU-gap):
            arcLine(lambda t:shape(a,t,j,.16),0,1,.41,trim,7)
        for k in range(16 if not style else 21):
            a=lerp(gap+.127,TAU-gap-.127,k/(15 if not style else 20))
            if style:
                rope([shape(a,t,j,.176) for t in [.032,.23,.35]],.136,trim,HED,4)
            else:
                pin(shape(a,.37,j,.175),radial(a,.36),.4,trim,n=6)
    rearFittings(shape,levels,c,trim)

def wrappedKnot(p,normal,c,r=2,w=HED,center=None):
    p=V(p);e,f,g=frame(normal)
    for j in range(4):
        a=pi*.5*j
        u=e*cos(a)+f*sin(a);v=-e*sin(a)+f*cos(a)
        ps=[p,p+u*r*.81+v*r*.76,p+u*1.65*r,p+u*r*.81-v*r*.76,p]
        path=arc(ps,10)
        rope(path,r*.181,c,w,5,look=g)
        rope([h+g*r*.153 for h in path],r*.038,patina(c,1.19),w,4,look=g)
    pin(p+g*r*.24,g,r*.41,center or metal,w,7)
def assault(v):
    plate=tone('6b6b7c');silver=tone('d9cdbf')
    if v==1:
        darkInner(charcoal);neckApron();carapace(plate)
        crownSpine(silver,.85)
        coronet(plate,1.28,silver,0,.13,.14)
        mailSkirt(steel,patina(plate,.7),columns=18,rows=6,gap=.72,start=.97)
        def bars(a,t,d=0):
            return ringp(a,lerp(-6.37,1.87,t)+1.36*abs(sin(a))**2,11.04+d,14.41+d,-1.25)
        gateFace(bars,plate,silver,3,1,.937,.78,.142,.136,.892,False,True)
        for s in [-1,1]:
            lappets(s,plate,silver,6.83)
            disk(hp(11.03*s,.27,-.03),radial(1.45*s),3.1,plate,.73,4,aspect=1.21,angle=pi/4)
        temple(plate,silver,1.36)
        for j in (-1,1):
            p=hp(j*10.25,-.68,6.08)
            disk(p,radial(1.1*j),1.64,silver,.61,4,aspect=1.75,angle=pi/4)
            for i in [1,-1]:pin(p+Y*i*1.04+radial(1.1*j)*.69,radial(1.1*j),.43,plate,n=6)
    if v==2:
        russet=tone('85341c');brass=tone('eda645');black=tone('291d25');pine=tone('265145')
        darkInner(black);neckApron();carapace(bronze,8,brass)
        brigand(russet,brass,3,end=-14.22)
        coronet(pine,3.66,brass,10,.41,.33)
        # Boar's snout and a pair of tusks curling up both sides of the eye opening.
        def face(a,t,d=0):
            u=abs(sin(a))
            return ringp(a,-10.87+4.31*u+8.61*t-.48*t*u,10.34+d,13.49+d+3.8*cos(a)**7*bell(t-.62,.44),-1.26)
        grating(span(32,-1.57,1.57),span(10),lambda a,t:face(a,t),lambda a,t:enamel(russet,t,a),finish='hammer')
        for t in (0,1):
            arcLine(lambda a:face(a,t,.24),-1.54,1.54,.47,brass,32)
        hogRing(russet,brass,pine)
        for s in (-1,1):
            p=hp(s*7.39,-6.19,10.81)
            n=radial(.65*s)
            disk(p,n,3.52,brass,1.48,12)
            path=[p,p+V((s*6.82,.1,6.18)),hp(s*13.36,1.27,15.78),hp(s*9.17,5.76,15.79)]
            sweepHorn(path,2.52,ivory,bands=2,trim=brass,n=15,tip=pearl)
            p=browPoint(s*.81,.39,.61,3.66)
            hoop(p,radial(.81*s),.89,brass,.21,HED,.93,15)
        for j in range(29):
            a=lerp(-.99,1.37,j/28)
            p=hp(0,5.46+10.09*cos(a),-2.49-12.96*sin(a))
            e=V((1,0,0));g=V((0,cos(a),-sin(a)));f=V((0,-sin(a),-cos(a)))
            for s in [-1,1]:
                h=8.27+2*cos(a)-.36*abs(j-14)+.59*cos(j*3.141)
                q=p+g*h+f*(5.49+.371*sin(j))+e*s*1.33
                rope([p,p+e*s*.65+g*3,p+e*s*1.17+g*h*.91+f*2.76,q],
                     [(1.18,1.34),(1.34,1.55),(1.16,1.25),(.08,.11)],black if j%2 else patina(black,1.17),HED,6,look=e)
                path=arc([p+e*s*1.93,p+g*h+e*s*3.11,q],6)
                rope(path,lambda t:.074+.511*sin(t*pi),tone("402533"),HED,5)
    if v==3:
        deep=tone('25488b');frost=tone('adbfdc')
        sharkBlades(deep,frost)
    if v==4:
        aubergine=tone('773673');nickel=tone('e1ccd1')
        darkInner(ink)
        pagodaStack(3,aubergine,nickel)
        brigand(cloth,nickel,3,style=1)
        def veil(a,t,d=0):
            return ringp(a,-12.17+4.27*abs(sin(a))+t*(9.26-1.39*abs(sin(a))),10.1+d,14.71+d,-1.84)
        gateFace(veil,aubergine,nickel,2,1,.611,.75,.111,.19,.81)
        p=hp(0,4.63,16.91)
        disk(p,Z,3.19,aubergine,.94,14)
        for i in [0,1,2]:
            path=[p+V((r*cos(i*TAU/3+r*.6),r*sin(i*TAU/3+r*.6),1.0)) for r in span(9,.34,2.92)]
            rope(path,.46,nickel,HED,6)
        for s in [-1,1]:
            raw=[(2.14,-.76),(10.57,.84),(10.39,-.72),(18.76,8.26),(8.87,3.91),(9.79,2.26),(2.38,1.12)]
            pts=[p+V((x*s,y,-.32*x)) for x,y in raw]
            bevelPoly(pts,radial(.31*s),nickel,.83,HED,steel,.158,.33)
            wrappedKnot(hp(10.91*s,-5.74,7.64),radial(1.01*s),nickel,2.61)
    if v==5:legionLord()
    if v==6:dragonMask(True)
    if v==7:twilight()
def legionLord():
    vermilion=tone('c91c17');trim=tone('ffb740')
    carapace(vermilion,8,trim)
    aventail(vermilion,trim,3,True)
    coronet(vermilion,3.47,trim,12,.29,.33)
    for s in [-1,1]:
        lappets(s,vermilion,trim,13.74,.43)
        def at(u,t,d=0):
            a=s*(.868+.78*u-.07*sin(pi*t)+.13*t)
            h=lerp(3.76,-13.74*(1-u*.29)+.49*sin(pi*u),t)
            r=10.61+.38*cos(pi*t)+.56*sin(pi*u)+.43*t**2
            return ringp(a,h,r+d,r+2.58+d,-1.04+1.38*t**1.62)
        arcLine(lambda t:at(.214+.411*t,.918-.637*t,.311),0,1,.206,trim,12)
        for j in range(5):
            t=j*.166
            for z in [-1,1]:
                p=at(.214+.411*t,.918-.637*t,.311)
                q=at(.281+.411*t+.103*z,.836-.637*t+.016*z,.436)
                end=at(.338+.411*t+.186*z,.785-.637*t+.025*z,.391)
                leaf(p,q,end,.469,trim,HED,radial(s*1.166),depth=.394,n=5)
    temple(vermilion,trim,3.34,fluted=False)
    lionCast()
    # Hair in a transverse frame. It fans from a narrow comb, rather than a flat disc.
    ctr=hp(0,3.08,-3.14)
    def arch(a,r,z=0):
        return ctr+V((r*sin(a),r*cos(a),z))
    def loc(a,t):
        return arch(a,lerp(11.83,17.12,t),2.03)
    grating(span(40,-1.42,1.42),[0,.2,.36,.74,1],loc,lambda a,t:enamel(vermilion,t,a),finish='lacquer')
    grating(span(40,-1.42,1.42),[0,.42,1],lambda a,t:loc(a,t)-Z*4.05,patina(vermilion,.63),rev=True,finish='lacquer')
    for z in [-2.07,2.22]:
        for r in [12.14,17.27]:
            rope([arch(a,r,z) for a in span(39,-1.42,1.42)],.57,trim,HED,6)
        for a in span(10,-1.42,1.42):
            ribbon([arch(a,r,z) for r in [11.81,14.06,17.37]],.47,trim,HED,sgn(z)*Z,.46)
    for j in range(56):
        a=lerp(-1.54,1.54,j/55)
        back=.9*sin(j*3.219)
        path=[arch(a,16.19,-.04),arch(a,19.06,back),arch(a*1.06,23.82+1.1*cos(2*a),back-.79),
             arch(a*1.14,26.42+1.39*cos(2*a)+.443*sin(j*1.9),back-3.41)]
        rope(arc(path,6),[(.88,1.82),(1.06,2.34),(1.19,2.46),(1.28,2.11),(1.23,1.77),(.96,1.21),(.38,.49)],
             lambda t:patina(vermilion,.68+.48*sin(pi*t*.84)+.056*cos(5*j)),HED,6,look=Z,metallic=False)
    p=arch(0,14.9,2.52)
    bevelPoly([p+V((u,v,0)) for u,v in [(-1.89,-2.84),(-3.25,3.28),(3.25,3.28),(1.89,-2.84)]],Z,trim,1.17,HED,bronze,.18,.47)
    for s in (-1,1):leaf(p+V((0,-2.36,1.11)),p+V((s*.91,.37,1.43)),p+V((s*1.95,1.97,1.08)),.46,trim)
def cleaver(p,s,scale=1):
    # The axe crests are hollow crescents. Caps and rim are continuous around the cutout.
    def at(a,r,z=0):
        u=lerp(1.54,-.136,a);v=lerp(8.32,14.93,r)
        x=cos(u)*v-2.27+.83*sin(pi*a)
        y=sin(u)*v-1.71
        return p+V((s*x*scale,y*scale,(z-.194*y-.11*x)*scale))
    vs=[0,.068,.167,.42,.53,.83,.954,1]
    for f in (-1,1):
        def blade(a,t):
            return at(a,t,(.17+1.42*sin(pi*t)**.82+.18*cos(13*a))*f)
        def glint(a,t):
            v=.69+.28*abs(sin(13*a))+.24*cos(2.83*t*pi)+.38*bell(t-.86,.094)
            return patina(metal,v)
        grating(span(20),vs,blade,glint,rev=s*f<0)
        for j in range(7):
            u=(j+.68)/7
            end=(j+.94)/7
            path=[blade(lerp(u,end,t),t)+Z*f*.1 for t in span(6,.073,.944)]
            ribbon(path,.14,bronze,HED,f*Z,.085)
        for t in [0,1]:
            rope([blade(u,t) for u in span(21)],.33,metal,HED,5)
    for a in [0,1]:
        grating(vs,[-1,0,1],lambda t,f:at(a,t,(.17+1.42*sin(pi*t)**.82+.18*cos(13*a))*f),
            lambda t,f:patina(metal,.56+.32*t),rev=bool(a)!=(s<0))
    for r in [0,1]:
        grating(span(20),[-1,1],lambda a,f:at(a,r,(.17+.18*cos(13*a))*f),bronze,rev=bool(r)!=(s>0))
    path=[p-V((1.06*s,4.16,-.23)),p+V((s*1.51,.97,-.16)),at(.632,.14,.01)]
    ribbon(arc(path,9),lambda t:2.71-.92*t,gold,HED,Z,1.26,bronze)
def twilight():
    c=tone('2a2039');trim=gold;ember=tone('ed2418')
    darkInner(ink)
    carapace(c,6,patina(c,1.16))
    aventail(c,trim,3,True)
    coronet(patina(c,1.21),1.77,trim,0,.29,.18)
    visor(c,trim,.36,True,0,False)
    for s in [-1,1]:
        # Split chevron of molten enamel below the dark eyebrow.
        def band(a,t):
            v=vPoint(a*s,1,-.52)
            u=browPoint(a*s,.09,-.42,1.77)
            return v.lerp(u,t)
        grating(span(12,0,1.01),[0,.29,.7,1],band,lambda a,t:patina(ember,1.27-.89*a-.41*abs(t-.4)),rev=s<0,finish='shell')
        path=[vPoint(s*(.18+.072*t+.061*t**4),t,.16) for t in span(13)]
        ribbon(path,lambda t:.18+.2*t,ember,HED,radial(s*.19),.31)
        for i in range(3):
            pts=[vPoint(s*(.636+.16*i+.47*t),.137+.176*i+.271*t,.23) for t in span(9)]
            ribbon(pts,lambda t:.88-.18*t,c,HED,radial(1.18*s),.58,trim)
        cleaver(hp(s*8.26,6.71,-1.89),s,1.04)
        p=hp(s*12.28,-.38,-1.06)
        braid(arc([p,hp(s*17.56,.41,-4.71),hp(s*15.47,-4.81,-7.33)],18),.87,rubine,ember)
        fringe(hp(s*15.46,-4.81,-7.33),radial(1.81*s),7.98,rubine,trim,1.14)
    temple(c,gold,3.31,rubine,fluted=True)
    ridge=[capSurf(0,t,.27) for t in span(12,.124,.994)]
    ribbon(ridge,lambda t:.89-.48*t,trim,HED,lambda t:radial(0,t*2.1),.34)
    gemcut(capSurf(0,.47,.88),radial(0,.42),1.83,rubine,1.84,4,seat=trim)
    pin(capSurf(0,1),Y,.94,trim)
