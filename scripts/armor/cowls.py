"""软帽、锁边、双层面巾。帽口与后脑由同一张连续曲面构成。"""
def hoodForm():
    sharp=code in ('CM4','CR3','CR4','CR6')
    long=code in ('CM3','CM5','CM4')
    darkHood=code in ('CR4','CM4')
    wide=code in ('CM1','CM3','CM5','CR1')
    palette={
      'CM1':('edc488','352853','f2bc4e'),'CM3':('23604b','83ab61','efb244'),
      'CM4':('531f71','9a277f','dc9ff2'),'CM5':('685292','9b7bc2','e5c99d'),
      'CR1':('586b2f','994823','c5823f'),'CR3':('27766c','243242','ffd688'),
      'CR4':('392342','614168','a7788e'),'CR5':('47628b','894931','e5ae62'),
      'CR6':('79211c','202331','dc7427')}
    colour,flap,hem=[tone(q) for q in palette[code]]
    if code=='CM1':hem=gold
    # Height relative to the eyes, half-width, front depth, rear shift and angle of the opening.
    keyframes=[
      (0,-17.46,14.43,15.17,-2.44,.503),(.06,-15.83,14.29,15.21,-2.33,.579),(.14,-12.79,12.92,13.83,-1.88,.693),
      (.24,-9.22,11.61,13.61,-1.87,.756),(.36,-4.81,11.71,14.42,-1.72,.804),
      (.47,-.55,11.75,15.21,-1.57,.79),(.532,1.7,11.87,15.71,-1.27,.698),
      (.583,3.72,11.94,15.91,-1.18,.558),(.61,4.71,11.73,16.28,-1.14,.42),
      (.637,5.53,11.64,16.63,-1.07,.24),(.655,6.04,11.46,16.71,-1.04,0.),
      (.68,7.3,11.31,15.68,-1.36,0),(.733,9.63,10.93,13.87,-1.79,0),(.801,12.78,9.56,11.72,-2.36,0),
      (.878,15.33,7.43,8.59,-3.53,0),(.93,16.78,5.54,6.74,-4.03,0),(.973,17.66,3.09,3.86,-4.66,0),
      (1,18.17,.113,.144,-4.98,0)]
    folds={'CM1':.81,'CM3':1.63,'CM4':.87,'CM5':1.39,'CR1':.85,'CR3':.93,'CR4':.77,'CR5':.49,'CR6':.44}[code]
    def arcPos(u,t,raiseBy=0):
        y,r,d,p,g=curve(keyframes,t)
        aa=abs(u)
        a=lerp(g,pi,aa)*sgn(u)
        face=bell(aa,.197)
        peak=ease(.69,1,t)
        if wide:
            r+=.61*(1-t);d+=.7*(1-t)
        if long:
            r+=2.39*(1-t)**2.91;y-=3.07*face*(1-t)**4
        if code=='CR1':
            y-=1.01*ease(.73,1,t);p-=1.87*peak
        if sharp:
            y+=1.42*bell(t-.655,.064)*face-1.63*bell(t-.655,.092)*bell(aa,.31)
        if code in ('CR3','CR4'):
            y-=1.24*bell(t-.655,.043)*face
        if code=='CM4':
            y+=8.38*peak;p-=8.11*peak
        if code=='CR3':
            y+=4.83*peak-4.63*ease(.923,1,t)+1.73*bell(t-.894,.104)
            p-=15.74*peak+2.26*bell(t-.983,.047)
            d+=1.49*bell(t-.789,.133); r+=.917*bell(t-.84,.092)
            y+=2.14*bell(t-.658,.092)*face
            p+=2.29*face*bell(t-.679,.108)
        if code=='CM3':
            y+=5.46*peak-3.91*ease(.921,1,t);p-=11.32*peak
        if code=='CM1':
            p-=6.93*peak;y-=4.93*ease(.911,1,t)
        if code=='CR5':
            d-=1.31*bell(t-.56,.29)
        if code=='CR6':
            d-=.53*bell(t-.61,.27)
        droop=sin(5.19*a+1.01)+.53*cos(10.71*a-.3)
        wrinkle=sin(8*a+t*5.2+.6*cos(5*a))+.37*cos(15*a-t*3.71)
        wave=wrinkle*folds*(.17+.83*(1-t)**2.4)*(1-.78*face)*sin(pi*min(aa/.35,1)*.5)**.55
        wave+=.81*folds*bell(t-.19-.073*sin(3*a+.62),.074)*(.62+.38*sin(2*a))
        wave+=folds*.67*bell(t-.27+.063*cos(3*a),.102)
        wave+=.37*folds*sin(t*27.38+1.86*cos(2*a))*bell(t-.786,.19)
        wave*=ease(1,.93,t)
        wave+=raiseBy
        if code=='CM5':y-=2.41*peak
        if code=='CR4':y-=2.78*peak
        if code=='CR5':y-=1.71*peak
        if code in ('CM3','CM5'):
            wave+=1.021*cos(20*a+3*t)*ease(.49,.02,t)
            y+=.78*cos(8*a+.42)*ease(.38,.01,t)
            y-=2.61*face*ease(.21,.0,t)
        if code=='CR3':
            wave+=1.38*bell(t-.17,.071)
        if code in ('CM1','CM3','CR3'):
            y+=cos(a)*ease(.76,.963,t)*min(1,r*.31)*1.647
        # Turn the nape gently into the crown instead of pinching in at the top.
        zrear=max(0,-cos(a))**1.45*bell(t-.743,.14)
        p-=zrear*(.92 if code in ('CR3','CM3') else .69)
        x=(r+wave)*sin(a)
        z=p+(d+wave)*cos(a)
        y+=.78*wave*sin(t*pi/2)**2+.74*folds*droop*ease(.26,0,t)
        if long:
            z-=1.16*bell(aa,.09)*ease(.655,.43,t)
        if abs(u)>=.998:
            x=0;y-=.74*folds*droop*ease(.26,0,t)
        if code in ('CM1','CM4','CM3'):x+=(5.36 if code=='CM4' else -5.67 if code=='CM1' else -4.46)*peak
        return hp(x,y,z)
    def light(u,t):
        a=abs(u)*pi;side=abs(sin(a*7+3*t))
        k=.679+.28*t+.179*cos(a*7+t*3.7)+.094*cos(a*14-3*t)+.098*sin(8*a+3.61*t)*ease(.79,0,t)
        k+=.13*bell(t-.17-.067*sin(4*a),.064)-.123*bell(t-.24-.047*sin(5*a),.067)
        k+=.13*sin(t*28+1.71*sin(4*a))*bell(t-.84,.15)
        if code=='CM1':k-=.118
        k-=.18*bell(u,.048)*ease(.77,.655,t)
        return patina(colour,k)
    us=[0,.012,.027,.048,.07,.098,.131,.165,.195,.23,.265,.296,.33,.364,.398,.43,.465,.503,.54,.576,.617,.657,.702,.75,.796,.84,.88,.916,.95,.976,1]
    rows=sorted(set([k[0] for k in keyframes]+[.033,.097,.174,.217,.286,.327,.407,.505,.566,.598,.624,.646,.698,.719,.754,.783,.843,.913,.949,.989]))
    for s in (-1,1):
        grating(us,rows,lambda u,t:arcPos(max(.0000001,u)*s,t),lambda u,t:light(u*s,t),rev=s<0,finish='mantle')
    # Bias binding follows both edges and rounds the corners of the face opening.
    levels=rows[:rows.index(.655)+1]
    def inside(u,t,d=0):
        a=arcPos(u,t,d)
        return a+V((-a.x*.068,.18,-1.32))
    def border(s,t,j=0):
        u=s*(.002+.008*j)
        return arcPos(u,t,.0)+V((.11*s*ease(.625,.51,t),-.173*ease(.55,.663,t),.055))
    for s in [-1,1]:
        def facing(u,t):
            a=arcPos(0.00001*s,t)
            b=inside(.057*s,t,-.41)
            return a.lerp(b,u)
        def edge(u,t):
            p=arcPos((.013*u+.0000001)*s,t,.109)
            lift=bell(t-.655,.084)
            return p+Z*.16+Y*lift*u*.27
        grating([0,.12,.37,.67,1],levels,facing,lambda u,t:patina(flap,.88-.57*u),rev=s>0,finish='weave')
        grating([0,.21,.77,1.6,2.46,3.1],levels,edge,lambda u,t:patina(flap,.71+.31*sin(u)+.09*cos(13*t)),rev=s<0)
        rope([edge(.0,t) for t in levels],.29 if role=='M' else .35,hem,HED,6)
        rope([edge(3.1,t) for t in levels],.165,hem,HED,5)
        if role=='R':
            for a,b in zip(levels[:-1],levels[1:]):
                if b-a<.011:continue
                p1=edge(1.62,lerp(a,b,.21));p2=edge(1.62,lerp(a,b,.72))
                rope([p1+radial(.67*s)*.096,p2+radial(.67*s)*.096],.088,ivory,HED,4)
    # Close the small join at the apex of the mask and seam running towards the nape.
    grating(span(14,-.042,.042),[0,.37,.78,1],lambda u,t:arcPos(u,.655+.038*t,.117),lambda u,t:patina(flap,.87+.18*sin(pi*t)))
    for t in [.655,.694]:
        arcLine(lambda u:arcPos(u,t,.19),-.042,.042,.216,hem,9)
    def roundBottom(t,d=0):return arcPos(t,0,d)
    for s in [-1,1]:rope([roundBottom(s*t) for t in span(30,.00001,1)],.27,hem,HED,6)
    path=[arcPos(0,t,.073) for t in rows if t>=.683]+[arcPos(1,t,.117) for t in rows[::-1]]
    rope(path,.12 if code not in ('CM4','CR1','CR5') else .223,patina(flap,.81),HED,5)
    cowlTrim(arcPos,colour,flap,hem,wide)
    stitchHood(arcPos)
    if code!='CR6':
        for s in [-1,1]:
            pts=[arcPos(.977*s,t,.11) for t in rows if .104<t<.896]
            for p0,p1 in zip(pts[:-1],pts[1:]):
                rope([p0.lerp(p1,.17),p0.lerp(p1,.68)],.073,patina(hem,.74),HED,4)
        for t in [.157,.219,.266]:
            path=[arcPos(u,t+.019*abs(1-abs(u)),.189) for u in span(6,.944,1)]
            path.extend([arcPos(-u,t-.019*abs(1-abs(u)),.189) for u in span(6,.944,1)[::-1][1:]])
            rope(path,.136,flap if t!=.219 else hem,HED,5)
    pin(arcPos(0,1),Y,.32,colour,n=6)
    if code=='CM1':astroCowl(arcPos)
    if code=='CM3':firefly(arcPos)
    if code=='CM4':rift(arcPos)
    if code=='CM5':lunar(arcPos)
    rearCowl(arcPos,colour,flap,hem)
    if code=='CR1':oak(arcPos)
    if code=='CR3':windStitch(arcPos);arrows(arcPos)
    if code=='CR4':owl(arcPos)
    if code=='CR5':eagle(arcPos)
    if code=='CR6':wyvern(arcPos)
def necker(c,trim,cover=False,y0=-1.96,tip=-16.78,points=3,cut=False,fall=.91):
    """Face veil or gathered throat scarf, with multiple bias folds."""
    tied=cover and code in ("CR2","MR1","MR2","MR6","MM7")
    def fn(a,t,d=0):
        u=abs(sin(a));f=max(0,cos(a));z=cos(a)
        if cover:
            up=y0-.56*u+.27*sin(a*3)
            lo=tip+5.51*u**1.28
            if tied:
                lo+=.43*u+4.89*max(0,-z)
                up-=1.67*max(0,-z)
            rx=lerp(9.16,9.43,t);radius=lerp(11.83,13.63,t)+1.07*sin(pi*t)
            rad=1.51*bell(t-.83,.224)*f**7
            dz=-1.48
        else:
            up=-12.37+.71*cos(3*a)+.61*sin(a*2.4)+1.15*u
            lo=tip+3.14*u**1.12
            rx=9.61+.38*t;radius=10.71+.36*t+3.33*f**3;rad=.4*cos(4*a)
            dz=-2.52
        if tied:
            rx+=1.08*max(0,-z)+.62*u
            radius+=.82*max(0,-z)
            if code=="MM7":radius-=.91*max(0,-z)
        level=t*points+.061*sin(5*a)
        wave=.77*abs(sin(pi*level))**.73
        h=lerp(lo,up,t)-fall*sin(t*pi)*(1.63-2.83*u+.59*sin(a*3.67))
        if cut:h+=1.41*t*ease(.73,.91,t)*f**6
        r=rx+d+wave
        return ringp(a,h,r,radius+wave+rad+d,dz)
    def color(a,t):
        k=.66+.12*t+.27*abs(sin(t*pi*points))**.61+.071*cos(a*7-5*t)
        return patina(c,k)
    slit=cover and not tied
    edge=1.49 if slit else pi
    grating(span(32,-edge,edge),span(7*points),fn,color,loop=not slit,finish='weave')
    for j in range(points+1):
        arcLine(lambda a:fn(a,j/points,.14),-edge,edge,.18 if j in (0,points) else .112,
                trim if j in (0,points) else patina(c,1.11),32,closed=not slit)
    if slit:
        for s in [-1,1]:arcLine(lambda u:fn(s*edge,u),0,1,.17,trim,11)
    return fn
def astroCowl(fn):
    rich=tone('302956')
    def patch(a,t,d=.18):
        u=abs(a)
        q=.655-.169*u**1.55
        v=lerp(q,.765-.129*u**1.71,t)
        gap=curve([(.478,.79),(.532,.698),(.583,.558),(.61,.42),(.637,.24),(.655,0.)],v)[0]
        target=curve([(.478,.79),(.532,.698),(.583,.558),(.61,.42),(.637,.24),(.655,0.)],q)[0]+.056*t+.016
        b=fn(sgn(a)*max(.00001,(target-gap)/(pi-gap)),v)
        return b+radial(a*.94,.65*t)*(d+.17*sin(t*pi))
    grating(span(32,-1,1),span(7),patch,lambda a,t:patina(rich,.82+.24*sin(6*a+t*2.47)),finish='astral')
    for j in [0,1]:arcLine(lambda a:patch(a,j),-1,1,.26,gold,34)
    for i in range(7):
        a=(i-3)*.26;p=patch(a,.48,.57)
        rosette(p,radial(a*.97,.58),1.01 if i!=3 else 1.34,gold,points=6,shape=.34)
    pos=fn(.057,.549)+Z*.72
    rosette(pos,radial(.72,.21),3.34,gold,points=8,shape=.412,jewelColor=jewel)
    for j in range(2):
        p=pos-X*(1.87*j)+Y*(-9.64+.67*j)
        path=arc([pos,fn(.061,.433)+Z*.78,p],8)
        rope(path,.177,gold,HED,6)
        fringe(p,radial(.67),4.76,ivory,gold,.77,strands=6)
    for j in [-1,1]:
        pts=[fn(u*j,.137,.28) for u in span(19,.087,.79)]
        rope(pts,.123,bronze,HED,5)
        for p in pts[::4]:rosette(p,radial(j*1.44,.1),.76,gold,points=4)
    necker(rich,gold,False,tip=-17.28,points=2)
def firefly(fn):
    fresh=tone('80a447');vine=tone('1d563e')
    for s in (-1,1):
        def flap(u,t):
            q=lerp(.683,.101,u)
            p=fn(s*(.006+t*(.133+.115*u)),q,.39+.56*sin(pi*u))
            return p+V((s*.98*sin(u*pi)*sin(t*pi),-1.74*u*t,1.93*(1-t)*sin(pi*u)))
        def tint(u,t):
            return patina(fresh,.59+.37*sin(2.4*u+t)+.21*abs(cos(u*6.1)))
        grating(span(19),span(7),flap,tint,rev=s<0,finish='damask')
        arcLine(lambda t:flap(t,1),0,1,.24,metal,22)
        arcLine(lambda t:flap(t,0),0,1,.21,metal,22)
        for j in range(2):
            p=fn(s*.019,.372)+Z*1.16
            controls=[p,p+V((s*5.71,-6.62,2.12)),hp(s*(7.69+1.23*j),-14.61,12.67-1.44*j),hp(s*(11.69+1.41*j),-20.63+4.03*j,11.74-1.76*j)]
            ribbon(arc(controls,13),lambda t:.118+1.69*sin(t*pi)**.79,fresh if j else vine,HED,Z,.61,metal)
        a=fn(.0,.683)+V((.0,.04,.71))
        for i in range(2):
            q=a+V((s*3.08,-.33+i*2.21,1.07))
            b=a+V((s*(4.51+i*.57),-2.43+6.59*i,-1.91))
            leaf(a,q,b,1.21,patina(fresh,1.06),HED,radial(s*.17,.36),metal,.48,9)
        p=fn(s*.1,.65,.45)
        rr=[fn(s*(.1+.531*t),.683+.079*sin(pi*t),.51) for t in span(18)]
        rope(rr,.168,gold,HED,5)
        for j in range(7):
            t=(j+.51)/7
            p=rr[1+2*j];q=rr[3+2*j]
            leaf(p,p+Y*.81+radial(s*(.28+t*1.76))*.61,q+Y*1.32,.47,metal,HED,radial(s*(.28+t*1.76)),n=4)
    gemcut(a+Z*.91,radial(0,.36),1.66,jewel,1.39,6,seat=gold)
    necker(vine,fresh,False,tip=-17.43,points=2)
def rift(fn):
    darkVelvet=tone('442050');glow=tone('e399ff')
    necker(tone('833593'),glow,True,-2.77,-17.58,4)
    for s in [-1,1]:
        for j in range(2):
            def layer(u,t):
                a=s*(.000001+.305*u+(.045+j*.087)*t*u)
                q=.655+.115*t-(.266-.108*j)*u
                p=fn(a,q,.63+.89*j)
                return p+radial(s*1.62*u,.53)*(.48+.32*j)+V((s*.89*u,-2.58*u**2+.56*t,1.18*(1-t)))
            grating(12,[0,.16,.44,.86,1],layer,lambda u,t:enamel(darkVelvet if j else base,t,3*u),rev=s<0,finish='astral')
            for t in [0,1]:arcLine(lambda u:layer(u,t),0,1,.21,metal,12)
            arcLine(lambda t:layer(1,t),0,1,.21,metal,6)
            # A turned-back strip of velvet, with enough depth to read in profile.
            grating(12,[0,.23,.53,.91,1.],
                lambda u,t:layer(u,1).lerp(fn(s*(.000001+.305*u+(.045+j*.087)*u),.747-(.266-.108*j)*u,.07),t),
                lambda u,t:patina(darkVelvet,.821-.371*t+.091*cos(u*7)),rev=s<0)
            if j:
                path=[layer(u,.48)+radial(s*(.58+.65*u))*.28 for u in span(10,.14,.94)]
                rope(path,.112,glow,HED,4)
                for a in path[::2]:
                    rope([a+V((-.24*s,-.54,.42)),a+V((.21*s,.58,-.41))],.112,glow,HED,4)
        p=fn(.062*s,.566,.27)
        path=[p,fn(s*.064,.42,.62),fn(.151*s,.23,.56),hp(s*12.77,-13.56,11.13)]
        ribbon(arc(path,13),lambda t:2.57*(.06+sin(pi*t)**.53),darkVelvet,HED,radial(s*.58),.92,metal)
    p=fn(0,.694)+V((0,.689,3.732))
    disk(p-Z*1.071,radial(0,.31),2.624,darkVelvet,2.143,4,aspect=1.62,angle=pi/2)
    disk(p,radial(0,.31),3.19,metal,.87,4,aspect=1.48,angle=pi/2)
    gemcut(p+Z*.6,radial(0,.31),2.76,jewel,1.55,4,seat=glow)
def crescent(center,normal,r,c,w=HED,angle=0,tip_floor=.001177):
    # A real curled crescent, modelled from its concave inner edge to the lip.
    e,f,n=frame(normal)
    u=e*cos(angle)+f*sin(angle);v=f*cos(angle)-e*sin(angle)
    def moon(t,h,j=1):
        x=2*t-1
        y=max(tip_floor,1-x*x)**.64
        return V(center)+r*(x*u+v*(.57-y*(.55+.53*h))+n*(j*.129*y*(.6+.4*sin(h*pi))))
    for j in [-1,1]:
        grating(22,[0,.17,.42,.79,.93,1],lambda t,h:moon(t,h,j),
            lambda t,h:patina(c,.68+.44*sin(h*pi)+.21*cos(14*t)),w,rev=j>0)
    for k in (0,1):
        grating(22,[-1,1],lambda t,j:moon(t,k,j),patina(c,.61),w,rev=k==1)
        rope([moon(t,k) for t in span(22)],.195,metal,w,5)
    return moon
def lunar(fn):
    p=fn(0,.707,.82)+V((0,.51,.51))
    moon=crescent(p,radial(0,.55),6.09,ivory)
    gemcut(p+V((0,.68,.86)),radial(0,.36),1.87,tone('b9c6f7'),1,9,seat=metal)
    pearlLine(p-Y*1.28,p-Y*2.39,p-Y*4.11,pearl,.31,4)
    pin(p-Y*4.53,Z,.76,pearl)
    for s in (-1,1):
        for j in [0,1]:
            chain=[]
            for i in range(4):
                for k in range(11):
                    t=k/11
                    q=fn(s*(.008+.248*(i+t)),.757-.052*j-.087*4*t*(1-t)+.027*bell(i+t,.23),.72+.15*j)
                    if i==0 and k<4:q=p.lerp(q,k*.25)
                    chain.append(q)
            chain.append(fn(s,.757-.052*j,.72+.15*j))
            rope(chain,.128,metal,HED,4)
            for i,q in enumerate(chain):
                pin(q,radial(s*pi*i/44),.39+.08*j+.19*(i%11==0),pearl,n=6,depth=1.49)
        for i in range(3):
            anchor=fn(s*(.03+.131*i),.002,.19)
            strand=[anchor-Y*.66*j for j in range(4)]
            rope(strand,.12,metal,HED,4)
            for j,h in enumerate(strand):
                pin(h,Z,.38+.37*(j==3),pearl,n=6)
        for i in range(9):
            u=.097+(.058*i)
            rosette(fn(s*u,.136+.049*sin(i*2.49),.46),radial(s*(.82+u*1.74)),.59*(1+.51*(i%3==1)),metal,points=4)
    necker(tone('443766'),metal,False,tip=-18.61,points=2)
def cowlTrim(fn,c,flap,hem,wide):
    # Deep, shaded lining and shaped hems on the outside. The dark fabric slips behind the ears.
    def lining(u,t):
        p=fn(u,t,-1.06)
        a=abs(u)
        return p+V((-p.x*.073,.12-.27*ease(.59,.87,t),lerp(-1.28,1.28,ease(.13,.67,a))))
    for side in [-1,1]:
        us=span(21,.000001,.637)
        grating(us,[0,.09,.21,.31,.42,.49,.53,.583,.615,.633,.655,.701,.793,.87],
                lambda u,t:lining(side*u,t),lambda u,t:patina(flap,.31+.11*cos(21*u+t*4.43)),rev=side>0,finish='mantle')
        for t in [0,.075]:
            pts=[fn(side*u,t,.21) for u in span(48,.00001,1)]
            rope(pts,.156 if t else .276,hem,HED,5)
        # A folded facing with a dark shadow under the top seam.
        def strip(u,t):
            return fn(side*u,t,.121+.23*sin(t*pi/.077))
        grating(span(44,.00001,1),[0,.008,.036,.063,.074,.077],
            strip,lambda u,t:patina(flap,.52+.33*abs(sin(41*t))+.084*cos(u*23)),rev=side<0)
        if role=='M':
            for i in range(9):
                u=.048+.108*i
                n=radial(side*(.52+2.59*u))
                p=strip(u,.039)+n*.11
                rosette(p,n,.877 if i%2 else .58,hem,points=4,shape=.35)
        else:
            for k in range(24):
                u=k/24
                rope([strip(a,.036)+radial(side*(.59+2.52*a))*.094 for a in [u+.001,u+.027]],.083,ivory,HED,4)
        if not wide:continue
        # A controlled cascade around the cheek, opening at the shoulder.
        def drop(u,t):
            v=.541-.516*t
            a=side*(.023+.17*u+.012*sin(11*t))
            p=fn(a,v,.54+.74*sin(pi*u)+1.5*t**1.82)
            sidefold=1.44*sin(3*pi*t+.57)
            p.x+=side*(.102+sidefold*.59)*t
            p.z+=1.9*bell(u,.51)*sin(pi*t)
            p.y-=1.67*(1-u)*t**1.73
            return p
        grating(span(8),span(19),drop,lambda u,t:patina(c,.59+.34*sin(pi*u)+.12*sin(t*11)),rev=side>0,finish='mantle')
        for u in (0,1):
            rope([drop(u,t) for t in span(19)],.241,hem,HED,5)
        rope([drop(u,1) for u in span(8)],.285,hem,HED,5)
        if code=='CM5':
            p=drop(.01,1)
            for j in range(3):pin(p-Y*.72*j,Z,.44+.31*(j==2),pearl,n=7)
    # The close skull cap is lined up with the hairline and joined to the hood over the brow.
    def brim(a,t,d=0):
        lo=4.943-2.71*abs(sin(a))**2+.24*cos(3*a)
        return ringp(a,lo+t*4.13,9.74-.7*t+d,11.63-.91*t+d,-1.37)
    grating(span(26,-1.54,1.54),[0,.04,.19,.51,.94,1],lambda a,t:brim(a,t),
        lambda a,t:patina(flap,.77-.431*t+.097*cos(11*a)),finish='hide')
    arcLine(lambda a:brim(a,0,.072),-1.48,1.48,.282,patina(hem,.69),26)
    if code in ('CM4','CR4','CR3','CR6'):return
    # Dark coif around the temples, ending just outside the eyes.
    for s in (-1,1):
        def coif(u,t):
            a=lerp(.808-.17*ease(.14,.0,t),1.54,u)
            h=lerp(-12.44,8.19,t)
            p=ringp(s*a,h,9.59+1.18*sin(pi*t),11.81+.33*cos(pi*u),-1.64)
            return p
        grating(8,10,coif,lambda u,t:patina(flap,.33+.11*sin(16*u+4*t)),rev=s<0,finish='weave')
        rope([coif(0,t) for t in span(10)],.27,patina(flap,.54),HED,5)
def oak(fn):
    bottle=tone('42632b');warm=tone('b47435')
    p=fn(.044,.511,.64)
    t=fn(.176,.774,1.61)
    q=fn(.152,.673,3.72)
    def stem(u):return bez([p,q,t],u)
    n=radial(.77,.36)
    axis=V((.51,.74,-.49)).normalized()
    a=V((.933,-.294,-.15)).normalized()
    def blade(u,v):
        r=2.26*(.026+sin(pi*u)**.67*(1.11-.26*u))*(1+.22*sin(u*8*pi))
        return stem(u)+a*(v*r)+axis*(.55*v*v)+n*((1.-abs(v))*.481+.83)
    grating(span(24),[-1,-.72,-.09,.09,.74,1],blade,lambda u,v:patina(jewel,.48+.53*sin(u*pi)+.26*v))
    for k in [-1,0,1]:
        rope([blade(u,k) for u in span(24)],.123 if k else .232,ivory if k==0 else jewel,HED,5)
    for j in range(4):
        for side in [-1,1]:
            rope([blade(.16+j*.162,.0)+n*.113,blade(.26+j*.162,side*.46)+n*.12,blade(.29+j*.162,.83*side)],.078,gold,HED,4)
    for j in [0,1]:
        q=p+V((1.24+j*1.42,-3.27+j*.91,-1.36*j))
        rope(arc([p,p+V((2.27,-.27,-1.31*j)),q],6),.21,bronze,HED,5)
        sweepHorn([q,q-Y*1.96,q-Y*2.31],1.05,warm,n=6,sides=8,bulge=.28,tip=ivory)
        disk(q,Y,1.26,leather,.71,9)
    handle=necker(tone('995527'),warm,False,tip=-18.12,points=3)
    path=[handle(a,.146,.42) for a in span(19,-.956,.956)]
    rope(path,.19,ivory,HED,5)
def arrows(fn):
    cream=tone('efd6a2');pine=tone('1d6f65')
    def beak(a,t):
        m=abs(a);side=sgn(a)
        p=fn(side*.000001,.657-.155*m**1.7)
        b=fn(a*.326,.859-.173*m)
        point=fn(side*.037,.671)
        # V-shaped brow and a lowered overhanging point at the apex, bound into the hood.
        edge=p.lerp(point,.34*bell(a,.57))
        edge.y-=2.594*bell(a,.39)
        edge.z+=5.433*bell(a,.52)
        return edge.lerp(b,t)+V((.16*a,.48*sin(pi*t),.837+1.163*sin(pi*t)*(1-m)))
    grating(span(32,-1,1),span(12),beak,lambda a,t:enamel(pine,t,a*2.6),finish='hide')
    for s in (-1,1):
        grating(span(16,0,1),[0,.5,1],lambda u,t:beak(s*u,0).lerp(fn(s*.000001,.657-.155*u**1.7)-Z*.61,t),lambda u,t:patina(tone('17383d'),1-.51*t),rev=s>0)
        rope([beak(s,t) for t in span(12)],.199,cream,HED,5)
    for i in (0,1):
        path=[beak(a,i) for a in span(26,-1,1)]
        rope(path,.46 if not i else .176,cream,HED,5)
    for j in [0,1]:
        for s in (-1,1):
            pts=[beak(s*t,.118+.259*j+.586*t) + V((0,.02,.357)) for t in span(12,0,.829-j*.106)]
            ribbon(pts,lambda t:.834-.574*t,cream,HED,radial(s*.36,.65),.31)
    p=fn(1,.818,.537)
    disk(p,-Z,1.96,gold,1.136,10)
    gemcut(p-Z*.917,-Z,1.423,pine,1.171,4,seat=cream)
    for j in [0,1]:
        path=[p,p+V((4.773,-1.79,-4.371)),p+V((7.745-j*3.491,-8.971,-4.381)),p+V((11.636-4.23*j,-9.936-6.38*j,-6.611))]
        def stream(u,t,d=0):
            q=bez(path,t)
            return q+V(((1-.157*t)*u,.674*u+.743*abs(u)*t**7,
                   -d-.449*cos(3.14*u+1.619*t)+.649*sin(t*7.3+j)))
        for dir in [-1,1]:
            grating(span(6,-1.31,1.31),18,lambda u,t:stream(u,t,.164*dir),
                    lambda u,t:patina(cream,.86+.217*sin(u*4+t)+.143*cos(t*8.77)),rev=dir<0,finish='weave')
            arcLine(lambda t:stream(1.31*dir,t),0,1,.179,cream,18)
            arcLine(lambda t:stream(t,1,.083*dir),-1.31,1.31,.173,cream,9)
        for i in range(3):
            t=.476+.151*i
            path1=[stream(u,t+.046*abs(u),.246) for u in span(7,-.941,.941)]
            rope(path1,.147,gold,n=4)
    collar=necker(tone('233441'),cream,True,-2.67,-17.43,2)
    for s in [-1,1]:
        ribbon([collar(t*s,.283+.27*t,.41) for t in span(14,0,1.03)],lambda t:.831-.55*t,cream,HED,radial(s*.49),.28)
def owl(fn):
    satin=tone('452848');silver=tone('bc92ae')
    dark=tone('291e32')
    # Ease the high diagonal seam under the lower eyelid, preserving the pointed mask at the nose.
    cover=necker(dark,silver,True,(-2.52 if F else -2.34),-17.24,3,True)
    for s in (-1,1):
        # Projecting owl tufts and a split silver brow.
        p=fn(s*.191,.677,.21)
        for j in range(3):
            quill([p,p+V((s*4.03,2.46,-1.19)),p+V((s*(8.16-j*.84),8.73-2.33*j,-4.71))],
                   1.28,patina(satin,1.24-.087*j),silver,HED,radial(s*.74),n=8,cut=j==0)
        path=[fn(s*(.0001+t*.226),.665-.011*t,.48) for t in span(10)]
        for j,pos in enumerate(path):
            t=j/10
            pos.y+=1.58*sin(t*pi)
            pos.z+=.92
        ribbon(path,lambda t:.73+.26*sin(t*pi),silver,HED,radial(s*.49,.61),.42,patina(silver,.61))
        p=fn(.014*s,.273,.42)
        disk(p,radial(s*.75),1.29,silver,.71,9)
        pin(p+radial(s*.75)*.41,radial(s*.75),.76,pearl)
        for i in range(2):
            a=[fn(s*u,.311+.037*cos(6*u)-i*.082,.41) for u in span(17,.058,.649)]
            rope(a,.162,silver,HED,5)
        path=[cover(s*a,.91-.19*sin(a*2.03),.28) for a in span(9,.05,.89)]
        rope(path,.131,silver,HED,5)
    gemcut(fn(0,.685,.782)+Z*1.36,radial(0,.43),1.61,jewel,1.72,4,seat=silver)
def eagle(fn):
    slate=tone('244063');cream=tone('ffe7c9')
    for s in (-1,1):
        p=fn(s*.157,.607,.59)
        wing(p,s,11.17,cream,bronze,num=4,rise=.82,rotateZ=-.52)
        n=radial(s*.91,.2)
        disk(p+n*.68,n,2.24,bronze,.88,12)
        pin(p+n*1.39,n,1.67,gold)
        path=arc([fn(0,.665,1.29),fn(.074*s,.781,1.83),p+n*.81],14)
        ribbon(path,lambda t:.86-.54*t,metal,HED,radial(.552*s,.48),.41)
        for i in range(7):
            u=lerp(.04,.571,i/6)
            a=fn(s*u,.15,.26)
            q=a+radial(s*(u*2.31+.51))*(1.83+u)
            b=q-Y*(6.63-2.69*u)
            quill([a,q-Y*2.67,b],1.41,cream,bronze,HED,radial(s*(u*2.31+.61)),n=6,cut=False)
    b=fn(0,.651,.27)
    for side in [-1,1]:
        def pt(t,u):
            h=fn(.132*side*t,.655+.083*u-.063*t)
            h.z+=(6.44-3.36*u)*(1-t)**1.36
            h.y-=3.76*(1-t)**1.78*(1-u)**1.54
            return h+V((0,.26,.19))
        grating(10,8,pt,lambda t,u:patina(cream,.68+.43*sin(pi*t)+.21*u),rev=side<0,finish='steel')
        for k in [0,1]:arcLine(lambda t:pt(t,k),0,1,.23,metal,12)
        pin(pt(.36,.45)+Z*.16,radial(side*.62,.58),.39,bronze)
    collar=necker(leather,metal,False,tip=-18.94,points=2)
    for i in [0,1]:
        p=collar(0,.26+i*.47,.48)
        pts=[p+V((2.42*cos(a)*1.13,1.29*sin(a),.09)) for a in span(8,pi/8,TAU+pi/8)]
        rope(pts,.31,metal,HED,5,closed=True)
        rope([p+Y*1.16,p-Y*.93],.18,metal,HED,5)
def wyvern(fn):
    rust=tone('aa3721')
    black=tone('251c29')
    wrapped=necker(black,bronze,True,-2.49,-19.78,4)
    # Overlapping orange scales run from the crown towards the neck.
    for s in [-1,1]:
        for j in range(5):
            for i in range(5):
                u=.084+i*.191+.031*(j%2)
                t=.858-j*.145+.026*sin(i*2.436)
                tip=max(.021,t-.213)
                a=fn(s*u,t,.541)
                p=fn(s*u,(t+tip)*.5,1.92)
                b=fn(s*u,tip,1.32)+V((s*.51,-1.16,-1.44))
                n=radial(s*(lerp(.121,pi,u)+.44*(1-u)),.4+.18*t)
                ribbon(arc([a,p+n*1.16,b],6),lambda q:(3.83-1.23*t)*(.052+sin(q*pi)**.47),
                     patina(rust,.94+.16*((i+j)%2)),HED,n,1.07,bronze)
        path=[fn(s*.027,t,.53) for t in span(14,.33,.653)]
        rope(path,.64,metal,HED,7)
        pt=path[0]
        for j in range(3):
            disk(pt-Y*.59*j,Y,1.18,metal if j!=1 else jewel,.61,9)
        sweepHorn([pt-Y*1.16,pt+V((s*.43,-3.9,1.61)),pt+V((s*.94,-7.84,2.73))],1.18,ivory,n=9,sides=7,tip=pearl)
    gemcut(fn(0,.685,1.19),radial(0,.44),1.73,jewel,1.52,4,seat=gold)
