"""大元帅圣裁日轮、六瓣冰花与双箭燕尾的分层构件。"""
def judicium(clock):
    c=tone('35182a');edge=tone('ec9622');milk=tone('ffe9b5');blood=tone('d80c1e')
    for s in (-1,1):
        # Each viewing opening has its own stepped return and a deep wine-black recess.
        def p(a,t,d=0):
            z=vPoint(s*a,1,d-.41)
            return z+Y*(t*(.94+1.47*bell(a-.41,.54)))-Z*(.41+2.31*t)*cos(a)**3
        aa=span(22,.043,1.192)
        grating(aa,[0,.4,1],lambda a,t:p(a,t),lambda a,t:patina(pit,.29+.71*(1-t)**5),rev=s<0)
        ribbon([p(a,1,.08) for a in aa],lambda t:.346*(1-t**9),edge,HED,lambda t:radial(s*t),.39)
        # Nested lancet inlays on the metal mask.
        for j in range(3):
            u=.733+j*.103
            n=radial(s*u,.08)
            path=[vPoint(s*(u+.129*t+.051*t*t),.201+.524*t-.033*j,.138) for t in span(8)]
            ribbon(path,lambda t:.269*(.07+sin(pi*t)**.82),tone('130d1d'),HED,n,.14,bronze)
        for j in range(4):
            a=(j+.5)*pi/6
            path=[capSurf(s*a,t,.152) for t in span(11,.22,.871)]
            ribbon(path,lambda t:.049+.167*sin(pi*t)**1.71,bronze,HED,lambda t:radial(s*a,t*1.73),.194)
            for side in [-1,1]:
                stem=[capSurf(s*(a+side*.171*t),.48-.239*t-.061*sin(t*pi),.181) for t in span(8)]
                ribbon(stem,lambda t:.046+.067*sin(t*pi),gilt,HED,radial(s*a,.78),.114)
            pin(capSurf(s*a,.487,.235),radial(s*a,.79),.309,milk,HED,6)
        # A gold rosette with recessed enamel caps the hinge.
        q=hp(s*11.796,.767,.33)
        g=radial(s*1.42)
        disk(q,g,2.27,edge,.91,12)
        disk(q+g*.488,g,1.751,c,.428,10)
        for k in range(8):
            a=k*pi/4
            pin(q+g*.759+Y*(1.617*cos(a))+Z*(1.617*sin(a)),g,.239,milk,HED,5)
        gemcut(q+g*.81,g,1.257,blood,1.411,4,seat=edge)
    # narrow raised bridge, raised rim and bevelled diamond at the very top
    ribbon([vPoint(0,t,.562) for t in span(17)],lambda t:.426+.22*t+.51*t**9,
            edge,HED,Z,.81,milk,fold=.83)
    path=[capSurf(0,t,.892) for t in span(16,.17,.95)]
    ribbon(path,lambda t:1.274-.58*t,edge,HED,lambda t:radial(0,t*1.76),.62,bronze)
    rope([q+Y*(.276+.196*k/16)+Z*.49 for k,q in enumerate(path)],.216,milk,HED,5)
    q=capSurf(0,.891,.63)+Y*1.412+Z*1.041
    n=radial(0,.616)
    disk(q,n,2.04,bronze,1.1,4,aspect=1.397,angle=pi/2)
    gemcut(q+n*.541,n,1.813,blood,1.53,4,HED,edge)
    for j in range(-5,6):
        a=pi*j/10
        q=clock(a,.19,.718)
        n=V((sin(a),cos(a),0))
        side=V((cos(a),-sin(a),0))
        if j%3==0:
            gemcut(q+Z*.098,Z,.592,blood,1.12,4,HED,edge,simple=True)
        for sign in [-1,1]:
            path=[clock(a+.128*sign*t,.034+.228*cos(pi*t),.653) for t in span(8)]
            ribbon(path,lambda t:.051+.106*sin(pi*t),milk,HED,Z,.124)
        if j in (-3,0,3):
            bevelPoly([q+side*.931,q+n*2.397,q-side*.931,q-n*.389],Z,gilt,.347,HED,milk,.176,.481)
    for i in range(-5,6):
        a=i*pi/10
        path=[clock(a,-.63-(2.47 if i%3==0 else 1.611)*t,.824-.393*t) for t in span(6)]
        ribbon(path,lambda t:.102*(1-.896*t),bronze,HED,Z,.102)

def snowflower(at,p,icy,edge):
    # Interwoven scrolls are actual tubes soldered to the silver rim under each ice blade.
    blue=tone('2c56aa');ice=tone('74dfff')
    for s in (-1,1):
        for j in range(3):
            a0=.338*j
            def pearl(t,side):
                a=a0+.338*t
                return at(s*a,.73,.717+.119*side*cos(t*pi))+Y*(1.11+side*.881*sin(t*pi)+.391*sin(2*pi*t))
            for side in (-1,1):
                rope([pearl(t,side) for t in span(12)],lambda t:.098+.043*cos(t*pi)**2,edge,HED,5)
            q=pearl(.5,1)+radial(s*(a0+.169))*.081
            n=radial(s*(a0+.169))
            gemcut(q,n,.373,ice,1.164,4,HED,edge,simple=True)
        for i in range(2):
            n=radial(s*(1.113+.266*i));x,y,g=frame(n)
            q=at(s*(1.061+.37*i),1.31,.424)+Y*(1.11+i*.57)
            def scroll(t):
                a=TAU*(1.27*t-.38)
                r=(1.-t*.92)*(2.81-i*.42)
                return q+x*s*r*cos(a)+y*r*sin(a)+n*(.27*t)
            rope([scroll(t) for t in span(23)],lambda t:.278-.173*t,frost,HED,6)
            pin(scroll(1),n,.39,ice,HED,6)
        for k in range(4):
            a=s*(.514+.28*k)
            path=[at(a+s*.292*t,.183-t*.221,.227)+Y*(.211*sin(t*pi)) for t in span(7)]
            ribbon(path,lambda t:.053+.14*sin(t*pi),blue,HED,radial(a),.182)
    # Six ice petals share a silver cup. Their ridges catch light when the crown rotates.
    o=p+Z*1.594+Y*.312
    for i in range(6):
        a=TAU*i/6
        h=X*sin(a)+Y*cos(a)
        t=X*cos(a)-Y*sin(a)
        q=o+h*2.72
        pts=[q-h*1.93,q+t*.917-h*.42,q+t*.766+h*.664,q+h*1.86,q-t*.766+h*.664,q-t*.917-h*.42]
        bevelPoly(pts,Z,blue,.433,HED,frost,.091,.33)
        gemcut(q+Z*.351,Z,.794,ice,1.822,4,HED,edge,angle=pi/2-a,simple=True)
        for sign in [-1,1]:
            path=[q+t*sign*.23+h*.58,q+t*sign*.651+h*.953,q+t*sign*1.177+h*1.096]
            ribbon(path,lambda v:.115-.088*v,edge,HED,Z,.132)
    gemcut(o+Z*.709,Z,1.618,icy,1.099,6,seat=edge)

def windStitch(fn):
    ochre=tone('be772c');tan=tone('ffdb97');green=tone('113d43')
    for s in [-1,1]:
        # darted triple channels follow the hood all the way from the temples to the tip
        for j in range(2):
            def bar(t):
                return fn(s*(.232+.412*t**1.36+.041*j),.583+.304*t+.026*j+.011*sin(pi*t),.24)
            rope([bar(t) for t in span(24)],lambda t:.083+.081*sin(t*pi),ochre if j==0 else green,HED,4)
            for i in range(12):
                t=(i+.18)/12
                rope([bar(t)+Y*.181,bar(t+.046)+Y*.181],.055,tan,HED,4)
        for j in range(2):
            def back(t):
                return fn(s*(.999-.49*t),.397+.196*j+.269*t,.349)
            path=[back(t) for t in span(20)]
            ribbon(path,lambda t:.076+.767*(1-t)**.76,tan,HED,lambda t:radial(s*(pi-1.57*t)),.286,ochre)
        for j in range(3):
            a=.14+.092*j
            n=radial(s*(1.14+.231*j),.24)
            q=fn(s*a,.39,.34)
            leaf(q,fn(s*(a+.061),.521,.76),fn(s*(a+.201),.591,.36),.58,green,HED,n,ochre,.234,7)
        # enamel strap fastening the face cloth
        p=fn(s*.037,.41,.592)
        n=radial(s*1.076)
        disk(p,n,1.42,ochre,.562,6)
        gemcut(p+n*.39,n,.987,tone('46afa0'),1.324,4,HED,tan)

iceDeep=tone('11548c')
