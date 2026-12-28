"""头胄。Y 坐标以实际角色的眼睛为基准，局部长度单位为厘米。"""
def hp(x,h,z):
    return V((x,HY+h,z))
def radial(a,slope=0):
    return V((sin(a),slope,cos(a))).normalized()
def ringp(a,h,rx,dz,z0=-1.37):
    return hp(rx*sin(a),h,z0+dz*cos(a))
def arcLine(fn,a0,a1,width,c,n=22,w=HED,closed=False,look=Z):
    rope([fn(a) for a in span(n,a0,a1)],width,c,w,5,look=look,closed=closed)
def capSurf(a,t,large=0):
    """Rising skull wall and a closed crown. The profile can turn into a lance or a hard dome."""
    h,r,d=curve([(0,1,10.41,12.76),(.11,2.15,10.88,12.99),(.25,4.96,10.91,12.71),
                (.4,7.91,10.18,12.02),(.58,10.52,8.81,10.55),(.73,12.61,6.9,8.43),
                (.84,13.96,4.95,6.2),(.93,14.75,2.95,3.87),(1,15.12,.38,.57)],t)
    if helm in ('barrel','thorn'):
        r=lerp(10.72,11.55,t);d=lerp(12.73,13.39,t)
        h=1.16+t*(11.81 if helm=='barrel' else 13.79)
        if t>=.84:r*=1-.94*ease(.84,1,t);d*=1-.94*ease(.84,1,t)
    if helm in ('lancet','broken','eclipse','hawk','mask'):
        peaky={'lancet':6.42,'broken':1.41,'eclipse':4.13,'hawk':1.29,'mask':1.91}[helm]
        h+=peaky*t**2.58
        r*=1-.13*ease(.28,.84,t)
        d*=1-.11*ease(.31,.88,t)
    if code=='CK1':h+=1.93*t**2.07;r*=1-.12*t;d*=1-.073*t
    if helm=='judge':
        h+=1.52*t;r*=1+.016*sin(3*t)
    wave=(1-t)**1.69
    k=cos(a);s=sin(a)
    y=h+wave*(1.26*abs(s)**1.16-.52*max(0,k)**11-1.24*max(0,-k))
    if expose:y+=wave*(1.82*ease(-.32,.72,k)+.8)
    p=.94 if helm in ('barrel','thorn','eclipse','broken') else 1.
    furrow=(.23 if helm in ('judge','plume','dragon','grill','shark') else .07)*sin(pi*t)*cos(12*a)
    return hp((r+large+furrow)*powc(s,p),y+large*.69*t,-1.37+(d+large+furrow)*powc(k,p))
def carapace(c,ribs=0,barColor=None,capstone=False,flute=0):
    flange(c,ribs)
    n=44 if ribs!=12 else 48
    def color(a,t):
        shade=-.39*bell(t,.14)-.14*bell(t-.26,.06)+.092*cos((ribs or 8)*a)+flute*.105*cos(24*a)
        return enamel(c,t,a,shade)
    grating(span(n,0,TAU),[0,.04,.11,.18,.25,.32,.4,.50,.58,.66,.73,.84,.93,.978,1],
        lambda a,t:capSurf(a,t),color,loop=True,cap=ink,finish='shell')
    if ribs:
        for j in range(ribs):
            a=j*TAU/ribs
            def p(t):
                return capSurf(a,t,.09+.18*(1-t))
            ts=span(11,(.242-.065*max(0,-cos(a))) if code=='MK7' else .09,.978)
            ribbon([p(t) for t in ts],lambda t:(.57 if j==0 else .38)*(.98+.26*sin(t*pi)-.68*t**4),barColor or metal,HED,
                lambda t:radial(a,2.87*t**2.7),lambda t:.28+.09*sin(t*pi))
    if capstone:
        top=capSurf(0,1)
        disk(top+Y*.05,Y,2.16,barColor or metal,.86,14)
        pin(top+Y*.66,Y,1.14,barColor or metal,n=9)
def browPoint(a,t,extra=0,height=3.37):
    s=abs(sin(a));k=cos(a)
    y=.44+1.49*s**1.42+.74*bell(s-.55,.34)*max(0,k)**3-1.11*max(0,-k)+height*t
    if expose:y+=2.04*ease(-.32,.68,k)+.52
    if helm in ('barrel','thorn','broken','grill','close'):y=1.1+.31*s-.24*max(0,-k)+height*t
    if code=='CK5':y+=1.48*bell(s-.51,.31)*max(k,0)
    if helm=='lancet':y+=2.84*bell(s-.58,.29)*max(0,k)
    if helm in ('dragon','eclipse','mask','hawk','lynx','jackal'):y+=1.94*s-.81*max(0,k)**8
    bump=extra+.22*sin(t*pi)+.21*max(0,k)**8-.22*max(0,-k)
    return ringp(a,y,11.17+bump,13.46+bump)
def coronet(c,h=3.37,trim=None,studs=0,lower=.24,upper=.22):
    trim=trim or metal
    def pos(a,u,d=0):return browPoint(a,u,d,h)
    settings=[(0,-.71,.23),(-.02,.04,.37),(.045,.22,.72),(.123,.29,1.31),(.18,.16,.62),
              (.24,.11,.8),(.61,.14,1.07),(.83,.13,.85),(.9,.32,1.38),(1,.18,.87),(1,-.52,.33)]
    def fn(a,j):return pos(a,*settings[j][:2])
    def shade(a,j):
        t,_,k=settings[j]
        return patina(trim if j<=3 or j>=8 else c,k+.15*sin(a*5.56+.47)+.12*cos(11*a)*sin(t*pi))
    grating(span(48,0,TAU),list(range(len(settings)+1)),fn,shade,loop=True,join=True,finish='trim')
    if lower:arcLine(lambda a:pos(a,.035,.22),0,TAU,lower,trim,48,closed=True,look=lambda t:radial(t*TAU))
    if upper:arcLine(lambda a:pos(a,.94,.24),0,TAU,upper,trim,48,closed=True,look=lambda t:radial(t*TAU))
    if studs:
        for j in range(studs):
            a=(j+.5)*TAU/studs
            pin(pos(a,.52,.24),radial(a),.45,trim,n=6)
def darkInner(c=ink):
    # Neck extends under the gorget. A recess separates the visor from the skull.
    def shape(a,t):
        r,d,z=curve([(-19.5,5.84,5.96,-3.65),(-15.4,6.49,6.87,-3.49),(-11,8.18,8.76,-2.32),
            (-6.36,9.18,10.9,-1.67),(-1,9.72,12.07,-1.31),(4,9.7,11.77,-1.53)],t)
        return ringp(a,t,r,d,z)
    def wt(p):return mixweights('neck_01','Head',ease(HY-18,HY-10,p.y))
    grating(span(28,0,TAU),[-19.5,-17,-15.4,-14.5,-11,-8,-6.36,-3.7,-1,1,3.8],shape,
        lambda a,h:patina(c,.56+.2*sin(18*a+h*.44)),wt,True,cap=True)
def aventail(c,trim=None,layers=2,short=False,laced=False):
    """Rear plates in diminishing overlapping courses, with separate rolled lower edges."""
    trim=trim or metal
    limit=-12.02 if short else -15.35
    def pt(a,t,i,d=0):
        a1=1.244 if not expose else .904
        phi=lerp(a1+(i*.046),TAU-a1-(i*.046),a)
        back=sin(a*pi)**.8
        u=lerp((i-.117)/layers,(i+1)/layers,t)
        y=lerp(limit+2.42*(1-back),4.22,u)+.32*cos(6*phi)
        rear=(1-u)**1.65
        flare=1.22*rear+1.17*(1-t)**1.4+.10*i-.79*ease(.65,1,u)
        v=d+flare
        return ringp(phi,y,10.17+v,11.69+v*(1.18+.13*back),-1.48-1.06*rear)
    for i in range(layers):
        fn=lambda a,u:pt(a,u,i)
        tint=lambda a,u:patina(c,.56+.36*bell(u-.34,.32)+.12*sin(6*pi*a)+.111*cos(12*pi*a)-.18*ease(.78,1,u))
        grating(26,[0,.053,.2,.36,.68,.92,1],fn,tint,finish='plate')
        arcLine(lambda a:pt(a,.05,i,.06),0,1,.27 if i else .39,trim,26)
        for a in (0,1):
            arcLine(lambda t:pt(a,t,i,.07),0,1,.3,trim,7)
            if i<layers-1 or laced:
                for j in [1]:
                    p=pt(.038 if not a else .962,.33,i,.16)
                    if j==1:pin(p,radial(1.37 if not a else -1.37),.45,trim,n=6)
        napeCourse(pt,i,layers,trim,c)
        if code=='MK7':
            p=pt(.5,.461,i,.217)
            rosette(p,-Z,1.337,trim,HED,4,.312,angle=pi/2,ratio=1.23)
            for side in [-1,1]:
                path=[pt(.5+side*t,.3+.17*sin(3.57*t*pi),i,.113) for t in span(13,.031,.456)]
                rope(path,.153,bronze,HED,4)
                for a in [.115,.244,.383]:
                    q=pt(.5+side*a,.349+.17*sin(3.57*a*pi),i,.119)
                    pin(q,radial(pi+side*a*3.483),.316,trim,n=5)
        if laced:
            for a in [.18,.82]:
                pin(pt(a,.42,i,.08),radial(lerp(1,TAU-1,a)),.4,trim,n=6)
def temple(c,trim=None,r=2.62,toneStone=None,position=None,fluted=False):
    trim=trim or metal
    for s in [-1,1]:
        p=V(position) if position else hp(11.13,.32,.35)
        p.x*=s
        n=V((s,0,.095)).normalized()
        disk(p,n,r,trim,.85,14)
        disk(p+n*.59,n,r*.78,c,.54,12)
        if toneStone:gemcut(p+n*.87,n,r*.46,toneStone,1.16,6,seat=trim,simple=True)
        else:pin(p+n*.83,n,r*.399,trim)
        if fluted:
            for i in range(8):
                a=i*pi/4
                pin(p+n*.8+V((0,sin(a),cos(a)))*r*.62,n,r*.077,trim,n=5)
def vPoint(a,t,d=0):
    """Cheeks curl back towards the ears. The lower edge narrows to a projecting chin."""
    u=abs(sin(a))
    hi=max(0,cos(a))
    chin=-14.34+4.92*u**1.18+1.12*u
    brow=-1.57+2.96*u**1.34+.06*hi
    if helm in ['barrel','grill','close','thorn','broken']:brow=-.58+.71*u;chin+=.85
    if code=='CK5':brow-=1.06*bell(u-.43,.19)
    if helm=='lancet':brow+=1.21*bell(u-.69,.23)
    if helm=='judge':brow+=.44*bell(u-.63,.34)-.98*bell(u-.37,.39);chin-=.83
    if helm in ('dragon','eclipse','hawk','jackal','lynx','mask'):brow+=.05+2.01*u;chin+=1.1*u
    if helm in ('grill','steed','shell'):brow-=1.86*hi**7
    y=lerp(chin,brow,t)
    r=lerp(9.62,11.02,t)+.41*sin(t*pi)
    front=lerp(11.61,13.52,t)+sin(t*pi)*1.08
    sharp=1.34+1.81*sin(t*pi)**2
    if helm in ('lancet','eclipse','grill','steed','shell','dragon','judge'):sharp+=1.01+1.74*t
    if helm in ('barrel','thorn'):sharp*=.25
    if helm=='steed':sharp+=3.72*t**2
    return ringp(a,y,r+d,front+d,-1.38+hi**6*sharp)
def visor(c,trim=None,rim=.27,beak=False,slats=0,ridge=True,pointed=False):
    trim=trim or metal
    edge=1.42
    def colour(a,t):
        mod=-.27*bell(t-.035,.071)-.31*bell(t-.98,.077)+.14*bell(abs(a)-.164,.12)+.18*bell(t-.78,.11)
        return enamel(c,1-t*.69,a,mod)
    us=span(32,-edge,edge)
    grating(us,[0,.047,.12,.25,.43,.57,.73,.86,.954,1],lambda a,t:vPoint(a,t),colour,finish='shell')
    for j in (0,1):
        grating(us,[0,.33,1],lambda a,t:vPoint(a,j,.07-.9*t),
                lambda a,t:patina(trim,[1.01,.62,.21][0 if t==0 else 2 if t==1 else 1]),rev=j==0)
        arcLine(lambda a:vPoint(a,j,.09),-edge,edge,rim if j else rim*1.18,trim,32)
    def under(a,u):
        p=vPoint(a,0)
        q=ringp(a,-13.46+3.26*abs(sin(a)),7.08,8.5,-2.18)
        return p.lerp(q,u)
    grating(us,[0,.16,.81,1],under,lambda a,u:patina(c,.45-.22*u),rev=True)
    for s in [-1,1]:
        arcLine(lambda t:vPoint(edge*s,t,.06),0,1,rim,trim,9)
    if ridge:
        panel=[vPoint(0,t,.18) for t in span(12)]
        ribbon(panel,lambda v:.24+.31*sin(pi*v),trim,HED,Z,.26)
    if beak:
        def p(u,v):
            h=.056+v*.945
            a=(.115+.013*sin(v*pi)+.12*v**13-.058*bell(v,.22))*u
            return vPoint(a,h,.69*(1-abs(u))+.25)+Y*(.36*v**8-.36*(1-v)**4)
        def dye(u,v):return patina(trim,curve([(-1,.48),(-.87,1.35),(-.72,1.01),(-.13,1.26),(0,1.77),(.13,1.01),(.72,.73),(.88,1.29),(1,.45)],u)[0]-.18*bell(v-.83,.12))
        grating([-1,-.87,-.72,-.13,0,.13,.72,.88,1],span(12),p,dye)
    if slats:
        for s in [-1,1]:
            for k in range(slats):
                a=s*(.136+k*.19+.13)
                def fn(t):
                    return vPoint(a+s*.13*t,t*(.69-.054*k)+.145,.13)
                ribbon([fn(t) for t in span(8)],lambda u:.49*(.64+.4*sin(u*pi)),pit,HED,radial(a),.116,trim,shade=-.18)
def justice():
    c=tone('30233e');trim=tone('f2a131');garnet=tone('de1325')
    white=tone('ffdca4')
    darkInner(pit)
    carapace(c,12,trim,True)
    aventail(c,trim,3,True)
    visor(c,trim,.29,True,0,False)
    for s in [-1,1]:
        # Long gilded cheek rails turn outwards just underneath the viewing slit.
        def cheek(t):
            a=s*(.26+.15*t+.43*t**10)
            return vPoint(a,t,.22-.11*t**8)
        ribbon([cheek(t) for t in span(16)],lambda t:(.33+.26*t+.15*sin(pi*t))*(1-.72*t**14),
            trim,HED,lambda t:radial(s*(.38+.28*t)),.34)
        def side(t):
            return vPoint(s*(.61+.27*t+.26*t**4),t,.1)
        ribbon([side(t) for t in span(9)],lambda t:.21*(.24+sin(t*pi)**.5),tone('bb7750'),HED,radial(s*.79),.12)
    # Actual enamel brow with two relief laurels.
    ht=4.23
    coronet(white,ht,trim,0,.31,.25)
    for s in [-1,1]:
        def stem(k,v=0,d=.39):
            return browPoint(s*(.245+k*.94),.475+v+.065*sin(pi*k),d,ht)
        rope([stem(t*.91) for t in span(12)],.123,bronze,HED,5)
        for i in range(5):
            t=.012+i*.176
            for j in [-1,1]:
                leaf(stem(t,.012*j),stem(t+.108,.116*j,.59),stem(t+.183,.25*j,.48),.37,trim,
                      normal=radial(s*(.28+t)),depth=.155,n=4)
        for k in range(3):
            a=s*(1.36+.309*k)
            pin(browPoint(a,.5,.27,ht),radial(a),.37,trim,n=6)
    y=browPoint(0,.56,.58,ht)
    # Diamond-shaped inset aligned to the diadem and the vertical bridge.
    disk(y,Z,3.09,bronze,.59,4,aspect=1.24,angle=pi/2)
    gemcut(y+Z*.39,Z,2.55,garnet,1.29,4,seat=trim)
    ridge=[capSurf(0,t,.51) for t in span(10,.25,1)]
    ribbon(ridge,lambda t:.93-.52*t,trim,HED,lambda t:V((0,sin(t*1.56),cos(t*1.56))),.34)
    # A matching pointed saddle on the crown carries the upper ruby.
    q=capSurf(0,.855,.59);d=radial(0,.834)
    disk(q-d*.88,d,1.79,bronze,2.41,4,aspect=1.261,angle=pi/2)
    # The gilded return underneath the nose contrasts with the recessed eye.
    for s in [-1,1]:
        path=[vPoint(s*(.74+.37*t),.106+.712*t,.213) for t in span(9)]
        ribbon(path,lambda t:.041+.279*sin(pi*t),trim,HED,radial(s*1.081),.223)
        for i in range(3):
            q=vPoint(s*(1.014+i*.109),.33+i*.147,.151)
            pin(q,radial(s*1.311),.273,trim,n=6)
    # Inset laurel and a clock-hand clasp recessed in the back of the circlet.
    q=browPoint(pi,.478,.463,ht)
    disk(q,-Z,2.217,c,.69,4,aspect=1.041,angle=pi/2)
    gemcut(q-Z*.419,-Z,1.857,garnet,1.134,4,seat=trim,simple=True)
    for s in [-1,1]:
        def backband(t,v=0):return browPoint(pi+s*(.197+t*.861),.488+v,.357,ht)
        rope([backband(t) for t in span(11)],.137,bronze,HED,5)
        for j in range(4):
            k=.017+j*.224
            for i in (-1,1):
                leaf(backband(k),backband(k+.117,i*.132)+radial(pi+s*k)*.193,
                   backband(k+.205,i*.238),.411,trim,HED,radial(pi+s*(.29+k)),depth=.264,n=4)
    temple(c,trim,2.65,garnet,fluted=True)
    # Clock of judgement: turned bronze channel, lighter front and rear edges, inset hour marks.
    center=hp(0,9.24,-2.26);r=17.93
    lo=-pi*.622;hi=pi*.622
    def clock(a,s=0,z=0):
        return center+V((sin(a)*(r+s),cos(a)*(r+s),z))
    points=[(-.72,-.41,.44),(-.78,.29,.7),(-.51,.59,1.26),(-.27,.71,1.81),(.48,.47,.96),
            (.74,.22,1.31),(.76,-.58,.47),(.51,-.72,1.31),(-.39,-.72,.98)]
    def pos(a,j):return clock(a,*points[j][:2])
    def tint(a,j):return patina(trim,points[j][2]+.119*sin(a*12)+.23*bell(a+.72,.47))
    grating(span(66,lo,hi),list(range(len(points)+1)),pos,tint,join=True)
    for j in [-1,1]:
        rope([clock(a,j*.531,.487) for a in span(54,lo,hi)],.098,white,HED,4)
    for i in range(-6,7):
        a=i*pi/10;p=clock(a,-.49,.04)
        u=V((sin(a),cos(a),0));side=V((cos(a),-sin(a),0))
        ln=3.59 if i%3==0 else 2.57
        base=p-u*.31
        bevelPoly([base+side*.69,base+.46*u,base-side*.69,base-u*ln],Z,trim,.72,HED,None,.12,.59,True)
        if i%3==0:pin(clock(a,0,.75),Z,.36,white,n=6)
    for s in (-1,1):
        h=clock(s*hi)
        path=[hp(s*11.46,.64,-.377),hp(s*13.69,.72,-1.31),hp(s*14.95,3.94,-1.81),h]
        ribbon(arc(path,8),lambda t:1.13-.45*t,trim,HED,Z,.88)
        disk(h,Z,1.19,bronze,1.169,8,aspect=1.285)
        gemcut(h+Z*.61,Z,1.01,garnet,1.29,4,seat=trim,simple=True)
    judicium(clock)
    # A split high gorget, closed round the nape with a gold rolled rim and an ivory lining.
    def collar(a,t,h=0):
        h0=-20.05+4.22*abs(sin(a*.5))**.62+1.34*abs(sin(a))**.73
        h1=-16.08+5.85*abs(sin(a))**.83+1.92*(1-cos(a))
        f=lerp(13.52,10.43,t)-1.27*sin(pi*t)+h+(1.441*max(0,-cos(a))*(1-t) if not F else 0.)
        return ringp(a,lerp(h0,h1,t),f,f-.63,-3.38)
    def dye(a,t):return enamel(white,t,a,-.15)
    for s in [-1,1]:
        def fn(a,t):
            q=a+.28*ease(0,.17,abs(t))*ease(0,1,t)*ease(.75,0,a)
            return collar(s*q,t)
        grating(span(19,0,pi),[0,.099,.37,.57,.83,1],fn,dye,HED,False,s<0,finish='steel')
        for j in (0,1):arcLine(lambda a:fn(a,j),0,pi,.41,trim,24)
        arcLine(lambda t:fn(0,t),0,1,.38,trim,10)
        for t in [.124,.81]:
            rope([fn(z,t)+radial(s*z)*.09 for z in span(23,0,pi)],.17,bronze,HED,5)
        # Laurel at the turned-out collar mirrors the pair on the brow.
        def spray(u,delta=0):
            a=.2+.954*u
            return fn(a,.42+.14*u+delta)+radial(s*a)*.26
        rope([spray(u) for u in span(10)],.135,bronze,HED,5)
        for i in range(4):
            t=i*.216
            for d in (-1,1):
                leaf(spray(t),spray(t+.13,d*.11),spray(t+.219,d*.20),.39,trim,normal=radial(s*(.36+t)),n=4)
    gemcut(collar(0,.14,.36),Z,1.87,garnet,1.31,4,seat=trim)
def head():
    global HY,expose
    use('head')
    HY=168.61 if F else 169.86
    expose=helm in ('hood','veil','bird','circlet','crown','turban','hat','pointed','courier','bicorne',
        'parasol','archer','patrol','tablet','bearskin','nasal','kettle','legion','plume','shark','ram','skull')
    item['showFace']=expose
    item['showHair']=helm in ['circlet','crown']
    if code=='MK7':justice()
    elif code[:2]=='CK':tourney(seq)
    elif code[:2]=='CW':warriorCap(seq)
    elif code[:2]=='MW':assault(seq)
    elif code[:2]=='MK':sentinel(seq)
    elif helm in ('hood','veil','bird'):hoodForm()
    elif helm in ('circlet','crown'):diadem()
    elif code=='CR2':pioneerHat()
    elif code[:2]=='MM':mageHat(seq)
    elif code[:2]=='MR':rangerHat(seq)
    else:raise ValueError('未制作 '+code)
    if expose and not item['showHair']:liningEdges()
    signatureHead()
