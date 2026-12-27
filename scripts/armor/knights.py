"""六套骑士常服的面甲。槽孔有倒边、有深度，能看到后面的衬层。"""
def gateFace(fn,c,edgeC,bars=3,columns=1,spanA=.85,depth=.61,fret=.077,lower=.18,upper=.841,point=False,barrier=False):
    abounds=[.0,.064]
    for x in range(bars):
        left=.077+x*(spanA-.077)/bars
        right=left+(spanA-.077)/bars*(.62 if not point else .52)
        abounds.extend([left,right])
    abounds=abounds[2:]
    vbounds=[]
    for l in range(columns):
        lo=lower+(upper-lower)*l/columns
        hi=lo+(upper-lower)/columns*(.843 if columns>1 else 1.)
        vbounds.extend([lo,hi])
    us=[0]+abounds+span(7,spanA,1.46)
    vs=sorted(set([0,.038]+vbounds+[.968,1]))
    vs=[v for v in vs if v>=0 and v<=1]
    for s in [-1,1]:
        def pos(a,t,h=0):
            return fn(s*a,t,h)
        # A coherent surface around the openings. No coplanar black overlays.
        def tint(a,t,k):
            return enamel(c,1-.71*t,s*a,k-.3*bell(t,.083)-.18*bell(t-.931,.09))
        def opening(i,j):
            return (i<2*bars and i%2==1 and j>=2 and j<2+2*columns and j%2==0)
        for i,(aa,bb) in enumerate(zip(us,us[1:])):
            for j,(v0,v1) in enumerate(zip(vs,vs[1:])):
                gap=opening(i,j)
                h0=.0 if not gap else -depth
                def xy(a,v,d):
                    if point and gap:
                        k=sin((v-v0)/(v1-v0)*pi)**.66
                        a=lerp(.5*(aa+bb),a,.19+.81*k)
                    return pos(a,v,d)
                def face(a,v):
                    return tint(a,v,.08*int(i==0))
                if gap:
                    if not barrier:
                        grating(span(2,aa,bb),span(3,v0,v1),lambda a,v:pos(a,v,-depth-.11),pit,rev=s<0,finish='steel')
                    pp=[(aa,v0),(aa,v1),(bb,v1),(bb,v0)]
                    if point:
                        pp=[((aa+bb)*.5-.002,v0),(aa,lerp(v0,v1,.32)),(aa,lerp(v0,v1,.81)),((aa+bb)*.5,v1),
                            (bb,lerp(v0,v1,.82)),(bb,lerp(v0,v1,.28))]
                        for r0,r1,r2 in [(pp[0],(aa,v0),pp[1]),(pp[2],(aa,v1),pp[3]),(pp[3],(bb,v1),pp[4]),(pp[5],(bb,v0),pp[0])]:
                            B.face([B.pt(pos(*p),HED) for p in (r0,r1,r2)],[face(*p) for p in (r0,r1,r2)],False,s>0)
                    def rim(k,u):
                        a,v=pp[k]
                        return pos(a,v,-depth*u)
                    grating(list(range(len(pp)+1)),[0,.13,.41,1],rim,lambda k,u:patina(edgeC,.15+.84*(1-u)**2+.23*(k%2)),loop=True,rev=s<0)
                    if fret:
                        rope([pos(a,t,.013) for a,t in pp],fret,edgeC,HED,4,closed=True,look=radial(s*aa))
                else:
                    grating(span(2 if bb-aa>.19 else 1,aa,bb),span(max(1,round((v1-v0)*10)),v0,v1),lambda a,v:pos(a,v),face,rev=s<0)
        for t in [0,1]:
            pts=[fn(a*s,t,.07) for a in span(21,0,1.46)]
            rope(pts,.38 if not t else .305,edgeC,HED,6)
        rope([pos(1.46,t,.08) for t in span(10)],.31,edgeC,HED,6)
    ribbon([fn(0,t,.21) for t in span(12)],lambda t:.44+.2*t,edgeC,HED,Z,.36)
def tourney(v):
    steelGrey=tone('9196ac');platinum=tone('ccd4ec');cold=tone('828ea5');blue=tone('23449a')
    darkInner(night if v==3 else ink)
    if v==1:
        carapace(tone('8087a0'))
        crownSpine(platinum,.69)
        for s in (-1,1):
            a=s*1.43
            for k in [-1,1]:
                path=[capSurf(a+.11*k,t,.25) for t in span(10,.088,.72)]
                ribbon(path,lambda t:.23*(1-.81*t),cold,HED,radial(a,.35),.14)
            pos=capSurf(s*.966,.27,.38)
            pin(pos,radial(s*.966,.2),.368,platinum,n=8)
        coronet(cold,1.29,platinum,0,.22,.13)
        aventail(steelGrey,platinum,1,True)
        visor(cold,platinum,.28)
        for s in [-1,1]:
            for row in [0,1]:
                for i in range(6):
                    a=s*(.165+.167*i+row*.053)
                    h=.184+.062*i+.141*row
                    n=radial(a,-.31+.075*i)
                    p=vPoint(a,h,.055)
                    disk(p,n,.338,platinum,.133,6)
                    disk(p+n*.136,n,.285,pit,.087,6,bevel=.07)
            ribbon([vPoint(s*(1.101+.23*t),t,.186) for t in span(8)],.36,platinum,HED,radial(s*1.17),.27)
        temple(cold,platinum,1.93)
        archedGorget(cold,platinum,rows=1)
    if v==2:
        carapace(platinum,8,sil,True)
        aventail(base,metal,3,True)
        coronet(cold,1.71,platinum,0,.31,.16)
        gateFace(vPoint,platinum,patina(cold,1.05),4,1,1.02,.94,.085,.18,.84,True)
        for s in [-1,1]:
            arms=[hp(s*9.6,-8.3,6.64),hp(s*11.46,-5.31,3.45),hp(s*11.58,.72,-.21)]
            ribbon(arc(arms,9),lambda u:.65+.54*sin(pi*u),platinum,HED,radial(s*1.32),.55,metal)
            c=hp(s*8.66,15.52,-7.44)
        temple(cold,metal,2.03)
        archedGorget(blue,platinum,None,1.23,2)
        p=capSurf(0,1)+Y*.82
        plume(p,1,tone('f1e7e2'),length=23.84,height=16.92,count=21)
    if v==3:
        iron=tone('b2afb0')
        carapace(tone('57617a'))
        # Flat top, square-faced crenellations and a separate lower gate plate.
        disk(hp(0,12.39,-1.37),Y,11.67,iron,.97,32,aspect=1.149,up=Z)
        disk(hp(0,13.16,-1.37),Y,10.68,base,.43,32,aspect=1.148,up=Z)
        coronet(tone('263871'),4.22,iron,0,.32,.33)
        for i in range(12):
            a=(i+.5)*TAU/12
            disk(browPoint(a,.52,.19,4.22),radial(a),1.46,iron,.84,4,angle=pi/4,cut=True)
        for j in range(8):
            a=j*pi/4
            path=[capSurf(a,t,.29) for t in span(6,.327,.814)]
            ribbon(path,.34,iron,HED,radial(a),.26)
            for k in (1,-2):
                pin(path[k]+radial(a)*.16,radial(a),.26,iron,n=6)
        def box(a,t,d=0):
            x0=abs(sin(a))
            return ringp(a,-12.5+2.88*x0+(11.95-2.66*x0)*t,10.47+d+t*.96,13.17+t*.35+d,-1.37+.85*max(0,cos(a))**7)
        gateFace(box,steelGrey,iron,4,2,1.02,.84,.096,.187,.829)
        # Tapered raised nasal, anchored into the top rim with two brass studs.
        pts=[box(0,lerp(.49,1,t),.53) for t in span(7)]
        pts.extend([browPoint(0,t,.814,4.39) for t in span(6)])
        pts.extend([capSurf(0,t,.91) for t in span(9,.455,.949)])
        ribbon(pts,lambda t:.037+1.369*ease(0,.141,t)*(.98-.43*t),iron,HED,Z,.746,steelGrey)
        for i,t in enumerate([.15,.672]):
            pin(browPoint(0,t,1.586,4.28),Z,.403,bronze,n=6)
        for i in range(12):
            a=(i+.5)*TAU/12
            n=radial(a)
            q=browPoint(a,.52,1.034,4.22)
            bevelPoly([q+frame(n)[0]*x+Y*y for x,y in [(-.897,.904),(.897,.904),(.897,-.904),(-.897,-.904)]],n,steelGrey,.366,HED,iron,.241,.38)
        for s in [-1,1]:
            ribbon([box(s*t,.868,.189) for t in span(11,.044,1.145)],.329,iron,HED,lambda u:radial(s*lerp(.044,1.145,u)),.291)
            for a in [.182,.611,1.083]:
                pin(box(s*a,.099,.123),radial(s*a),.359,iron,n=6)
        for i in range(16):
            a=i*TAU/16
            pin(hp(sin(a)*10.991,13.42,cos(a)*12.531-1.37),Y,.304,iron,n=6)
        for s in (-1,1):
            ribbon([box(s*1.094,t,.36) for t in span(6)],.92,iron,HED,radial(s*1.21),.38)
        aventail(cold,iron,2,True)
        temple(blue,iron,2.15)
        archedGorget(base,iron,rows=1,opening=True)
        for s in [-1,1]:
            for a in [.71,1.45,2.18]:
                disk(ringp(a*s,-15.55,12.93,13.46,-3.2),radial(a*s,.17),1.38,iron,.75,4,angle=pi/4,cut=True)
    if v==4:
        carapace(tone('e3d9ce'),8,metal)
        aventail(tone('753658'),metal,3,laced=True)
        visor(tone('e3dddb'),metal,.31,True,0,False)
        coronet(tone('eab673'),2.14,metal,0,.32,.16)
        for s in [-1,1]:
            for b in range(4):
                path=[capSurf(s*(b*pi*.25+.358*sin(pi*u)**.83),.148+.783*u,.34) for u in span(14)]
                ribbon(path,lambda t:.42+.12*sin(6*t),metal,HED,lambda t:radial(s*(b*pi*.25+.358*sin(t*pi)),t),.39)
            for j in range(2):
                ribbon([vPoint(s*(.31+.36*j+.4*t),t,.13) for t in span(12)],
                    lambda t:.37-.21*t,metal,HED,radial(s*(.5+.33*j)),.24)
        crownSpine(metal,.67)
        pin(capSurf(0,1),Y,.81,metal,n=8)
        gemcut(hp(0,5.84,12.06),V((0,.19,1)),2.21,jewel,1.98,4,seat=metal)
        temple(cloth,metal,2.59,jewel)
        archedGorget(cloth,metal,None,1.06,2,True)
    if v==5:
        alabaster=tone('ffefcf')
        carapace(gold,10,metal)
        aventail(base,metal,3,True)
        visor(alabaster,metal,.38,True,0,False)
        coronet(gold,3.86,metal,0,.46,.31)
        for s in (-1,1):
            wing(hp(s*10.18,-.86,-1.28),s,19.15,alabaster,patina(gold,.72),num=6)
            ribbon([vPoint(s*(.192+.228*t+.43*t**8),t,.216) for t in span(15)],
                lambda t:.34+.46*sin(pi*t)**.54,gold,HED,radial(s*.52),.43)
            for i in range(3):
                a=(i*.45+.22)*s
                path=[browPoint(0,.75,.52,3.86),capSurf(a*.71,.44,.62),capSurf(a,.86,.85)]
                ribbon(arc(path,8),lambda t:.391-.21*t,metal,HED,radial(a*.56,.51),.44)
        temple(alabaster,gold,2.87,jewel,fluted=True)
        rosette(hp(0,5.62,12.07),V((0,.196,1)),4.19,gold,points=10,shape=.61)
        gemcut(hp(0,5.83,13),V((0,.196,1)),2.33,jewel,1,10,seat=gold)
        archedGorget(alabaster,gold,jewel,.97,3)
    if v==6:
        champagne=tone('e6d7b3');b=tone('2d4588')
        carapace(b,6,gold)
        aventail(champagne,gold,3,True)
        coronet(champagne,3.14,metal,0,.35,.35)
        visor(champagne,gold,.31,True,0,False)
        for s in [-1,1]:
            ribbon([vPoint(s*(.22+.52*t+.13*t**5),t,.223) for t in span(13)],
                lambda t:.3+.62*t,gold,HED,radial(s*.72),.46)
            for i in range(3):
                path=[vPoint(s*(.76+i*.18+.25*t),t,.168) for t in span(9,.05,.87)]
                ribbon(path,.16,bronze,HED,radial(s*1.18),.19)
            dragonFan(hp(s*10.24,.94,-.67),s,1.06,champagne,gold)
        gemcut(browPoint(0,.98,1.14),V((0,.26,1)),2.39,jewel,1.29,4,seat=gold)
        temple(champagne,gold,2.41,jewel)
        archedGorget(champagne,gold,None,.87,3)
def dragonFan(p,s,scale,c,trim):
    def at(x,y,z):return p+V((x*s,y,z))*scale
    pts=[p,at(1.46,9.61,-1.78),at(9.54,13.56,-4.36),at(9.2,16.87,-9.53)]
    back=at(9.72,6.17,-7.21)
    rear=at(8.6,.57,-8.43)
    for row,(a,b,d) in enumerate([(p,pts[-1],back),(p,back,rear)]):
        def fan(t,v):
            top=b.lerp(d,t)+V((-1.9*s,-.69,1.8))*sin(pi*t)
            edge=bez(pts,v) if row==0 else bez([p,at(4.38,5.,-1),b],v)
            other=bez([p,at(4.38,5.,-1),d],v)
            return edge.lerp(other,t)+(top-b.lerp(d,t))*v*v-Z*.61*sin(pi*v)*sin(pi*t)
        grating(8,[.019,.27,.6,.86,1],fan,lambda t,v:patina(c,.53+.47*sin(pi*t)+.13*v),rev=s<0,finish='scales')
        arcLine(lambda t:fan(t,1),0,1,.32,trim,8)
    for tip in [back,rear]:
        path=[p,at(4.38,5.,-1),tip]
        ribbon(arc(path,7),lambda t:1.07*(1.06-.96*t),trim,HED,radial(.6*s),.41)
    sweepHorn(pts,1.56,trim,bands=3,trim=bronze,n=14,sides=8,tip=ivory)
