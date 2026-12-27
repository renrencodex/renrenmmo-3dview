"""游侠军装，皮具、镜片、风巾、兽面和翼盔。"""
def controlLens(p,n,dye,edge,scale=1):
    p=V(p)
    e,f,g=frame(n)
    t=scale
    disk(p,g,4.416*t,charcoal,2.478*t,20)
    p=p+g*1.15*t
    disk(p,g,4.23*t,bronze,1.07*t,20)
    hoop(p+.55*t*g,g,3.863*t,edge,.406*t,n=23)
    disk(p+g*.54*t,n,3.55*t,ink,.816*t,22)
    start=len(B.pts)
    def cap(a,r):
        return p+g*t*(1.21+1.01*(1-r*r))+(e*cos(a)+f*sin(a))*t*3.29*r
    def color(a,r):
        k=cos(a)*r;h=sin(a)*r
        q=.74+.46*h+.143*sin(3.2*a)*r+.18*bell(k-h-.43,.16)-.16*bell(k-h+.14,.31)+.19*(1-r)
        q+=.478*bell(h-k-.79,.187)+.49*bell(h-k-.49,.076)
        return patina(dye,q)
    grating(span(22,0,TAU),[1,.91,.77,.585,.421,.248,.015],cap,color,loop=True,cap=False)
    B.glass.append((start,len(B.pts)))
    hoop(p+g*1.19*t,g,3.29*t,gold,.141*t,n=21)
    for j in (0,1):
        pos=cap(2.07+.32*j,.791)+g*.1
        pin(pos,g,(.35-.21*j)*t,pearl,n=7)
    for i in range(6):
        a=TAU*i/6
        q=p+t*(4.34*(e*cos(a)+f*sin(a))+.26*g)
        pin(q,g,t*.26,edge,n=5)
def patrol():
    cap=tone('514956');welt=tone('b0703a');brown=tone('492422')
    orange=tone('e95813')
    hatLining(charcoal,-7.61)
    c=hatCore(cap,welt,[(0,1.43,10.71,12.76,0,0),(.11,3.94,11.17,13.17,0,0),(.42,7.56,12.04,13.81,0,.45),
        (.76,13.92,12.58,14.58,.89,.43),(.884,15.52,10.31,12.49,.79,.46),(1,16.37,2.23,2.98,.69,.58)],.56,.41,.734,.267)
    belt=sweat(c,brown,welt,.11,.457,True)
    arcLine(lambda a:c(a,.79,.14),0,TAU,.284,welt,44,closed=True)
    for j in range(8):
        a=j*pi/4
        rope([c(a,t,.176) for t in span(12,.61,1)],.156,brown,HED,5)
    disk(hp(.69,16.47,-.87),Y,2.42,welt,.54,12)
    def peak(u,t,d=0):
        a=u*1.15
        return ringp(a,3.68+d-1.18*t**1.41-1.09*abs(u)**1.68,
                     10.67+t*3.03,12.11+t*(7.27-2.38*u*u))
    grating(span(28,-1,1),span(6),lambda u,t:peak(u,t),lambda u,t:enamel(cap,t,u),rev=True,finish='hide')
    for t in [0,.89,1]:arcLine(lambda u:peak(u,t,.094),-1,1,.33 if t!=.89 else .121,brown if t!=.89 else welt,30)
    for j in range(26):
        v=(j-12.5)/13.
        rope([peak(v-.021,.809,.13),peak(v+.021,.809,.13)],.073,bone,HED,4)
    for s in [-1,1]:
        lappets(s,cap,welt,12.17,.7)
        p=hp(s*10.84,-1.81,1.51)
        n=radial(s*1.483)
        disk(p,n,4.21,cap,1.23,14,aspect=1.18)
        hoop(p+n*.57,n,3.89,brown,.316,aspect=1.17,n=16)
        pts=[p+n*1.21+Z*t*3.31-Y*t*1.47-Y*.54 for t in span(7,-1,1)]
        ribbon(pts,1.34,brown,HED,n,.41,welt)
        pin(pts[-1]+n*.49,n,.76,gold)
        pin(pts[0]+n*.41,n,.61,welt)
        hoop(p+n*1.23,n,3.8,welt,.24,aspect=1.19,n=18)
        p=belt(s*1.236,.437,.67)
        n=radial(s*1.276);e,f,g=frame(n)
        rect=[p+e*x*1.97+f*y*1.78 for x,y in [(-1,1),(1,1),(1,-1),(-1,-1),(-1,1)]]
        rope(rect,.331,gold,HED,6,closed=True)
        rope([p-e*2.011,p+e*.633],.271,welt,HED,6)
        pin(p+g*.27,g,.52,metal)
        p=hp(4.946*s,7.24,12.41)
        n=radial(s*.371,.081)
        controlLens(p,n,tone("f07e15"),gold,.97)
    rope([hp(-2.49,6.66,14.13),hp(0,7.33,14.86),hp(2.49,6.66,14.13)],.472,welt,HED,7)
    p=hp(0,12.77,13.07)
    disk(p,Z,2.62,brown,.651,10)
    hoop(p+Z*.38,Z,2.217,welt,.206)
    rosette(p+Z*.623,Z,2.59,gold,points=4,shape=.242,jewelColor=jewel)
    scarf=necker(orange,leather,True,-1.92,-18.67,5)
    for i in [-1,1]:
        path=[scarf(i*(.31-.28*t),.34-.306*t,.24) for t in span(7)]
        rope(path,.148,gold,HED,4)
def wheelHub(p,n,r,edge,c,w=HED,blades=5,aperture=False):
    e,f,g=frame(n)
    if not aperture:disk(p,g,r,patina(c,.581),r*.28,16,w)
    hoop(p+g*r*.17,g,r,edge,.087*r,w,n=20)
    for i in range(blades):
        a=i*TAU/blades
        path=[]
        for t in span(7):
            b=a+.761*(1-t)**2
            path.append(p+(e*cos(b)+f*sin(b))*r*lerp(.19,1,t)+g*r*(.19+.17*sin(pi*t)))
        ribbon(path,lambda t:r*(.034+.141*sin(pi*t)),c,w,g,r*.113,edge)
    pin(V(p)+g*r*.39,g,.29*r,edge,w,10)
def caravan():
    apricot=tone('df7925');teal=tone('10867c')
    hatLining(apricot,-5.37)
    fn=hatCore(apricot,metal,[(0,2.54,11.47,13.57,0,0),(.21,5.61,13.43,15.14,0,.11),
                 (.388,9.27,14.08,15.931,-.61,0),(.61,13.03,13.43,15.26,-.63,-.82),(.747,15.26,10.13,12.54,-.79,-.92),
                 (.91,17.43,6.38,7.54,-.71,-.44),(1,18.96,.36,.52,-.71,0)],-.71,.16,1,.46)
    # Successive gathers meet on one common waved seam so the ribbons can never invert.
    def clothEdge(a,t,d=0,roll=0):
        k=.162*sin(a+.41+1.48*t)*sin(pi*(t+.13))+.054*cos(2*a-2.07*t)+.019*cos(5*a+3.62*t)
        q=t+k*min(1,1.5*(1.-t))
        h=fn(a,sat(q),(1.49+roll+d)*min(1,(1-t)*6.67))
        return h+Y*(min(0,q)*15.-.93+.96*t)
    for j in range(8):
        def at(a,t,d=0):
            x=(j+t)/8.
            b=sin(pi*t)**.716
            return clothEdge(a,x,d,b*1.17)+Y*(b*(.62+.62*x))
        c=patina(apricot,.933+.097*cos(j*2.77))
        grating(span(44,0,TAU),[0,.077,.24,.398,.67,.863,.94,1],lambda a,t:at(a,t),
            lambda a,t:patina(c,.65+.46*sin(pi*t)**.761+.056*sin(7*a+j)),loop=True,finish='weave')
        if j in (1,3,6):
            arcLine(lambda a:at(a,.317,.096),0,TAU,.116,metal,44,closed=True)
    for i in range(6):
        a=TAU*i/6
        path=[clothEdge(a+1.13*t,.736+.25*t,.191+1.36*sin(pi*t)**.784,.274) for t in span(12)]
        rope(path,lambda t:.133+.773*sin(pi*t),patina(apricot,.92+.084*(i%2)),HED,7,metallic=False)
    disk(hp(-.71,18.94,-1.37),Y,1.93,bronze,.71,10)
    pin(hp(-.71,19.62,-1.37),Y,1.03,gold,n=8)
    def band(a,t):
        u=.365+.126*t+.117*sin(-a+.63)
        return clothEdge(a,u,.14,.312+1.544*sin(pi*t)**.781)
    grating(span(48,0,TAU),[0,.11,.37,.6,.817,.94,1],band,lambda a,t:patina(apricot,.841+.18*sin(pi*t)+.11*cos(5*a-.62)),loop=True,finish='weave')
    for t in [.32,.62]:arcLine(lambda a:band(a,t)+radial(a)*.069,0,TAU,.117,gold if t>.53 else bronze,48,closed=True)
    p=hp(10.06,7.96,13.653)
    n=radial(.646,.147)
    disk(p-n*1.772,n,3.79,patina(teal,.736),3.14,16)
    wheelHub(p,n,4.27,gold,bronze)
    for j in [0,1]:
        q=p+V(((2*j-1)*3.954,1.64*(1-2*j),-2.23*(2*j-1)-.396))
        pin(q,n,.946,metal,n=8)
    scarf=necker(teal,bronze,True,-2.36,-18.64,4,fall=1.17)
    # A double woven hem continues on around the jaw toward the tie.
    def sash(u,v,d=0):
        a=-1.986+3.127*u
        return scarf(a,.341-.142*sin(u*pi)+.14*u+.126*v,.241+d+.061*(1.-v*v))
    grating(span(46),span(10,-1,1),sash,lambda u,v:enamel(tone("258681"),(.7+.3*v),u*4.71,-.13),finish='weave')
    for j in (-1,1):
        rope([sash(t,j,.054) for t in span(50)],.218,metal,HED,5)
    stitchedVine(lambda u,v:sash(u,v,.203),lambda u:radial(-1.986+3.127*u),9,gold,metal,.143)
    # A second scarf at the back is tucked under the cap and under the mask.
    def veil(u,t,b=0):
        a=1.524+(TAU-3.048)*u+(-.39*t)*cos(pi*u)
        radius=9.913+1.19*t+.519*cos(10.76*u+3.07*t)-.68*sin(t*pi)+b-1.98*(1-t)**4
        return ringp(a,lerp(-16.319+.543*cos(u*6.73)+1.971*(2*u-1)**2,5.61+1.32*cos(5.63*u),t),radius,radius+1.77,-1.98)
    grating(42,14,veil,lambda u,t:enamel(patina(teal,.73),t,u*4,-.23*sin(u*24+4*t)),finish='weave')
    for i in range(3):
        for side in [-1,1]:
            def curl(t):return veil((1-t*.98)*.50*side+.5,.719+.129*i-.253*t,.433)
            ribbon([curl(t) for t in span(16)],lambda t:1.34*(.87+.28*sin(pi*t)),patina(teal,.83+.17*i),
                 HED,lambda t:radial(1.12+(TAU-2.24)*((1-t*.98)*.50*side+.5)),.451)
    # Tuck a crossband behind the turbine; repeat its studs.
    for a in [-.783,.838]:
        def cross(t):
            return clothEdge(a+.387*t,.058+.423*t,-.691+2.631*sin(pi*t)**.463,.113)
        path=[cross(t) for t in span(17)]
        ribbon(path,lambda t:.986+.461*sin(t*pi),teal,HED,lambda t:radial(a+.387*t),.483,gold)
        for t in [.293,.42,.547,.674]:
            pos=cross(t);n=radial(a+.387*t)
            pin(pos+n*.594,n,.186,gold,n=5)
    # Fabric rosette closes the gathered joins at the nape.
    p0=veil(.5,.656,.911)
    disk(p0,-Z,2.086,patina(teal,.74),.744,10)
    hoop(p0-Z*.354,-Z,1.851,gold,.23,n=15)
    pin(p0-Z*.886,-Z,.743,metal,n=7)
    knot=scarf(1.117,.819,2.671)
    n=radial(1.226)
    braid(arc([knot,p+Y*-5.+Z*1.4,p-Y*2.84+n*.44],19),1.57,teal,cloth,turns=3)
    for i in range(2):
        p=knot+V((.71,-.53,.12))
        paisleyTail([p,p+V((5.63,-3.73-i*.89,2.23)),p+V((11.893,-3.11-i*7.676,-1.671)),p+V((15.677-i*2.11,-4.73-i*6.16,-6.71))],
            2.691,teal,gold,metal,radial(.51))
    knot=knot+n*1.437
    cabochon(knot,n,3.28,2.791,2.673,teal,.39)
    for j in [-1,1]:
        p=knot+n*1.89
        path=arc([p+Y*2.69+Z*j*.76,p+Z*4.88*j+Y*1.07+n*1.07,p+n*.76,p-Y*3.13-Z*1.77*j],16)
        ribbon(path,lambda t:.611+.671*sin(pi*t),teal,HED,n,.814,patina(teal,.684))
    for j in range(3):
        p1=knot+n*1.17+Y*(j-1)*1.33
        for s in [-1,1]:
            path=arc([p1,p1+Z*s*2.97+n*.67,p1+Z*s*2.29-Y*2.14-n*.86],6)
            rope(path,.68,patina(teal,1+j*.039),HED,6)

def crestEar(s,p,n,out,r,h,dye,edge,lining,tuft=False,inset=False):
    p=V(p);e,f,g=frame(n)
    def at(u,t,d=0):
        b=(1.-t)**.711*(.84+.34*sin(t*pi))
        return p+e*(s*(out*t+.23*r*sin(pi*t))+u*r*b)+f*h*t+g*((.8+1.17*abs(u)**2)*b+1.41*sin(pi*t)-t**2*1.89+d)
    steps=span(14,0,.989)
    grating(span(9,-1,1),steps,lambda u,t:at(u,t),lambda u,t:patina(lining,.56+.39*abs(u)+.23*sin(t*pi)))
    grating(span(9,-1,1),steps,lambda u,t:at(u,t,-.29-(1-t)**.46*(1-u*u)*3.63),
      lambda u,t:enamel(dye,t,u*1.79),rev=True)
    for a in [-1,1]:
        path=[at(a,t) for t in steps]
        ribbon(path,lambda t:.46+r*.124*(1-t**3),dye,HED,g,.67,edge)
        if inset:
            inner=[at(a*.67,t,.17) for t in span(11,.11,.951)]
            rope(inner,.171,edge,HED,5)
    if inset:
        for j in range(7):
            v=.12+j*.111
            path=[at(t*.75*s,v+.092*t,.13) for t in span(6,-1,1)]
            rope(path,.133,edge,HED,5)
    if tuft:
        for i in range(4):
            ps=[at((i-2)*.34*s,.716,.152),at(s*.41,.96,.13)+e*s*(i-2)*.76,at(s,.99)+e*s*(i+1)*.71+f*(6.1-i*.98)]
            leaf(*ps,.678 if i!=1 else .916,ink,HED,g,lip=graphite)
def snowBob(p,n,r,dye,w=HED,spotted=True):
    e,f,g=frame(n)
    def pnt(a,t):
        u=cos(t)
        return V(p)+r*(u*sin(a)*e+1.09*f*sin(t)+g*u*cos(a))*(1+.059*sin(8*a+2*t)*cos(7*t))
    grating(span(14,0,TAU),span(9,-pi*.48,pi*.48),pnt,lambda a,t:patina(dye,.896+.12*cos(7*a-9*t)+.112*sin(t)),w,True,cap=True)
    if spotted:
        for k in range(7):
            a=1.19*sin(k*2.19)
            t=-.71+k*.224
            pos=pnt(a,t)
            pin(pos,(pos-p).normalized(),r*(.136+.092*cos(k)),graphite,w,n=5,depth=.31)
    for i in range(6):
        a=i*TAU/6
        k=pnt(a,.24)
        leaf(k,k+g*r*.24*cos(a)-Y*.59*r,k-Y*(.91+.23*sin(4*a))*r,
            .246*r,dye,w,normal=g*cos(a)+e*sin(a),n=3)
def pawRelief(p,n,r,dye,w=HED):
    e,f,g=frame(n)
    for i in range(4):
        a=pi*(.116+.252*i)
        pin(p+r*(e*cos(a)*.761+f*sin(a)*.712),g,r*.19,dye,w,n=6)
    for s in (-1,1):
        pin(p-g*.05*r+e*s*.192*r-f*.386*r,g,r*.322,dye,w,n=7)
    pin(p-f*.178*r+g*r*.12,g,r*.34,dye,w,n=7)
def lynx():
    mist=tone('25428d');trim=tone('f4ddcb');blue=tone('a1bde8')
    carapace(mist,5,blue)
    darkInner(tone('2d2642'))
    veil=regaliaVeil(mist,trim,-14.84,.756,6,True)
    for t in [.09,.86]:
        p=[veil(a,t,.27) for a in span(44)]
        braid(p,.59,trim,blue,turns=10)
    path=[veil(a,1,.12) for a in span(44)]
    rope(path,.528,blue,HED,6)
    for j in range(22):
        a=.007+j*.0463
        p,q=veil(a,.061,.41),veil(a+.04,.063,.41)
        n=radial(.94+a*4.47,-.14)
        cabochon(p.lerp(q,.5)-Y*.452,n,1.74,1.079,1.181,trim,.144*sin(j),n=8,rows=4)
    mask=necker(tone('2c3051'),blue,True,-5.86,-15.97,3)
    for a in [0,1]:
        path=[veil(a,t,.22) for t in span(12,0,.88)]
        rope(path,.829,trim,HED,7,metallic=False)
        for j in range(6):
            p=path[2*j+1]
            leaf(p,p+Z*.74-Y*1.3,p-Y*2.97+Z*.71,.79,trim,HED,n=3)
    def face(a,t,d=0):
        u=abs(sin(a))
        h=lerp(-6.181+1.36*u-1.17*bell(u-.27,.173)+.618*bell(u-.656,.211),8.61-2.12*u*u+1.69*(1-u)**3,t)
        r=11.22+1.391*sin(t*pi)+d
        return ringp(a,h,r,r+2.93+max(0,cos(a))**13*(4.513-4.21*t))
    grating(span(36,-1.54,1.54),span(11),lambda a,t:face(a,t),lambda a,t:enamel(trim,t,a,-.31*bell(.42-t,.19)),finish='hammer')
    for t in [0,.949,1]:
        path=[face(a,t,.136) for a in span(28,-1.46,1.46)]
        rope(path,.24 if t!=.949 else .111,steel if t==.949 else pearl,HED,5)
    for s in [-1,1]:
        crestEar(s,hp(s*7.39,5.739,3.91),radial(.38*s),6.13,4.494,11.833,trim,trim,tone('6e4867'),True)
        for j in range(6):
            p=hp(s*(8.461+j*.581),6.26+j*.313,7.534-j*.617)
            tip=hp(s*(11.91+j*.573),12.33+j*.487,4.749-j*.661)
            leaf(p,p+V((s*1.622,2.54,1.54)),tip,1.03-.06*j,patina(trim,.941+.109*(j%2)),HED,radial(.56*s),lip=bone,depth=.761,n=5)
        def lid(a,u):
            t=.35+.092*a+.169*a*a-.072*sin(pi*a)
            return face(s*(.214+.704*a),t+.129*u*sin(pi*a)**.879,.281)
        grating(span(13,.007,.993),span(5,-1,1),lid,lambda a,u:patina(tone("190f24"),.37+.272*(1-u)),rev=s<0)
        for u in [-1,1]:
            path=[lid(t,u)+radial((.216+t*.724)*s)*.269 for t in span(15)]
            ribbon(path,lambda t:.138+(.353 if u==-1 else .741)*sin(t*pi)**.69,ivory if u>0 else bone,HED,
                lambda t:radial((.214+t*.727)*s),.656,tone('865646') if u>0 else trim)
        n=radial(s*.779)
        for j in (0,1):
            path=through([face(s*a,t,1-h) for a,t,h in ([(.164,.301,.461),(.306,.563,-.101),(.529,.649,.184),(.781,.726,.134),(.945,.718,.69)]
                  if j else [(.198,.201,.49),(.467,.111,.061),(.819,.247,.214),(1.006,.363,.331)])])
            ribbon(path,lambda t:.144+(.48+.26*j)*sin(pi*t)**.843,ivory,HED,n,.781,trim)
        # Folded patches conform to the mask, including over its taper into the cheek.
        for i,(a,t,b,h) in enumerate([(.151,.781,.062,.057),(.259,.887,.046,.031),(.353,.751,.044,.039),
                (.437,.847,.079,.056),(.627,.834,.064,.067),(.753,.827,.039,.05),(.891,.828,.058,.042),
                (.975,.614,.063,.053),(1.111,.761,.065,.088),(1.233,.585,.059,.064),(1.046,.461,.07,.076),
                (1.073,.199,.066,.081),(.961,.254,.044,.072),(.841,.126,.047,.041),(.732,.181,.029,.034),
                (.351,.069,.019,.019),(1.36,.813,.076,.067),(1.392,.215,.055,.072)]):
            def spot(u,v):
                m=(.96+.112*cos(3*u)+.11*sin(2*u+i))*(1.-v)
                return face(s*(a+m*b*cos(u)),t+m*h*(sin(u)+.41*cos(u+i)),.146+.066*v)
            grating(span(9,0,TAU),[0,.26,.62,.993],spot,lambda u,v:patina(tone('4c3846'),.86+.27*cos(u+i)+(.54-v)*.54),
                loop=True,rev=s<0)
        p=hp(s*1.768,-5.119,16.078)
        n=radial(s*.381,-.117)
        cabochon(p,n,2.38,2.078,2.34,trim,tilt=-s*.521,box=.733,n=13,rows=6)
        for i in range(3):
            q=p+V((s*(.763+.39*i),-.287+i*.41,1.77-.27*i))
            pin(q,n,.173+.023*i,tone('ae7763'),n=5,depth=.417)
        path=[face(s*a,.012,.147) for a in span(13,.087,1.16)]
        ribbon(path,lambda t:.173+.399*sin(pi*t),trim,HED,lambda t:radial(s*(.19+.931*t),-.117),.442,tone("b1714f"))
        path=[face(s*a,.972,.177) for a in span(16,0.,1.441)]
        a=path[-1]
        rope(path,.343,pearl,HED,6)
        n=radial(s*1.448)
        p=hp(s*12.621,.381,.64)
        disk(p,n,3.92,mist,1.16,16)
        hoop(p+n*.79,n,3.64,trim,.41)
        pawRelief(p+n*1.21,n,2.61,trim)
        for j in range(2):
            q=p+V((s*4.61,-9.684-2.71*j,3.547-5.813*j))
            ps=arc([p+n*.571-Y*2.64,p+V((s*3.56,-5.35,1.376-3.41*j)),q],26)
            braid(ps,.726,trim,blue,turns=5)
            disk(q,Y,1.26,sil,.79,9)
            snowBob(q-Y*2.04,n,2.526,trim)
    p=hp(0,-4.139,18.184)
    bevelPoly([p+V((x,y,0)) for x,y in [(-1.67,.76),(0,1.12),(1.67,.76),(1.27,-.22),(0,-1.37),(-1.27,-.22)]],Z,ink,1.56,edge=graphite,peak=.4)
    for s in [-1,1]:
        p=face(0,.493,.782)
        leaf(p,face(s*.244,.91,.62),capSurf(s*.667,.577,.76),.76,sil,HED,normal=radial(s*.17,.338),lip=steel)
        path=[face(0,.573,.39),face(.173*s,.815,.382),face(s*.382,.97,.453)]
        ribbon(arc(path,9),lambda t:.156+.567*sin(t*pi),trim,HED,radial(s*.297,.478),.71,bone)
        bezier=[hp(0,-4.13,18.18),hp(0,-5.791,18.461),hp(s*.188,-6.42,18.137),hp(s*1.54,-7.01,17.28)]
        rope(through(bezier),.164,tone('4d2835'),HED,5)
    disk(hp(0,9.014,12.917),radial(0,.33),2.217,steel,2.21,4,aspect=1.54,angle=pi/2)
    gemcut(hp(0,9.131,13.991),radial(0,.33),2.133,blue,1.43,4,seat=sil)
def windrider():
    c=tone('74367d');trim=tone('d5bfeb');indigo=tone('412064')
    darkInner()
    carapace(c,0)
    aventail(c,trim,2,True)
    # Moving leather jaw piece and quilted gusset.
    def jaw(a,t,d=0):
        return ringp(a,lerp(-12.69+4.08*abs(sin(a)),-.43+2.16*abs(sin(a)),t),
                     9.77+.99*t+d,13.49+1.07*t+d,-1.33)
    grating(span(30,-1.47,1.47),span(10),lambda a,t:jaw(a,t),lambda a,t:enamel(tone('301841'),t,a,.125*cos(13*a)*cos(t*12.56)),finish='quilt')
    def returnLip(a,t):
        return jaw(a,.019,.07).lerp(ringp(a,-11.914+4.36*abs(sin(a)),7.01,8.41,-1.71),t)
    grating(span(30,-1.47,1.47),[0,.31,.78,1],returnLip,lambda a,t:patina(indigo,.79-.53*t),rev=True)
    for direct in [-1,1]:
        for i in range(-4,5):
            a=.301*i
            path=[jaw(a+direct*(t-.5)*.811,t,.11) for t in span(8,.04,.94)]
            rope(path,.119,patina(c,.47),HED,4)
    for s in [-1,1]:
        path=[jaw(1.67*s*t,.016+t**5*.721,.59) for t in span(17)]
        ribbon(path,1.183,c,HED,lambda t:radial(s*1.66*t),.81,trim)
        n=radial(s*.806)
        e,f,g=frame(n)
        p=jaw(s*.724,.116,1.46)
        path=[p+e*(1.49*x)+f*y for x,y in [(-1,1),(1,1),(1,-1),(-1,-1),(-1,1)]]
        rope(path,.271,trim,HED,5,closed=True)
        pin(p+n*.13,n,.48,trim)
    def glass(a,t,d=0):
        u=abs(sin(a))
        y=-6.51+6.39*u**.82+.57*abs(sin(3*a))
        h=lerp(y,2.39+3.66*u-.46*u**4,t)
        r=12.21+.491*sin(pi*t)+d
        return ringp(a,h,r,r+2.43+3.01*max(0,cos(a))**12,-1.41)
    def shade(a,t):
        v=sin(a)-.359*t
        k=.561+.045*sin(9*a)+.084*t+.37*bell(v+.46,.192)+.82*bell(v-.16,.084)+.75*bell(v-.39,.046)+.11*cos(v*32.71)
        return patina(indigo,k)
    start=len(B.pts)
    grating(span(62,-1.43,1.43),[0,.081,.27,.68,.89,.98,1],lambda a,t:glass(a,t),shade)
    B.glass.append((start,len(B.pts)))
    def joiner(a,t):
        return glass(a,1,.04).lerp(capSurf(a,.43,-.29),t)+Y*.33*sin(pi*t)
    grating(span(32,-1.53,1.53),[0,.13,.36,.67,.94,1],joiner,lambda a,t:enamel(c,t,a),finish='lacquer')
    for t in [0,1]:
        path=[glass(a,t,.31) for a in span(36,-1.38,1.38)]
        ribbon(path,.549 if not t else .963,trim,HED,lambda v:radial(lerp(-1.38,1.38,v)),.567,steel)
    path=[capSurf(a,.406+.103*sin(a)**2,.153) for a in span(38,1.26,TAU-1.26)]
    rope(path,.236,trim,HED,5)
    for s in [-1,1]:
        # A pair of lightning ornaments, flush with the curve of the helmet.
        def flash(a,t,m):return capSurf(s*a,t,m)
        path=[flash(.226+1.273*t,.44+.18*t+.122*sin(t*pi),.282) for t in span(15)]
        ribbon(path,lambda t:.163+.531*sin(pi*t),tone('633169'),HED,radial(s*.814,.816),.353,trim)
        for i in range(10):
            t=i*.091+.037
            a=.249+1.27*t
            def stitch(j):return flash(a+j*.037,.447+.183*t+.123*sin(t*pi)+.011*j,.738)
            rope([stitch(-1),stitch(1)],.121,tone("f5cdef"),HED,4)
        path=through([flash(.193,.456,.681),flash(.419,.581,.691),flash(.413,.563,.703),flash(.631,.703,.412)],4)
        ribbon(path,lambda t:.091+.472*sin(pi*t),sil,HED,radial(.471*s,1.017),.426)
        for i in range(6):
            t=.091+i*.127
            center=jaw(s*1.67*t,.021+t**5*.722,1.38)
            rope([center-Y*.406,center+Y*.509],.087,trim,HED,4)
        p=hp(s*11.92,-.84,.591)
        n=radial(1.357*s)
        disk(p,n,5.673,c,1.86,18,aspect=1.11)
        disk(p+n*1.41,n,4.62,steel,1.03,17)
        disk(p+n*2.21,n,3.81,indigo,.57,17)
        hoop(p+n*2.79,n,3.57,trim,.364)
        for j in range(4):
            root=p+n*(1.3-j*.38)+Y*1.57-Z*.31
            tip=root+V((s*(10.281-j*2.317),14.17-j*3.33,-10.43-1.11*j))
            mid=root+V((s*(5.91-j*.912),3.84-j*1.17,-9.17))
            quill([root,mid,tip],1.811 if j<3 else 1.53,trim,steel,HED,radial(s*1.14),11,False,pearl)
        e,f,g=frame(n)
        anchor=p+g*2.991
        for j in range(12):
            theta=TAU*j/12
            v=e*cos(theta)+f*sin(theta)
            pin(p+g*1.169+v*4.93,g,.227,trim,n=5)
        for d in [-1,1]:
            for j in range(3):
                path=[anchor-f*(.371+j*.433),anchor+e*d*1.413+f*(1.973-.736*j),
                      anchor+e*d*(3.107-.573*j)+f*(1.961-.971*j)]
                leaf(*path,.529,sil,HED,n,trim,.49,7)
        path=[anchor-f*2.12,anchor-e*.193+f*.231,anchor+f*1.411,anchor+f*1.19+e*.85]
        ribbon(through(path),lambda t:.097+.491*sin(t*pi),trim,HED,n,.463,pearl)
        pin(anchor+f*1.037+n*.469,n,.144,indigo,n=5)
    # Ridged silver lightning-shaped nose and flying brow.
    pts=[(0.,-.39),(-2.673,3.24),(-.842,2.991),(-1.437,4.34),(.971,4.194),(.43,3.18),(2.704,3.249)]
    q=glass(0,.656,1.676)
    bevelPoly([q+V((x,y,-.596*y-.241*abs(x))) for x,y in pts],radial(0,.53),trim,.913,edge=sil,bevel=.136,peak=.781)
    for s in [-1,1]:
        p=capSurf(0,.497,.531)
        path=[p,p+V((s*1.17,1.57,.493)),capSurf(s*.574,.625,.36)]
        leaf(*path,.641,trim,HED,radial(s*.256,.57),steel,.416,7)
    path=[capSurf(0,t,.146) for t in span(16,.412,.996)]+[capSurf(pi,t,.219) for t in span(15,.987,.199)]
    rope(path,.414,trim,HED,7)
    for j in range(9):
        p=path[-2-2*j]
        for s in (-1,1):pin(p+X*s*.74,radial(pi,.22+j*.173),.26,metal,n=6)
def archerRed():
    scarlet=tone('be200e');gild=tone('ecaa39');char=tone('27182c')
    hatLining(char)
    carapace(scarlet,7,gild,True)
    regaliaVeil(scarlet,metal,-14.2,.956,7,True)
    def plate(a,t,d=0):
        r=lerp(21.34,5.22,t)
        return ringp(a,3.68+11.29*t**1.053+.56*cos(2*a)*.87+.54*sin(t*11.29)*t+d,r,r+1.51)
    for i in [-1,1]:
        grating(span(48,0,TAU),[0,.08,.21,.39,.61,.74,.83,1],lambda a,t:plate(a,t,i*.31),
            lambda a,t:enamel(scarlet if i>0 else char,t,a,.074*cos(16*a)),loop=True,rev=i<0,finish='hide')
    for t in [0,.046,.34,.819,1]:
        arcLine(lambda a:plate(a,t,.249),0,TAU,.429 if t in (0,1) else .17,gild,48,closed=True)
    for j in range(12):
        a=j*TAU/12
        n=radial(a,.98)
        p=plate(a,.188,.394)
        disk(p,n,2.67,patina(scarlet,.91),.72,12)
        hoop(p+n*.49,n,2.49,gild,.252,n=14)
        pin(p+n*.69,n,1.32,gold)
        pin(p+n*1.58,n,.57,rubine,n=6)
        b=arc([plate(a,.34,.36),plate(a+.128,.667,.45),plate(a+.11,.866,.31)],9)
        ribbon(b,lambda t:.11+.55*sin(t*pi),gild,HED,n,.37)
        path=[plate(a,t,-.34) for t in span(8,0,.816)]
        rope(path,.144,bronze,HED,4,look=Y)
    p=hp(0,16.84,-1.59)
    for j in range(4):
        disk(p+(j-1)*Y*1.03,Y,5.32-.78*j,gild,1.21,15)
    for s in [-1,1]:
        # Paired combs swept outwards from a single gilded ferrule.
        for j in range(10):
            u=j/9.
            a=p+V((s*.61,2.96,u*1.98))
            b=p+V((s*(3.76+5.29*u),11.61-4.83*u,u*2.36))
            c=p+V((s*(16.38+4.71*u),9.19-6.17*u,-6.91+1.41*u))
            d=p+V((s*(17.86-3.73*u),1.18-8.66*u,-10.93))
            tip=p+V((s*(22.97-2.34*u),6.71-11.77*u+1.09*sin(3.47*j),-15.21-u*2.63))
            colour=patina(scarlet,1.087-.291*u+.074*cos(3.16*j))
            rope(arc([a,b,c,d,tip],14),lambda t:(.097+1.14*sin(pi*t)**.719,.1+1.57*sin(pi*t)**.73),colour,HED,6,look=Z,glint=.093,metallic=False)
    p+=Y*3.88
    iceSpike(p-Y*2.06,Y*7.81,Z,1.82,gild,n=5)
    for s in [-1,1]:
        p=ringp(s*1.04,3.73,12.52,14.32)
        fabricTail([p,p+V((s*.31,-6.11,1.31)),p+V((s*2.08,-11.26,.31)),p+V((s*1.66,-15.61,-1.76))],1.627,scarlet,gild,radial(s*.889))
        disk(p,radial(s),1.81,gold,.711,10)
        pin(p+radial(s),radial(s),.86,scarlet)
        path=arc([p,p+V((-s*3.66,-13.41,3.68)),hp(0,-10.83,8.96)],18)
        rope(path,.596,gold,HED,7)
    p=hp(0,-10.83,8.96)
    wrappedKnot(p,Z,gild,2.17,center=rubine)
    for s in (-1,1):
        fringe(p+X*s*.899,Z,6.11,scarlet,gild,.867,strands=5)
    # Articulated monocular target ring placed in front of the wearer's right eye.
    p=hp(-3.61,.38,14.16)
    hoop(p,Z,3.47,gild,.431,n=21)
    hoop(p+Z*.074,Z,2.91,bronze,.141,n=19)
    for a in [0,pi/2,pi,pi*1.5]:
        b=X*cos(a)+Y*sin(a)
        rope([p+b*3.02,p+b*1.71],.126,gold,HED,5)
    pin(p+Y*3.49,Z,.593,gold)
    rope([p+Y*3.54,plate(-.201,.24,-.56)],.49,gild,HED,7)
def highFur():
    white=tone('ecd9be');tusk=tone('ffe2ad');teal=tone('0f727f')
    hatLining(white,-6.46)
    fn=hatCore(white,gold,[(0,1.97,11.12,13.71,0,0),(.064,3.97,11.78,13.76,0,0),(.24,7.23,11.93,14.05,.31,-.37),
          (.68,16.63,13.17,14.59,.24,-1.33),(.89,21.81,13.36,14.96,0,-1.67),(.974,22.93,12.43,14.07,0,-1.97),
          (1,24.06,1.11,1.41,0,-2.03)],.39,.13,.961,.491)
    for j in range(7):
        def at(a,t):
            q=(j+.932+t*1.47)/8.7
            r=1.43+.72*sin(pi*t)+(.37*cos(33*a+3.91*t+j)+.26*sin(21*a-2.11*t-j))*((1-t)**.51+.19)
            return fn(a+.061*t,sat(q),r)+Y*(.72*cos(33*a+2.96*t+j)-1.13)*(1-t)**2
        grating(span(99,0,TAU),[0,.15,.39,.78,1],at,
            lambda a,t:patina(white,.79+.23*sin(pi*t)+.083*sin(33*a+4.41*t+j)+.051*cos(18*a+1.41*t)),loop=True,finish='weave')
    # Broken tufts on the crown silhouette also catch light edge-on.
    for i in range(37):
        a=i*TAU/37
        p=fn(a,.91,.94)
        tip=fn(a+.081,.882-.127*(.5+.5*sin(i*12.38)),2.56)
        leaf(p+Y*.79,p+radial(a)*1.93,tip,1.389,patina(white,1.013+.09*cos(i*2.43)),HED,radial(a),n=3)
    def strap(a,t,d=0):
        return fn(a,.026+.221*t+.041*sin(a*2.),2.31+d+.48*sin(t*pi))
    grating(span(48,0,TAU),[0,.073,.18,.41,.61,.86,.94,1],lambda a,t:strap(a,t),lambda a,t:enamel(metal,t,a),loop=True,finish='hide')
    for t in [0,1]:
        rope([strap(a,t,.19) for a in span(48,0,TAU)],.31,bronze,HED,6,closed=True)
    for j in range(26):
        a=TAU*j/26
        rope([strap(a-.096,t,.14) if t==0 else strap(a,t,.27) if t==.5 else strap(a+.096,t,.14) for t in [0,.5,1]],.172,bronze,HED,5)
    for j in range(2):
        def twist(a):
            return fn(a,.387+.132*sin(a+.46)+j*.123,2.514)
        braid([twist(a) for a in span(80,0,TAU)],.972,teal,tone('319496'),turns=13)
    for s in [-1,1]:
        p=strap(s*1.242,.46,.64)
        n=radial(s*1.242)
        for i in range(2):
            q=p+V((s*(.06+1.81*i),-14.92-1.68*i,1.31-3.71*i))
            path=arc([p,p+V((s*(2.11+i*1.31),-7.33,1.32-3.62*i)),q],40)
            braid(path,1.09,teal,tone('2b95a3'),turns=7)
            disk(q,Y,1.61,gold,1.84,9)
            sweepHorn([q,q+V((s*.62,-3.07,.31)),q+V((-1.47*s,-5.73,.83))],1.211,tusk,n=9,sides=7)
        disk(p+n,n,2.87,teal,.84,12)
        hoop(p+n*1.69,n,2.51,gold,.29)
        rosette(p+n*2,n,1.97,gold,points=4)
        p=strap(s*.568,.84,1.23)
        d=radial(s*.57)
        axis=(Y+d*.371).normalized()
        disk(p+axis*.71,axis,2.87,bronze,2.51,12)
        hoop(p+axis*2.16,axis,2.73,gold,.39,n=12)
        sweepHorn([p+axis*1.43,p+d*3.13+Y*6.14,p+Y*8.74+d*2.71,p+Y*13.42-d*1.39],2.69,tusk,trim=gold,n=16,sides=10)
    p=strap(0,.38,1.13)
    pts=[p+V((x,y,-.139*abs(x))) for x,y in [(0,4.23),(5.33,1.48),(4.17,-1.05),(0,-4.27),(-4.17,-1.05),(-5.33,1.48)]]
    bevelPoly(pts,Z,teal,1.16,edge=gold)
    for s in [-1,1]:
        leaf(p+Z,p+X*1.89*s+Y*2.13+Z,p+X*3.13*s+Y*.57+Z,.66,metal,HED,Z)
    gemcut(p+Z-Y*.181,Z,1.29,gold,1.569,4,seat=metal)

def solarJackal():
    pitch=tone('262039');umber=tone('413456');turquoise=tone('167e8d');gild=tone('e49f20')
    darkInner()
    carapace(pitch,5,gild)
    # Gold and blue faience falls, one at each ear and one covering the nape.
    def nemes(u,t,d=0):
        a=lerp(.842+.021*t,TAU-.842-.021*t,u)
        bend=cos(a*4.17+.26*t)
        spread=5.41*(1-t)**1.51
        h=lerp(-17.54+3.9*abs(sin(3*pi*u))-.76*bend,5.27,t)
        return ringp(a,h,11.67+spread+d+.48*bend,14.31+spread+d+.48*bend,-1.73)
    grating(48,13,lambda a,t:nemes(a,t),lambda a,t:enamel(pitch,t,TAU*a,.06*sin(19*TAU*a)),finish='weave')
    for i in range(17):
        u=i/16
        path=[nemes(u,t,.195) for t in span(11)]
        n=radial(lerp(.83,TAU-.83,u))
        ribbon(path,lambda t:1.03-.44*t,turquoise if i%2 else pitch,HED,n,.316,gild)
    for t in [0,.089,.81,1]:
        rope([nemes(u,t,.42) for u in span(48)],.31 if t!=.089 else .151,gild,HED,6)
    # Continuous taper from heavy cheeks to the narrow muzzle. Cross-sections
    # perpendicular to the line of sight describe the underside of the jaw as well.
    snout=[(0,-4.26,10.11,7.83,-1.29),(.13,2.69,11.08,9.26,-1.39),(.29,8.37,9.92,8.61,-1.46),
      (.42,11.61,7.04,6.78,-2.78),(.55,14.21,4.96,4.83,-4.19),(.72,18.48,3.94,3.81,-5.81),
      (.906,22.67,3.26,3.08,-7.07),(.962,23.56,3.11,2.97,-7.31),(1,24.36,2.41,2.32,-7.23)]
    def muzzle(a,t,d=0):
        z,r,ry,h=curve(snout,t);u=abs(cos(a))
        bump=.54*bell(t-.33,.164)*sin(3*a)-.381*bell(t-.721,.216)*u
        return hp(powc(cos(a),.824)*(r+d+bump),h+powc(sin(a),.864)*(ry+d)+.38*bump,z)
    levels=sorted(set([r[0] for r in snout]+span(24)))
    grating(span(36,0,TAU),levels,lambda a,t:muzzle(a,t),lambda a,t:enamel(pitch,.37+.51*sin(a),a,.17*bell(t-.67,.29)),loop=True,cap=ink,finish='steel')
    p=hp(0,-6.68,24.76)
    bevelPoly([p+V((x,y,z)) for x,y,z in [(-3.07,1.26,-1.14),(0,2.14,-.22),(3.07,1.26,-1.14),(2.66,-.616,-.63),(0,-2.01,0),(-2.66,-.616,-.63)]],
               Z,graphite,.831,edge=bronze,peak=.74)
    for s in [-1,1]:
        n=radial(s*.461,-.16)
        disk(p+X*1.62*s+n*.57,n,.816,pit,.31,9,aspect=.53,angle=s*.36)
        def edge(a,t,d=0):
            return muzzle(a if s==1 else pi-a,t,d)
        jaws=[edge(-.34-.219*t+.091*sin(t*pi),t,.14) for t in span(24,.081,1)]
        ribbon(jaws,lambda t:.173+.31*sin(pi*t),gild,HED,lambda t:radial(s*1.29,-.441),.35)
        lock=[edge(-.91+.19*t,t,.124) for t in span(21,.14,.98)]
        rope(lock,.129,turquoise,HED,5)
        # Rolled brows surround an almond-shaped, inset enamel eye.
        def eye(u,v,d=0):
            a=.13+.261*u+v*.163*sin(pi*u)**.79
            return edge(a,.533-.287*u,.492+d)
        grating(span(14,.011,.989),span(5,-1,1),lambda u,v:eye(u,v),lambda u,v:patina(pit,.68+.14*u),rev=s<0)
        for h in [-1,1]:
            path=[eye(u,h,.127) for u in span(14)]
            ribbon(path,lambda t:.17+(.43 if h>0 else .183)*sin(pi*t)**.62,gild,HED,lambda t:radial(s*(.57+t*.661)),.529)
        path=[eye(u,.01,.164) for u in span(8,.26,.79)]
        ribbon(path,lambda t:.061+.331*sin(pi*t),jewel,HED,radial(s*.93),.21)
        line=[edge(.812+.489*t+.083*sin(5*t),t,.18) for t in span(17,.28,.953)]
        ribbon(line,lambda t:.26+.381*(1-t)**1.68,gild,HED,lambda t:radial(s*(1.1-t*.66),1.),.214)
        crestEar(s,hp(s*7.79,5.71,-1.79),radial(s*.37),4.63,4.21,21.07,pitch,gild,turquoise,False,True)
        n=radial(s*1.467)
        p0=hp(s*12.1,1.56,-.47)
        disk(p0,n,4.67,bronze,1.67,18)
        disk(p0+n*1.22,n,3.73,gild,.89,18)
        hoop(p0+n*1.87,n,3.27,bronze,.288)
        rosette(p0+n*2.1,n,3.21,gold,points=12,shape=.76,jewelColor=jewel)
        for j in (0,1):
            start=p0+n*2.14-Y*3.15+Z*(2.51-j*2.19)
            end=start-Y*(6.87+2.41*j)+X*s*(3.36+j*.41)
            path=arc([start,start+V((s*1.52,-3.17,.17)),end],7)
            rope(path,.256,gold,HED,6)
            pin(end,n,.644,gold)
            gemcut(end-Y*2.396,n,1.241,turquoise,2.09,4,seat=gild)
        path=[capSurf(s*.44*(1-t),.49+.44*t,.36) for t in span(9)]
        ribbon(path,.61,gild,HED,lambda t:radial(s*.21,.481+2.53*t),.41)
    p=hp(0,16.087,3.81)
    disk(p,Z,6.37,bronze,1.24,22)
    hoop(p+Z*.611,Z,6.09,gold,.434,n=24)
    pin(p+Z*.81,Z,5.51,tone('fba116'),n=21,depth=.682)
    for i in range(16):
        a=i*pi/8
        q=p+V((cos(a)*5.49,sin(a)*5.49,1.47))
        pin(q,Z,.21,ivory,n=5)
    rosette(p-Z*.81,-Z,5.91,gold,points=12,shape=.691,jewelColor=turquoise)
    hoop(p-Z*.796,-Z,5.861,gold,.38,n=21)
    path=arc([hp(0,12.71,7.68),hp(0,11.21,11.91),hp(0,5.37,13.968),hp(0,.07,14.35)],12)
    pts=[hp(0,11.43,4.12),hp(0,13.11,6.74),hp(0,9.98,9.14),hp(0,5.29,12.28),hp(0,1.18,13.53)]
    rope(pts,[(1.54,.92),(1.49,.75),(3.17,2.16),(2.63,1.47),(.62,.79)],pitch,HED,12,look=Z,metallic=False)
    for s in (-1,1):
        path2=arc([hp(0,9.16,9.69),hp(2.73*s,8.16,10.68),hp(5.69*s,4.78,11.89),hp(7.38*s,2.67,10.01)],11)
        ribbon(path2,lambda t:.17+.477*sin(t*pi),gild,HED,radial(s*.522),.474)
        path3=arc([hp(9.41*s,3.47,7.07),hp(11.61*s,5.17,4.16),hp(12.291*s,3.21,1.63)],8)
        rope(path3,.291,gold,HED,5)
    ribbon(path,lambda t:.18+2.019*sin(pi*t)**.83,turquoise,HED,lambda t:V((0,.717-.44*t,1)),.77,gild)
    gemcut(path[7]+Z*.973,radial(0,.47),1.528,gold,1.59,4,seat=metal)

def rangerHat(i):[patrol,caravan,lynx,windrider,archerRed,highFur,solarJackal][i-1]()
