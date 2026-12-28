"""Order-specific border tooling. All dimensions in centimetres, surface spacings before rigging."""
def laceColor():
    return frost if code=='CM2' else tone('ffe3ac') if code=='CR3' else gilt if code in ('CW6','MK7') else metal
def seam(points,r,col,w,frequency=7,depth=0):
    for j in range(frequency):
        h=(j+.13)/frequency;t=(j+.698)/frequency
        rope([points(h),points((t+h)/2),points(t)],r,col,w,4,glint=.091,metallic=False)
def cuffStamp(a):
    c=laceColor();w=a.title
    for sign in (-1,1):
        def track(t,lift=.31):
            return a.guard(sign*(.996+.11*sin(t*pi*1.617)),.135+.743*t,lift)
        n=a.n(a.angle+sign*1.123)
        # double-stitched leather; rolled wire and beads on enclosed steel
        if heavy:
            ribbon([track(t,.41) for t in span(14)],lambda t:.14+.115*sin(pi*t),c,w,n,.23,bronze)
            for i in range(3):
                t=.191+i*.314
                p=track(t,.638)
                pin(p,n,.288,c,w,6)
        else:
            rope([track(t,.31) for t in span(14)],.102,cloth,w,5)
            seam(lambda t:track(t,.434),.079,c,w,9)
    if code in ('CR3','CM2','CW6','MK7'):
        s=a.s
        if code=='CM2':
            for i in (-1,1):
                q=a.guard(i*.732,.349,.517)
                n=a.n(a.angle+i*.732)
                for sign in [-1,1]:
                    v=a.guard(i*(.77+.279*sign),.523,.549)
                    leaf(q,q.lerp(v,.57)+n*.713,v,.481,frost,w,n,steel,.324,5)
        if code=='CW6':
            for i in [-1,1]:
                for j in range(3):
                    t=.226+.226*j
                    n=a.n(a.angle+.636*i,.09)
                    q=a.guard(i*.589,t,1.014)
                    p=a.guard(i*.916,t-.194,1.382)
                    v=a.guard(i*.879,t+.041,.669)
                    bevelPoly([q,v,p,a.guard(i*.518,t-.097,.864)],n,carmin,.634,w,gilt,.19,.347)
        if code=='CR3':
            for k in range(2):
                for i in [-1,1]:
                    p=[a.guard(i*t*.68,.634+.142*k-.171*t,.628) for t in span(8)]
                    ribbon(p,lambda t:.33-.28*t,c,w,a.n(a.angle+.315*i),.217,bronze)

def waistwork(b):
    matchingTab(b)
    w=b.w;ed=laceColor()
    # A hand-closed keeper and its return tab sit across the rear join and hide the belt ends.
    for s in (-1,1):
        center=pi+s*(.404 if MIL else .573)
        def keeper(t):
            return b.at(center+.029*sin(pi*t),t,.201+.147*t*t)
        n=b.normal(center)
        ribbon([keeper(t) for t in span(11,-1.012,1.012)],.639 if MIL else .553,
               ed if heavy else cuirColor(),w,n,.46,patina(ed,.629))
        for j in [-1,1]:pin(keeper(j*.791)+n*.246,n,.309,ed,w,7)
        a=.641 if F else .537
        q=b.at(s*a,.0,.318)
        if role in ('M','R') or code in ('CW6','MK7'):
            def stitched(t):
                theta=lerp(a+.166,1.617,t)
                return b.at(theta*s,.524+.091*sin(t*pi),.127)
            seam(stitched,.084,ed,w,9)
    c=b.at(pi,.036,.147)
    if role=='W':
        disk(c,-Z,2.11,bronze,.419,8,w)
        rosette(c-Z*.39,-Z,1.773,ed,w,points=4,shape=.498,jewelColor=jewel)
    if role=='K':
        disk(c,-Z,2.243,ed,.427,8,w)
        disk(c-Z*.217,-Z,1.908,cloth,.343,8,w)
        if code=='MK7':tinyBalance(c-Z*.535,-Z,1.667,ed,w)
        else:rosette(c-Z*.478,-Z,1.669,ed,w,4,.36,jewel)
    if role=='M':
        rosette(c-Z*.269,-Z,2.776,ed,w,points=6 if not MIL else 8,shape=.394,jewelColor=jewel)
    if role=='R':
        for s in [-1,1]:
            pts=[b.at(pi-s*.147*t,.69-.647*t,.377) for t in span(6)]
            ribbon(pts,lambda t:.271+.081*sin(pi*t),ed,w,-Z,.237)
        gemcut(c-Z*.196,-Z,1.207,jewel,1.112,4,w,ed)

def footwork(l):
    s=l.s;ed=laceColor();w=boot
    # Ankle counter, split heel casing and a curved outer gusset. All sit above the walking plane.
    for j in [-1,1]:
        def at(t,d=.457):
            a=pi+j*(.027+.96*t)
            return l.shaft(a,11.78+4.417*t+1.299*sin(t*pi),d)
        n=l.norm(pi+j*.334)
        if role in ('K','W'):
            ribbon([at(t) for t in span(8)],lambda t:.117+.284*sin(pi*t),ed,w,n,.316,bronze)
        else:
            rope([at(t) for t in span(9)],.119,cloth,w,5)
            seam(lambda t:at(t,.591),.079,ed,w,6)
    side=1.331
    h=min(TOP-6.28,27.714)
    start=16.512
    if h>start+1.4:
        n=l.norm(side)
        for j in (-1,1):
            def dash(t):
                a=side+j*(.34+.152*(1-t))*sin(t*pi)**.731
                return l.shaft(a,lerp(start,h,t),.622)
            ribbon([dash(t) for t in span(13)],lambda t:.112+.147*sin(pi*t),ed,w,n,.214,patina(ed,.58))
        p=l.shaft(side,(h+start)*.5,.557)
        if role=='K':
            bevelPoly([p+Y*2.288,p+Z*1.368,p-Y*2.291,p-Z*1.333],n,cloth,.48,w,ed,.21,.536)
        if role=='W':
            for j in [-1,1]:
                sweepHorn([p+Z*j*.67,p+Z*j*1.68+n*.841+Y*.857,p+Z*j*1.758+Y*2.084+n*.693],.618,ed,w,n=7,sides=6)
        if role=='M':rosette(p,n,1.914,ed,w,6,.273,jewel)
        if role=='R':
            leaf(p-Y*2.473,p+n*.97+Z*1.041,p+Y*2.213,.732,base,w,n,ed,.427,5)
        if heavy:gemcut(p+n*.588,n,.747,jewel,1.316,4,w,ed,simple=True)
    if code=='CW6':
        for j in (-1,1):
            q=l.upper(j*.988,9.162,.384)
            r=l.upper(j*1.282,13.851,.397)
            n=V((s*j*.82,.66,0)).normalized()
            leaf(q,(q+r)*.5+n*.98,r,.959,carmin,w,n,ed,.712,7)

def legwork(s):
    # Side gusset sits above the knee bone so it never bridges the bend.
    lo=KNEE+6.96;hi=min(80.73,KNEE+23.11)
    ed=laceColor();a=1.176 if role!='M' else 1.256
    n=radial(s*a)
    def pt(t,v=0,d=.757):
        return thighSurface(s,lerp(lo,hi,t),a+v+.157*sin(pi*t+.19),d)
    if role in ('M','R'):
        for sign in [-1,1]:
            def near(t):return pt(t,sign*.139,.583)
            rope([near(t) for t in span(14)],.12,cloth,leg,5)
            seam(lambda t:pt(t,sign*.141,.676),.071,ed,leg,9)
        if role=='M':
            for j in range(3):
                rosette(pt(.199+.26*j,0,.947),n,.857,ed,leg,6 if not MIL else 4,.46)
    else:
        for j in range(3):
            k=.151+j*.219
            q=pt(k,0,1.169)
            pts=[q-Y*1.23,pt(k+.093,.318,.829),pt(k+.191,.371,.722),pt(k+.139,0,1.319),
                 pt(k+.191,-.371,.722),pt(k+.093,-.318,.829)]
            bevelPoly(pts,n,base,.642,leg,ed,.147,.271)
            pin(q+n*.319,n,.266,ed,leg,6)
    if code in ('CW6','MK7','CM2','CR3'):
        for sign in [-1,1]:
            line=[thighSurface(s,lo+1.19+t*(9.641 if code!='CW6' else 11.74),(.31+sign*.238*t)*sin(t*1.89),.419) for t in span(10)]
            ribbon(line,lambda t:.116+.111*sin(pi*t),ed,leg,radial(s*.291),.212)


def filletChest():
    # Contoured seams sit on the lower ribs and meet a spine of articulated fasteners.
    ed=laceColor()
    for sign in (-1,1):
        def seamline(t,d=.326):
            a=1.263+.072*sin(pi*t)+.18*t
            return contour(sign*a,lerp(116.39,138.23,t),d)
        n=radial(sign*1.351)
        if MIL:
            ribbon([seamline(t) for t in span(14)],lambda t:.371+.17*sin(pi*t),patina(ed,.891),chestBind,n,.294,bronze)
            for i in range(5):
                t=.14+i*.173
                pin(seamline(t,.611),n,.31,ed,chestBind,n=6)
        else:
            rope([seamline(t) for t in span(16)],.147,patina(cloth,1.207),chestBind,5)
            seam(lambda t:seamline(t,.469),.086,ed,chestBind,12)
        for i in range(2 if not heavy else 3):
            y=119.61+i*(4.511 if heavy else 6.43)
            if code=='CW6':
                path=[front(sign*(4.59+5.41*t),y-1.8+3.51*t,.617+.53*sin(pi*t)) for t in span(10)]
                drape(path,lambda t:.079+.668*sin(pi*t)**.75,carmin,gilt,.651)
            if code in ('MK7','CM2','CR3'):
                path=[dorsal(sign*(.291+9.762*t),y-1.137+3.266*t+1.37*sin(t*pi),.562) for t in span(15)]
                drape(path,lambda t:.046+.263*sin(pi*t)**.66,ed,patina(ed,.624),.239,reverse=True)
    if code=='CM2':
        for s in (-1,1):
            for j in range(4):
                p=front(s*(3.89+j*1.16),145.614-j*1.109,1.713)
                q=front(s*(5.11+j*1.761),144.731-j,2.188)
                v=front(s*(5.72+j*1.831),142.311-j,1.192)
                leaf(p,q,v,1.03,frost,chestBind,frontNormal(q),sil,.611,5)
    if code=='CW6':
        # shorter overlapping points above the original segmented tassets
        for s in (-1,1):
            for i in range(4):
                u=.213+i*.326
                a=Lame(s,(u-.054,u+.139),(u+.391,u+.47),sharpen(90.381+1.61*cos(i*1.871),5.4),carmin if i%2 else tone('86132b'),
                  top=107.6,lift=(2.117,4.1),num=7,steps=6,rib=.412,depth=.631,dot=False)
                a.rail(.52,.144,.917,.446,bronze,gold)
                foldClip(a.point(.52,.322,.45),a.normal(.52,.33),gilt,a.w,.493)

def crestTrim(a):
    if code=='CW6':return
    s=a.s;w=a.w;ed=laceColor()
    # Upper cap seam and distinct fittings for the two uniform families.
    if code=='MK7':
        for j in range(2):
            for sign in (-1,1):
                def curvePath(t):return a.at(1.556+sign*(.19+.67*t)+.081*j,.151+j*.176+.354*t+.108*sin(pi*t),.286)
                ribbon([curvePath(t) for t in span(12)],lambda t:.293-.217*t,ed,w,a.n(1.57+sign*.362,.41),.286)
        for r in [1,-1]:
            n=V((s*.16,.339,r)).normalized()
            p=a.at(.161 if r==1 else pi-.161,.422,.61)
            e,f,g=frame(n)
            for k in range(16):
                q=p+g*.738+(e*sin(k*pi/8)+f*cos(k*pi/8))*4.224
                pin(q,g,.181,amber,w,n=5,depth=.31)
    elif code=='CM2':
        for i in range(7):
            x=.01+i*.474
            n=a.n(x,.36)
            q=a.at(x,.53,.957)
            v=a.at(x+.157,.146,1.69)-Y*2.66
            # frost scales and short forked down, graduated from inked tips to cold ivory
            leaf(q,a.at(x+.031,.277,3.11),v,1.526,pearl,w,n,frost,1.181,6)
            for j in [-1,1]:
                r=a.at(x+.117*j,.321,2.661)
                leaf(q,r+n*.57,v+X*s*j*.68+n*.49+Y*.743,.624,sil,w,n,frost,.48,5)
    elif code=='CR3':
        for sign in [-1,1]:
            def wrap(t):
                return a.at(1.54+sign*t*.91,.304+.471*t,.38)
            path=[wrap(t) for t in span(13)]
            ribbon(path,lambda t:.179+.264*sin(t*pi),ed,w,a.n(1.53+.48*sign,.43),.347,bronze)
            for j in range(4):
                t=.176+.18*j
                pin(wrap(t)+a.n(1.54+sign*t*.91,.417)*.288,a.n(1.54+sign*t*.91,.461),.279,ed,w,6)
    elif a.mode not in ('orb','arch','halo','fan','bell','braid','petal'):
        for sign in (-1,1):
            n=a.n(1.57+sign*.51,.228)
            path=[a.at(1.57+sign*(t*.741+.183),.208+.23*t+.106*sin(t*pi),.26) for t in span(12)]
            if MIL:ribbon(path,lambda t:.17+.15*sin(pi*t),ed,w,n,.214,bronze)
            else:rope(path,.14,patina(ed,.86),w,5)
            for t in [.18,.718]:
                p=path[round(t*12)]
                pin(p+n*.146,n,.313,ed,w,6)

def plumes(p,w):
    # tufts share the same shoulder roots as the inner fur braid
    for i in range(39):
        t=(i+.379)*TAU/39
        k=sgn(sin(t));n=radial(t,.182)
        start=p(t)-n*.46+Y*3.16
        end=p(t+.201*k)+n*(3.938+.49*cos(t*6.71))-Y*(3.19+1.291*sin(17*t))
        mid=p(t)+n*6.591+Y*2.081
        for sign in [-1,1]:
            strand=arc([start,mid+n*.986+Y*(.593*sign),end+Y*(.594*sign)-n*.14],6)
            ribbon(strand,lambda v:.09+.716*abs(sin(pi*v))**.84,pearl if sign>0 else frost,w,n,.632,sil)
