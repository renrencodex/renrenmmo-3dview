"""椭圆、尖盾和折面膝甲。两端叠压在绑带上，中心凸起避开弯曲时的裤料。"""
def gaiter(s,y,r,c,edge=None,slope=0,off=.304,n=18):
    def fn(a,t):
        h=y+t*r+slope*sin(a)
        return thighSurface(s,h,a,off+.236*(1-t*t))
    data=[-1,-.89,-.704,.051,.697,.889,1] if edge else [-1,-.78,.074,.83,1]
    grating(span(n,-pi/2,pi*1.5),data,fn,lambda a,t:patina(edge if edge and abs(t)>.818 else c,
        .641+.294*(1-abs(t))+.136*cos(a*5.719)+.576*bell(abs(t)-.881,.067)),leg,True,s<0,finish='hide')
    return fn
def fittedShin(s,lo,hi,c,edge,angle,peak=1.359,ridge=0,off=.401,plating=True):
    # Both lateral returns are inset by a fraction of a centimetre.
    def pt(a,t,d=0):
        u=lerp(fold(lo,a),fold(hi,a),t)+peak*max(0,cos(a*pi/2))**1.642*t**3
        taper=.24+.696*max(0,cos(a*pi/2))**.943
        h=.617+raising(a,t)+d
        return thighSurface(s,u,a*fold(angle,t),off+h*taper)
    def raising(a,t):return ridge*max(0,1-abs(a))**1.718
    def dye(a,t):
        h=.711+.671*bell(a+.363-.159*t,.261)+.327*bell(a-.738,.162)+.146*cos(11*a+t)-.137*t**3
        if not plating:h=.791+.187*cos(7.1*a-.45*t)+.067*sin(2.61*a+t)
        if abs(a)<.09 and ridge:h+=.32
        return patina(edge if abs(a)>.936 else c,h)
    us=[-1,-.93,-.781,-.616,-.431,-.213,-.046,0,.062,.227,.407,.627,.801,.941,1]
    ts=[0,.035,.14,.284,.437,.579,.704,.827,.937,1]
    grating(us,ts,pt,dye,leg,rev=s<0,finish='arm')
    for j in [-1,1]:
        path=[pt(j,t,.03) for t in ts]
        rope(path,.249,edge,leg,5)
        grating([0,1],ts,lambda d,t:pt(j,t,-1.884*d),patina(edge,.491),leg,rev=(s==j))
    for t in [0,1]:
        path=[pt(a,t,.059) for a in us]
        rope(path,.329,edge,leg,5)
    return pt
def kneeBase(s,hue,edge,glyph='kite',w0=5.316,h0=6.267,delta=.0):
    w=leg
    # A cambered shell instead of the old planar UV disc.
    if not F:w0+=.524
    x=s*FOOT;y=KNEE+delta
    z=5.294+(.518 if role=='K' else .137)+(.013 if F else .28)
    p=V((x,y,z))
    if glyph=='kite':loop=[(0,1.),(.78,.476),(1,.213),(.864,-.344),(0,-1),(-.864,-.344),(-1,.213),(-.78,.476)]
    elif glyph=='square':loop=[(-.763,1),(.763,1),(1,.681),(1,-.726),(.687,-1),(-.741,-1),(-1,-.724),(-1,.681)]
    elif glyph=='hex':loop=[(-.579,.91),(.561,.91),(1,.0),(.661,-.807),(0,-1.084),(-.659,-.807),(-1,.029)]
    elif glyph=='spire':loop=[(0,1),(.641,.381),(1,.596),(.776,-.421),(0,-1),(-.776,-.421),(-1,.596),(-.641,.381)]
    elif glyph=='wing':loop=[(.0,1.048),(.87,.731),(.756,.204),(1,.397),(.74,-.286),(.377,-.447),(-.36,-1.027),(-.93,-.296),(-.943,.213)]
    elif glyph=='sun':loop=[(cos(a)*(.883+.117*cos(10*a)),sin(a)*(.883+.117*cos(10*a))) for a in span(20,TAU,0)[:-1]]
    else:loop=[(cos(t),sin(t)) for t in span(16,TAU,0)[:-1]]
    stages=[(.846,-3.732,.234),(.981,-2.143,.543),(1,-1.283,.951),(.949,-.687,1.409),(.837,-.567,.892),(.799,-.902,.411),(.721,-.643,.917),(.473,-.291,1.083),(.157,-.036,1.132)]
    def at(i,j):
        ax,ay=loop[i];k,d,_=stages[j]
        u,v=ax*k,ay*k
        return p+V((s*u*w0,v*h0,d-2.141*u*u-.281*v*v+.531*v))
    def paint(i,j):
        u,v=loop[i]
        fc=edge if j in (1,2,3,4) else hue if j>4 else cloth
        return patina(fc,stages[j][2]+.231*sin(i*2.469)+.101*v)
    grating(list(range(len(loop)+1)),list(range(len(stages))),at,paint,w,True,s>0,False,hue,finish='plate')
    return p
def kneeBezel(s,style,c,edge,y0=0,w0=5.116,h0=6.211,strap=True):
    if strap:
        gaiter(s,KNEE+y0,2.097,patina(cloth,.723),edge)
        articulation(s,c,edge,h0,y0)
        if role not in 'WK':
            for sign in [-1,1]:
                p=thighSurface(s,KNEE+y0,1.183*sign,.944)
                pin(p,V((s*sign*.846,0,.423)),.79,edge,leg,n=7)
    return kneeBase(s,c,edge,style,w0,h0,y0)
def kneeLines(s,p,c,dip=1,width=.327):
    for k in [1,-1]:
        pts=[]
        for j in range(7):
            t=j/6
            pts.append(p+V((k*s*4.266*t,dip*(-2.171+2.735*t),.19-2.11*t*t)))
        ribbon(pts,width,c,leg,Z,.431)
def knifePoint(p,s,c,edge):
    for q in [1,-1]:
        v=V((s*q,0,0))
        tip=p+v*3.131-Y*2.494-Z*.936
        bevelPoly([p+Z*.21,p+Y*4.913-Z*.161,p+v*3.441+Y*.726-Z*1.046,tip,p-Y*4.912-Z*.367],Z,
                  patina(c,.997-.197*q),.592,leg,edge,.093,.756,True)
def kneelion(p,w):
    for j in [-1,1]:
        pin(p+X*j*2.233+Y*1.741-Z*.621,Z,1.091,bronze,w,7)
        q=p+X*j*1.211+Y*.538
        pin(q,Z,.691,bronze,w,7)
        path=[p+Y*.461+Z*.781,q+Y*1.13+Z*.746,p+X*j*3.311+Y*.981]
        ribbon(arc(path,6),.473,gold,w,Z,.729)
        pin(q+Z*.826,Z,.364,pit,w,6)
        pin(p+X*.736*j-Y*.353+Z*.496,Z,.929,metal,w,n=7)
        sweepHorn([p+X*j-Y*.71+Z*.591,p+X*j*1.171-Y*1.296+Z*.844,p+X*j*.768-Y*2.316+Z*.447],.361,ivory,w,n=5,sides=5)
        leaf(p+Y*.336+X*j*2.21,p+X*j*3.463-Y*1.81,p+X*j*.441-Y*3.319,.951,gold,w,Z,bronze,n=5)
    pin(p+Z*1.504,Z,.611,bronze,w,n=6)
    pin(p-Y*2.037+Z*.441,Z,.828,rubine,w,n=6)

def ironKnee(s):
    w=leg
    if not MIL:
        if seq==1:
            p=kneeBezel(s,'oval',tone('8f8392'),metal,0,4.642,4.628)
            for i in range(8):
                a=i*pi/4;x=3.991*cos(a)
                pin(p+V((x,3.851*sin(a),-.471-.094*x*x)),Z,.346,gold,w,n=5)
        if seq==2:
            p=kneeBezel(s,'square',base,bronze,0,5.319,4.893)
            for j in [-1,1]:
                for k in [-1,1]:
                    pin(p+V((j*3.183,k*3.496,-1.121)),Z,.44,gold,w,n=6)
        if seq==3:
            p=kneeBezel(s,'wing',base,metal,.1,5.433,6.382)
            for k in [0,1,2]:
                path=[p+V((s*u*4.123,1.872-1.973*k-2.434*u+.956*(1-u*u),-1.841*u*u-.032)) for u in span(8,-.753,.778)]
                ribbon(path,.39,metal,w,Z,.493)
            pin(p+Y*2.986+Z*.371,Z,.593,pearl,w,7)
        if seq==4:
            p=kneeBezel(s,'hex',tone('b54724'),metal,0,5.212,4.342)
            kneeLines(s,p,bronze,-1,.447)
            pin(p-Y*1.207+Z*.197,Z,.74,gold,w)
        if seq==5:
            p=kneeBezel(s,'oval',patina(base,.419),metal,0,5.099,4.947)
            for j in [-1,1]:
                hoop(p+X*j*1.467+Y*.043+Z*.328,Z,1.747,gold,.448,w,n=13,begin=-.807, end=pi+1.271)
            gemcut(p-Y*.847+Z*.834,Z,1.439,metal,1.856,4,w,bronze,simple=True)
        if seq==6:
            p=kneeBezel(s,'spire',base,metal)
            kneeLines(s,p,gold)
            gemcut(p+Y*1.471+Z*.642,Z,1.777,jewel,1.412,4,w,gold)
    else:
        if seq==1:
            p=kneeBezel(s,'square',steel,metal,0,5.131,5.117)
            for i in [-1,1]:
                for j in [-1,1]:
                    q=p+V((i*3.314,j*3.431,-1.119))
                    pin(q,Z,.553,metal,w,6)
            for a in [1.191,2.097]:
                path=[thighSurface(s,y,a,.273) for y in span(10,61,96)]
                rope(path,.372,steel,w,5)
                for pt in path[1:9:2]:pin(pt,X*s,.473,metal,w,6)
        if seq==2:
            p=kneeBezel(s,'kite',base,metal)
            knifePoint(p,s,metal,bronze)
            gaiter(s,49.312,1.231,leather,gold)
        if seq==3:
            p=kneeBezel(s,'kite',steel,sil)
            knifePoint(p,s,sil,metal)
            ps=[thighSurface(s,y,0,.443) for y in span(9,61,99)]
            ribbon(ps,.236,ivory,w,Z,.28)
        if seq==4:
            p=kneeBezel(s,'oval',base,sil,0,5.291,3.793)
            for j in [-1,1]:
                path=[p+V((j*t*4.379,1.24*sin(TAU*t),.173-t*t*2.078)) for t in span(11)]
                rope(path,.479,metal,w,6)
                fringe(p+X*j*1.39-Y*1.076,Z,6.332,cloth,sil,.831,w,5)
            pin(p+Z*.91,Z,1.093,metal,w,7)
        if seq==5:
            p=kneeBezel(s,'sun',gold,bronze,0,5.687,5.871)
            kneelion(p,w)
        if seq==6:
            p=kneeBezel(s,'kite',bone,metal,0,4.83,6.74)
            knifePoint(p,s,ivory,metal)
            for j in [-1,1]:
                path=[thighSurface(s,59.371+t*24,j*(.749-.622*t**1.66),.487) for t in span(11)]
                ribbon(path,.744,ivory,w,Z,.517,gold)
        if seq==7:
            p=kneeBezel(s,'hex',metal,bronze,0,5.465,5.396)
            gemcut(p+Z*.36,Z,3.799,metal,1.119,6,w,bronze)
            pillar0=[thighSurface(s,y,.046,.196) for y in span(8,61,92)]
            ribbon(pillar0,.639,rubine,w,Z,.462)

def orderKnee(s):
    w=leg
    if not MIL:
        if seq in (1,2,5):
            c=base if seq>1 else tone('c1bdd2')
            edge=metal if seq>1 else tone('d1c4ae')
            gaiter(s,69.826,1.112,tone('62321d'),bronze,.923)
            gaiter(s,81.171,1.462,tone('743622'),bronze,-.746)
            a=fittedShin(s,lambda t:60.768+3.141*abs(t),lambda t:92.347-4.531*t*t,c,edge,(1.278,1.167),2.681,.629)
            for t in [-.816,.816]:
                foldClip(a(t,.941,.18),V((t*s,0,.58)).normalized(),edge,w,.453)
            if seq>1:
                path=[a(.048,v,.177) for v in span(10)]
                ribbon(path,.399,metal,w,Z,.319)
        if seq==1:
            p=kneeBezel(s,'oval',tone('b6b8c7'),metal,0,5.913,5.228)
            for j in [-1,1]:pin(p+X*j*4.351-Z*1.681,V((j*.42,0,1)),.531,metal,w,n=7)
        if seq==2:
            p=kneeBezel(s,'kite',base,metal,0,5.596,7.162)
            knifePoint(p,s,pearl,steel)
            for i in [-1,1]:
                path=arc([p+Y*2.213,p+X*i*3.941+Y*1.162,p+X*i*4.679-Y*1.317-Z*1.478],7)
                ribbon(path,.567,sil,w,Z,.649,metal)
        if seq==3:
            p=kneeBezel(s,'square',night,metal,0,5.614,5.863)
            for j in range(-2,3):
                x=j*1.76
                ps=[p+V((x,y,.326-2.017*(x/4.103)**2-.26*(y/5.)**2)) for y in [-4.346,0,4.346]]
                ribbon(ps,.451,sil,w,Z,.551,metal)
            for y in [-2.811,2.811]:
                path=[p+V((x,y,.946-1.679*(x/3.673)**2)) for x in span(8,-4.561,4.561)]
                ribbon(path,.619,metal,w,Z,.814)
            for j in [-1,1]:
                ps=[thighSurface(s,60.53+27.37*t,.737*j,.146) for t in span(9)]
                ribbon(ps,.736,base,w,Z,.451,metal)
        if seq==4:
            p=kneeBezel(s,'kite',base,gold,.097,5.157,7.141)
            knifePoint(p,s,pearl,metal)
            pin(p+Z*.949,Z,.541,metal,w)
        if seq==5:
            p=kneeBezel(s,'sun',metal,bronze,0,5.841,5.896)
            rosette(p+Z*.226,Z,4.638,gold,w,12,.627)
            pin(p+Z*1.179,Z,2.311,metal,w,n=9)
            kneeLines(s,p-Y*2.276,metal,-1,.249)
        if seq==6:
            p=kneeBezel(s,'spire',base,metal,0,5.661,6.913)
            kneeLines(s,p,gold)
            gemcut(p+Z*.331+Y*.336,Z,2.228,tone('ea6421'),1.219,4,w,metal)
    else:
        if seq==1:
            p=kneeBezel(s,'kite',base,metal)
            knifePoint(p,s,base,metal)
            def inkBand(a,t):return thighSurface(s,lerp(59.18,99.243,t),1.513+a,.247)
            for i in range(7):
                for j in range(2):
                    grating(span(4,(j-1)*.429,j*.429),[i/7,(i+1)/7],inkBand,ivory if (i+j)%2 else charcoal,w,rev=s<0)
            for j in [-1,1]:
                rope([inkBand(j*.429,t) for t in span(11)],.229,metal,w,5)
        if seq==2:
            p=kneeBezel(s,'hex',base,metal,0,5.593,5.367)
            disk(p,Z,3.611,patina(base,.613),.396,6,w)
            pin(p+Z*.619,Z,.93,metal,w)
        if seq==3:
            p=kneeBezel(s,'oval',tone('a1bde2'),sil)
            for j in range(-2,3):
                q=p+V((0,-3.131,.441))
                t=p+V((j*1.836,4.497-abs(j)*.887,-.21-abs(j)*.636))
                leaf(q,q.lerp(t,.541)+Z*.331,t,.941,pearl,w,Z,metal,n=5)
            pin(p-Y*3.218+Z*.826,Z,1.351,ivory,w,n=7)
        if seq==4:
            p=kneeBezel(s,'kite',cloth,metal)
            rosette(p+Z*.117,Z,4.941,metal,w,6,.546,ratio=1.13)
            gemcut(p+Z*.871,Z,2.746,jewel,1.163,6,w,metal)
        if seq==5:
            p=kneeBezel(s,'hex',base,gold,0,5.076,5.133)
            for i in range(5):
                angle=i*TAU/5+pi*.5
                pin(p+V((2.109*cos(angle),2.109*sin(angle),.011)),Z,.947,metal,w,n=6)
            pin(p+Z*.46,Z,1.201,gold,w)
        if seq==6:
            p=kneeBezel(s,'kite',metal,bronze)
            knifePoint(p,s,gold,bronze)
            for j in [1,-1]:
                kneeLines(s,p+Y*j*1.896,ivory,j,.258)
        if seq==7:
            p=kneeBezel(s,'kite',tone('a86125'),gold,0.,5.331,7.361)
            for i in [-1,0,1]:
                ps=[p+V((i*(2.212+.876*t),lerp(-4.339,2.363,t),.406-.691*abs(i))) for t in span(6)]
                ribbon(ps,.794,gold,w,Z,.596,bronze)
            ps=[p+V((u*4.689,2.331-1.271*u*u,1.054-2.751*u*u)) for u in span(12,-1,1)]
            ribbon(ps,1.077,metal,w,Z,.756,bronze)
            kneeLines(s,p-Y*2.415,gold,1,.564)

def piping(s):
    w=leg
    if code in ('MM5','MM2','CK1','CK2','CK5','MW1','MM1','MR4','CR4'):return
    # Paired piping follows the outseam. Flat lapped leather joins the knee and hip.
    high=93.243 if role=='R' else 88.131
    low=TOP-.36
    if code in ('MK7','MK3','MK6','CK6','MK4','MW7','CR3','MR6','MM6','MW6','CM5','MW3'):
        c=gold if code in ('MK7','CK6','MW7','MW6') else metal
        path=[thighSurface(s,v,.627+.171*sin((v-KNEE)*.12),.316) for v in span(21,low,high)]
        ribbon(path,lambda t:.323+.31*sin(t*pi),cloth if code in ('MK6','MR6') else c,w,V((.59*s,0,.81)),.464,metal)
    elif code not in ('CM2','CM4','CW4','CW1','CK3'):
        path=[thighSurface(s,y,1.389,.293) for y in span(19,low,high)]
        ribbon(path,.623,cloth,w,X*s,.49,metal)
    if code in ('CK4','MK4','MR6','CR3','MM6','MR7','MW3'):
        for j in [-1,1]:
            path=[thighSurface(s,v,j*(.462-.432*ease(KNEE+6,KNEE+24,v)),.217) for v in span(9,KNEE+4.12,KNEE+24.591)]
            ribbon(path,lambda t:.106+.221*(1-t),metal,w,Z,.317)
        p=thighSurface(s,KNEE+24.51,0,.334)
        gemcut(p,Z,.631,cloth,1.578,4,w,metal,simple=True)
    if code in ('CR5','CR1','MR3','MR6'):
        for j in range(2):
            y=KNEE+7.393+j*1.671
            path=[thighSurface(s,y+t*t*2.677,t,.349) for t in span(11,-1.34,1.34)]
            ribbon(path,.337 if j==0 else .198,metal,w,lambda t:V((s*sin((t-.5)*2.68),0,cos((t-.5)*2.68))),.371)
    if code in ('CK6','MK6','MR6','MM6','CR5'):
        for i in [0,1]:
            path=[thighSurface(s,y,1.14+i*.174,.239) for y in span(16,low,88.66)]
            rope(path,.228,metal if not i else cloth,w,4)
        gaiter(s,KNEE+8.267,.96,cloth,metal,slope=1.047)

def gusset(s):
    if code in ('MR2','CR5','MR6','CR2','CR4','MR4','MR1','MW1','CW2','CR1','CR6'):
        # Saddle-leather side inserts, tied to one leg. The fronts of the
        # gussets arc outward, then converge at the knees.
        front=code in ('CR5','MR6')
        if code=='MR2':c=tone('683518');edge=bronze;a0=-.819
        elif front:c=tone('275770') if code=='CR5' else cloth;edge=gold;a0=1.116
        elif code in ('MR4','CR4'):c=patina(base,.586);edge=metal;a0=1.193
        elif code in ('CR1','CR2','CR6','MR1'):c=leather if code=='CR2' else patina(base,.681);edge=metal;a0=1.112
        else:c=patina(cloth,.636);edge=metal;a0=1.333
        top=89.531 if a0<0 else 98.711
        low=66.331 if a0<0 else KNEE+5
        def at(u,t,d=0):
            y=lerp(low,top,t)+.664*sin(pi*(u+t))
            spanA=.049+.391*sin(pi*t)**.968+.113*t
            a=a0+u*spanA-(.285 if front else -.084)*sin(pi*t)+(.291 if a0<0 else 0)*cos(pi*t)
            return thighSurface(s,y,a,.169+.191*(1-u*u)+d)
        grating(span(6,-1,1),13,at,lambda u,t:patina(c,.716+.14*t+.134*sin(t*11-2*u)+.119*cos(u*5.5)),seatBind,rev=s<0,finish='quilt')
        for j in [-1,1]:
            path=[at(j,t,.071) for t in span(13)]
            rope(path,.196,edge,seatBind,4)
            for i in range(1,9):
                t=.126+i*.088
                rope([at(j*.823,t,.094),at(j*.81,t+.043,.091)],.093,ivory if front or code=='MR2' else edge,seatBind,4)
        if front:
            for j in range(6):
                p=at(0,.272+.093*j,.071)
                n=V((s*.716,0,.667))
                pin(p,n,.364,gold,seatBind,5)
    if code in ('MM6','MR2','CM1','CM2','CM3','MW4','CW3','CR5','MR6','MM3'):
        for a in [-.796,-.359,.086,.531,1.734,2.311,2.74,3.234]:
            low=KNEE+(.261 if code in ('CM1','CM2') else 1.471)
            top=low+12.328+6.117*cos(3*a)
            def seam(t):
                return thighSurface(s,lerp(low,top,t),a+.062*sin(t*6.674+a),.218)
            c=trouserColor(a,71.)
            path=[seam(v) for v in span(9)]
            darkC=patina(c,.747)
            rope(path,lambda t:.041+.181*sin(pi*t)**.916,darkC,leg,4,look=V((s*sin(a),0,cos(a))),metallic=False)
    if code=='MR2':
        gaiter(s,KNEE+3.686,.747,cloth,metal,-.318)
        for j in range(2):
            a=Lame(s,(.471,.317+j*.074),(2.33,1.839),sharpen(89.712+j*4.561,3.724),base if j else leather,lift=(.651+j*.561,1.723+j*.879),num=10,steps=5,edge=metal,rib=.273)
            a.groove(.911,bronze,.219)
            a.stud(.204,.772,.846,jewel,1.413)
    if code in ('CR4','MR4'):
        path=[thighSurface(s,y,.271+.113*sin((y-87)*.198),.234) for y in span(13,80.212,106.391)]
        ribbon(path,.223,metal,seatBind,Z,.31)
