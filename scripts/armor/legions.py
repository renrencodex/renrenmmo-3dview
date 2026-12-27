"""军团兽徽与军盔，徽章高处保留斜削的金边。"""
def hogRing(c,trim,pine):
    # Creased lip. The grill takes the shape of a truncated snout.
    p=hp(0,-5.04,17.73)
    shape=[(0,4.774),(1.173,4.256),(4.714,2.121),(5.86,1.231),(5.983,-1.79),(5.25,-3.26),
          (4.371,-3.91),(1.21,-3.303),(0,-3.249),(-1.21,-3.303),(-4.371,-3.91),(-5.25,-3.26),
          (-5.983,-1.79),(-5.86,1.231),(-4.714,2.121),(-1.173,4.256)]
    radii=[(-4.213,1.17,.42),(-3.463,1.29,.873),(-2.061,1.106,1.02),(-1.29,1.069,.79),
        (-1.09,1.122,1.216),(-.81,1.141,1.13),(.42,1.093,.896),(.94,1.056,1.583),
        (1.077,1.004,1.034),(.957,.834,.727),(.751,.813,.87),(.526,.83,.517)]
    def tip(i,v):
        x,h=shape[-i];b,r,_=radii[v];return p+V((x*r,h*r,b-.042*x*x))
    def color(i,v):return patina(trim if v>=4 or v==1 else c,radii[v][2]+.161*sin(i*3.76+.021*v))
    grating(list(range(len(shape)+1)),list(range(len(radii))),tip,color,loop=True,cap=patina(c,.811),finish='hammer')
    for j in range(-1,2):
        def pos(u,v,z):
            r=.749 if j else 1.03
            h=2.79 if not j else 1.881
            x=j*3.064+u*r
            return p+V((x,v*h+.137-.674*abs(j),1.038+z-.042*x*x))
        poly=[(-1,.681),(0,1),(1,.681),(1,-.736),(.771,-1),(-.767,-1),(-1,-.738)]
        pts=[pos(u,v,.198) for u,v in poly]
        n=radial(j*.219)
        bevelPoly(pts,n,tone('1d0c18'),1.28,HED,tone('69341a'),.143,.033,True)
        rope([pos(u*1.176,v*1.071,.741) for u,v in poly],.209,trim,HED,5,closed=True)
    # Heraldic panel; eyes run up under the bevel at the tips.
    q=hp(0,4.861,12.226)
    # Wedge the mount back all the way to the round crown.
    disk(q-Z*2.674,radial(0,.247),4.3,pine,3.103,8,aspect=1.079)
    disk(q-Z*1.295,radial(0,.247),3.89,pine,1.15,8,aspect=1.03)
    def local(x,y,b=0):return q+V((x,y,b-.049*x*x-y*.207))
    pts=[local(x,y) for x,y in [(0,-4.93),(6.716,-2.091),(7.14,.531),(5.43,.864),
         (2.34,4.473),(0,5.729),(-2.34,4.473),(-5.43,.864),(-7.14,.531),(-6.716,-2.091)]]
    bevelPoly(pts,radial(0,.221),pine,2.364,HED,trim,.109,.271,True)
    for s in [-1,1]:
        def brim(a,d=0):
            r=1.148*a
            return browPoint(s*r,.014+.139*a,1.511+d,3.66)+Y*(-.42+.437*a)
        path=[brim(t) for t in span(18)]
        ribbon(path,lambda t:.269+.716*sin(t*pi)**.417,trim,HED,lambda t:radial(s*1.171*t),.746,bronze)
        path=[brim(t,-.271)-Y*(1.331-.86*t) for t in span(12)]
        ribbon(path,lambda t:.049+.891*sin(t*pi)**.711,ink,HED,lambda t:radial(s*1.16*t),.531)
        path=through([brim(.21,-.41)-Y*1.593,hp(s*6.027,-1.169,11.61),brim(.973,0)-Y*.566])
        rope(path,.279,trim,HED,5)
    def relief(x,y,b=0):return local(x,y,1.841+b)
    outline=[(-4.049,-.041),(-2.817,.283),(-1.747,1.269),(.722,2.43),(.213,1.633),
             (1.53,1.81),(2.273,2.333),(2.133,1.513),(3.87,.983),(2.411,.584),
             (3.78,-.443),(2.11,-.17),(2.891,-1.211),(.936,-.73),(1.291,-1.72),
             (-.07,-1.043),(-1.72,-1.721),(-1.951,-1.317),(-3.983,-1.082)]
    bevelPoly([relief(*b) for b in outline],radial(0,.29),trim,1.013,HED,bronze,.106,.847,True)
    for i in range(3):
        leaf(relief(-1.399+i*.34,.913-.811*i,1.23),
            relief(.371,1.343-.87*i,1.791),relief(2.637+i*.18,1.94-1.23*i,.67),
            .481,trim,HED,Z,bronze,.662,6)
    p=relief(-3.559,-.54,.978)
    disk(p,radial(-.774,.21),.567,bronze,.638,8,aspect=1.47)
    pin(p+Z*.491-X*.129,Z,.278,ink,n=5)
    p=relief(-1.561,.417,1.307)
    disk(p,Z,.53,bronze,.74,8,aspect=.887)
    pin(p+Z*.333,Z,.291,tone('ffe792'),n=6)
    p=relief(-2.159,-1.451,.773)
    sweepHorn([p,p-X*1.16+Z*1.29,p-X*1.22+Y*1.413+Z*1.319],.564,bone,n=7,sides=6,tip=ivory)
def sharkBlades(c,steel):
    carapace(c,0)
    brigand(tone('d7c6a4'),steel,3,start=1.36,end=-14.716)
    # Dark return under the brigandine. Links are confined to the exposed opening.
    def mail(a,t):
        return ringp(a,lerp(-13.69,2.97,t),10.13,11.637,-2.01)
    grating(span(27,.755,TAU-.755),span(5),mail,lambda a,t:patina(ink,.643+.221*sin(a*14)))
    for s in [-1,1]:
        for i in range(3):
            for j in range(6):
                a=s*(.746+.124*i+.051*(j%2))
                p=mail(a,j*.141+.076)+radial(a,.11)*.326
                n=radial(a+(.42 if j%2 else -.41))
                e,f,_=frame(n)
                rope(farc(p,e,f,1.029,1.53,0,TAU,8),.249,steel,HED,5,closed=True)
    shadow=tone('121b36');blue=tone('284c9f')
    # Bottom edge climbs over the eyes. Three arcing cuts expose the blue shadow layer.
    def snout(a,t,h=0):
        u=abs(sin(a));w=abs(a);k=max(0,cos(a))
        jaw=-3.741+7.451*bell(w,.797)+7.42*ease(1.126,1.832,w)
        brow=8.886+1.737*u-2.88*ease(1.127,1.787,w)
        y=lerp(jaw,brow,t)+.667*sin(t*pi)
        r=11.91+.871*sin(pi*t)-1.451*t**2+h
        return ringp(a,y,r,15.851+1.148*sin(t*pi)+h-2.51*t+k**6*(6.32-5.02*t))
    def hole(q,i):
        t=sat((q-.427)/1.143)
        v=.096+.263*i+.181*t+.017*sin(pi*t)
        z=.062*sin(pi*t)**.821+.00071
        return v-z,v+z
    coordsq=[.0,.083,.161,.267]+span(16,.427,1.57)+[1.624,1.691,1.789]
    for s in [-1,1]:
        for j in range(4):
            def at(u,t):
                low=0 if j==0 else hole(u,j-1)[1]
                high=1. if j==3 else hole(u,j)[0]
                v=lerp(low,high,t)
                return snout(s*u,v,.131*sin(t*pi)*bell(u-.821,.617))
            grating(coordsq,[0,.137,.369,.721,.91,1],at,
                lambda u,t:enamel(steel,t,u,.064*j-.153*bell(t-.217,.27)),rev=s<0,finish='steel')
        for i in range(3):
            def slot(u,t):
                w=lerp(.427,1.57,u);v=lerp(*hole(w,i),t)
                return snout(w*s,v,-.383-.254*sin(pi*t))
            grating(18,[-.128,.218,.571,.828,1.117],slot,lambda u,t:patina(shadow,.327+.181*t),rev=s<0)
            for j in (0,1):
                def wall(u,t):
                    w=lerp(.427,1.57,u)
                    return snout(s*w,hole(w,i)[j],-.723*t)
                grating(16,[0,.33,1],wall,lambda u,t:patina(sil if t<.14 else shadow,.712-.443*t),rev=(j==0)==(s<0))
                rope([wall(u,-.084) for u in span(16)],.126 if not j else .157,sil,HED,5)
        # The crown lip and the nose flow into a single reinforced rail.
        for j in (0,1):
            path=[snout(a*s,j,.131) for a in coordsq]
            rope(path,.348 if j else .283,sil,HED,6)
            grating(coordsq,[0,.23,.79,1],lambda a,t:snout(a*s,j,-t*1.349),lambda a,t:patina(blue,.761-.434*t),
                rev=(j==0)==(s<0))
        path=[snout(s*1.789,t,.121) for t in span(10)]
        rope(path,.451,sil,HED,7)
        path=[snout(s*a,.037,-.391) for a in coordsq]
        ribbon(path,lambda t:.116+.822*sin(pi*t)**.784,shadow,HED,lambda t:radial(s*1.84*t),.311)
        def crown(a,t):
            v=snout(s*a,1,-.134)
            return v.lerp(capSurf(a*s,.864,.17),t)+radial(a*s,.896)*1.23*sin(t*pi)
        grating(coordsq,span(8),crown,lambda a,t:enamel(c,t,a,-.394*bell(t,.16)),rev=s<0,finish='lacquer')
        # Cheek plates sweep upward on a curve like the gills. A short articulated
        # shield at the base overlaps the top course of the collar.
        q=hp(s*10.67,1.93,3.66);n=radial(s*1.053,.113)
        disk(q,n,2.091,steel,1.83,13)
        pin(q+n*1.01,n,1.031,c)
        for j in range(2):
            def scallop(t,u,d=0):
                a=s*(.817+.447*u-.044*t)
                r=11.678+4.16*t+.166*(1.-t)**2+.349*sin(pi*u)+d
                h=.07-6.653*j-(11.81-1.01*j)*t+2.793*u
                return ringp(a,h,r,r+2.583,-1.184)
            grating(11,span(7),scallop,lambda t,u:enamel(blue,u,3.*t,-.111*bell(t-.246,.16)),rev=s<0,finish='lacquer')
            for v in [0,1]:
                rope([scallop(t,v,.147) for t in span(12)],.279,sil,HED,6)
            rope([scallop(1,u,.147) for u in span(7)],.298,steel,HED,6)
            p=scallop(.862,.441,.354)
            pin(p,n,.602,metal,n=7)
    # A deep keel under the swept fin closes the gap between the brim and the crest.
    def ridge(u,t,s):
        front=hp(0,4.173+22.813*t,20.74-15.866*t-24.637*t**3.584)
        aft=hp(0,5.071+21.914*t,-11.39-8.423*t**2.67+2.457*sin(pi*t))
        p=front.lerp(aft,u)+Y*((9.533-3.57*t)*sin(pi*u)*(1-t)**1.531)
        w=(.079+(1.-t)*(2.467+.882*sin(pi*u)))*(1.-.524*(1.-u)**4)
        return p+X*w*s
    for s in [-1,1]:
        grating(16,span(18),lambda u,t:ridge(u,t,s),lambda u,t:enamel(blue,t,u*3.611,-.27*bell(t,.218)),rev=s>0)
        for u in [0,1]:
            rope([ridge(u,t,s) for t in span(21)],.367,sil,HED,6)
        for j in [0,1,2]:
            path=[ridge(.034+.881*t,.24+.181*j+.16*sin(t*pi),s)+X*s*.082 for t in span(12)]
            ribbon(path,lambda t:.071+.43*sin(pi*t),patina(steel,.74) if not j else patina(blue,1.23),HED,s*X,.28)
    for u in [0,1]:
        grating(span(4,-1,1),span(18),lambda a,t:ridge(u,t,a),lambda a,t:enamel(sil,t,a),rev=not u)
    rope([snout(0,t,.044) for t in span(11)],lambda t:.211+.264*t,sil,HED,7)
def lionCast():
    dark=tone('692815');warm=tone('df781f');bright=tone('ffb23f');rim=tone('fee996')
    # All four layers of the mane follow the arc of the helmet. Uppermost locks form
    # two arched eyebrows, with the sockets and the bridge of the nose beneath.
    n=radial(0,.191)
    q=hp(0,7.634,11.732)
    def local(x,y,z):return q+V((x,y,z-.221*y-.0513*x*x))
    cabochon(q,n,5.171,4.93,3.264,warm,n=16,rows=7)
    for s in [-1,1]:
        def pt(x,y,z):return local(s*x,y,z)
        for i in range(4):
            path=through([pt(x,y+(.917 if i==0 else 0),z) for x,y,z in [
               (2.201+.641*i,3.331-1.571*i,1.846),(4.114+i*.161,4.077-i*2.113,2.271),
               (5.787+i*.263,4.449-i*2.413,2.731),(8.291,3.07-i*2.323,1.98),(9.422-i*.211,1.231-i*1.73,.273)]])
            ribbon(path,lambda t:.113+1.293*sin(pi*t)**.613*(1.39-.641*t),bright if i%2 else gold,HED,
                lambda t:radial(s*(.371+.629*t),.182),1.026,warm)
            if not i:
                path=[p+Y*.369+radial(s*(.371+.629*t))*.983 for p,t in zip(path,span(len(path)-1))]
                rope(path,lambda t:.067+.173*sin(t*pi),rim,HED,5)
        eye=pt(2.278,.149,4.329)
        d=radial(.429*s,.179)
        cabochon(eye,d,1.631,1.031,.943,tone("4e200f"),.381*s,n=13,rows=5)
        cabochon(eye+d*.789,d,.916,.663,.671,rim,.19*s,n=12,rows=5)
        pin(eye+d*1.38+Y*.051,d,.443,dark,n=6)
        pin(eye+d*1.621+Y*.236,d,.137,rim,n=5)
        brow=through([pt(.338,.591,4.751),pt(1.198,.698,5.31),pt(2.111,1.36,5.201),
                      pt(3.821,2.112,3.476),pt(5.791,2.312,3.124),pt(7.326,1.561,1.783)])
        ribbon(brow,lambda t:.119+1.138*sin(pi*t)**.716,bright,HED,d,.782,warm)
        line=through([pt(.464,.617,4.24),pt(1.65,1.48,4.564),pt(3.061,2.27,3.933),pt(4.431,2.942,3.08)])
        rope(line,lambda t:.044+.242*sin(t*pi),rim,HED,5)
        path=through([pt(1.019,-.581,3.791),pt(2.678,-.763,3.872),pt(3.468,-.387,3.141),pt(4.326,.196,3.114)])
        ribbon(path,lambda t:.181+.51*sin(t*pi),gold,HED,d,.476,warm)
        nose=pt(1.439,-2.441,3.736)
        cabochon(nose,d,2.086,1.417,1.456,bright,.266*s,n=15,rows=6)
        for j in range(4):
            pin(nose+V((s*(.41+.432*(j%2)),.448*(j//2)-.44,1.373-.127*(j%2))),d,.12,bronze,n=5)
        for j in range(2):
            path=[pt(1.67,-1.373-.811*j,4.217),pt(3.662,-1.116-j*1.083,4.392),pt(5.69-j*.331,-2.617-j*.864,3.016)]
            leaf(*path,.56,bright,HED,d,warm,.421,7)
        q1=pt(1.363,-3.517,4.236)
        sweepHorn([q1,q1-X*.116*s-Y*1.56+Z*.437,q1+X*.59*s-Y*2.133+Z*.69],.691,bright,tip=rim,n=8,sides=7)
        path=through([pt(.14,1.,3.12),pt(1.473,3.34,3.59),pt(2.47,4.23,2.976),pt(3.693,4.73,1.997)])
        ribbon(path,lambda t:.124+.791*sin(t*pi),gold,HED,d,.516,warm)
    p=local(0,-.413,3.638)
    cabochon(p,n,1.322,2.197,1.471,gold,n=15,rows=7)
    p=local(0,-1.48,5.478)
    shape=[(-1.53,.33),(-1.027,.84),(.941,.86),(1.53,.33),(1.03,-.261),(0,-1.038),(-1.008,-.271)]
    bevelPoly([p+X*x+Y*y for x,y in shape],n,bright,.89,HED,warm,.129,.523,True)
    for s in [-1,1]:
        cabochon(p+Z*.639+X*s*.789-Y*.091,n,.479,.253,.263,dark,.523*s,n=10,rows=5)
    for s in (-1,1):
        n=radial(s*1.45);p=hp(s*11.13,.32,.35)
        for j in range(9):
            u=TAU*j/9.
            v=Y*sin(u)+Z*cos(u)
            leaf(p+n*1.313+v*.721,p+n*1.66+v*1.971,p+n*1.182+v*2.713,.537,gold,HED,n,depth=.34,n=5)
