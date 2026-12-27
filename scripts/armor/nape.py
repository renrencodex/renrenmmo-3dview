"""后枕扣、铆接颈甲与面甲下的衬布。配合游戏背视角。"""
def napeCourse(pt,i,layers,trim,bodyColor):
    if code=='MK7':return
    # A central set of short flutes links the stacked lames. Each ends on its own plate.
    for s in [-1,1]:
        def point(u,t,d=.13):
            return pt(.5+u*s,t,i,d)
        def normal(u):return radial(pi+s*3.65*u,.073)
        for u in [.184,.386]:
            q=point(u,.386)
            n=normal(u)
            pin(q,n,.479 if code!='CK1' else .367,trim,n=6)
            if seq>2 and u<.2:
                n2=normal(u+.063)
                pin(point(u+.063,.386),n2,.289,trim,n=6)
        if code in ('CK1','CK3'):
            r0=.812 if i==layers-1 else .657
            thin=[point(.085+.067*t,.136+t*(r0-.136),.121) for t in span(7)]
            ribbon(thin,lambda t:.539-.347*t,trim,HED,normal(.122),.261)
            if code=='CK1':continue
        if code in ('CK6','CK5','CK4','MK6','MW7'):
            c=patina(trim,.856)
            for j in range(3):
                u=.067+.061*j
                leaf(point(u,.167),point(u+.046,.49,.29),point(u+.083,.514-.079*j),
                     .432-.054*j,c,HED,normal(u+.04),None,.187,n=5)
        if code in ('CW3','CK2','CK5','MK6','MW7','CK3'):
            near=point(.086,.253)
            path=[point(u,.212+.186*bell(u-.13,.119),.124) for u in span(16,.033,.403)]
            rope(path,.115,trim,HED,4)
    q=pt(.5,.388,i,.231)
    if code in ('CK6','CK4','MW7'):
        rosette(q,-Z,1.331,trim,points=4,shape=.389,ratio=1.217)
        pin(q-Z*.477,-Z,.438,rubine if code!='CK6' else jewel,n=7)
    elif code!='CK1':
        disk(q,-Z,1.018,trim,.381,4,aspect=1.16)
        pin(q-Z*.237,-Z,.474,patina(bodyColor,.791),n=6)

def neckApron():
    # The lower face is protected by quilted linen in the slit under the visor.
    # Its turned-over upper edge is seated under the independently modelled grill.
    over=code in ('MW1','MK2')
    cold=code=='MW1'
    line=tone('837686') if cold else tone('b16737') if over else tone('85534b')
    c=tone('292535') if cold else tone('502818') if over else tone('351d26')
    def pt(u,t,d=0):
        angle=u*(1.246-.117*t)
        lo=-15.926+2.346*u*u
        hi=(-4.117 if cold else -2.187 if over else -6.626)+1.769*u*u
        h=lerp(lo,hi,t)
        x=9.45+.684*sin(pi*t)+.36*t
        r=11.673+1.817*t+.671*sin(pi*t)
        swell=.281*sin(3.11*pi*t+.483*cos(angle*4))+.317*max(0,cos(angle*2.738))**4
        p=ringp(angle,h,x+swell+d,r+swell+d,-2.427-.356*(1-t))
        return p
    grating(span(28,-1,1),14,pt,lambda u,t:patina(c,.752+.238*sin(t*10.47)+.096*cos(u*11.31)-.31*ease(.596,1,t)),
            finish='quilt' if over else 'weave')
    for j in range(2 if over else 1):
        def seam(u):
            return pt(u,.091+j*.19+.221*abs(u)**1.427,.175)
        path=[seam(u) for u in span(21,-.832,.832)]
        ribbon(path,.292 if j else .416,line if j==0 else patina(line,.487),HED,lambda t:radial(lerp(-1.08,1.08,t)),.18)
    for s in [-1,1]:
        path=[pt(s*(.651-.182*t),t,.26) for t in span(9)]
        ribbon(path,.598,patina(c,1.372),HED,radial(.616*s,.31),.336,line)
        for t in [.233,.441,.642]:
            n=radial(.624*s)
            pin(pt(s*(.651-.182*t),t,.759),n,.389,line,n=6)
    if over:
        # Narrow riveted retaining hook and a folded vertical tab reinforce the padded chin.
        p=pt(0,.256,.427)
        if cold:
            for h in [-1,1]:
                rope([p+V((u*1.324,h*1.197,.087-.141*u*u)) for u in [-1,1]],.229,line,HED,5)
                rope([p+V((h*1.324,1.197*u,-.054)) for u in [-1,1]],.229,line,HED,5)
            ribbon([p+Y*v for v in span(5,-1.926,2.031)],.626,c,HED,Z,.373)
            pin(p+Z*.379,Z,.474,line,n=6)
        else:
            gemcut(p,Z,1.41,patina(cloth,.77),1.14,6,seat=bronze,simple=True)

def rearFittings(fn,levels,c,trim):
    if code in ('MW4','MK5'):return
    for s in [-1,1]:
        a=pi+s*.318
        for j in range(levels):
            path=[fn(a,t,j,.249) for t in span(7,.071,.859)]
            ribbon(path,.614,patina(c,.764),HED,radial(a),.351,trim)
            pin(fn(a,.326,j,.698),radial(a),.424,trim,n=6)
    q=fn(pi,.27,0,.413)
    if code=='MW2':
        for j in [-1,1]:
            curve=[q-X*j*.116+Y*.616,q+X*j*2.019-Y*1.111,q+X*j*2.474+Y*1.341]
            sweepHorn(curve,.379,ivory,n=8,sides=5)
    else:
        hoop(q,-Z,1.438,trim,.274,n=6,begin=pi/6,end=pi/6+TAU)
        disk(q,-Z,.926,trim,.416,6)

def rearCowl(fn,c,flap,edge):
    if code=='CR6':return
    # Wide-format viewing in game shows the hood at three-quarter back.
    def pos(u,t,lift=.18):
        side=sgn(u)
        return fn(side*(1-.036*abs(u)),t,lift)
    def fillet(points,width,dye,amount=14):
        pairs=arc([V((x,y,0)) for x,y in points],amount)
        path=[pos(u,v,.236) for u,v,_ in pairs]
        rope(path,width,dye,HED,4,look=-Z,metallic=False)
    if code=='CM1':
        # A hand-stitched constellation, asymmetric on purpose.
        line=[(-9.611,.316),(-5.224,.482),(-3.738,.439),(1.01,.581),(4.98,.371),(8.69,.495)]
        for a,b in zip(line,line[1:]):
            fillet([a,b],.091,patina(flap,1.07),6)
        for j,(x,y) in enumerate(line):
            n=radial(pi-x*.083)
            q=pos(x,y,.364)
            rosette(q,n,1.091 if j%2 else .654,flap,points=4,shape=.386,
                    jewelColor=edge if j%2 else None,ratio=1.247)
        for x,t in [(4.61,.59),(3.781,.571),(-7.82,.292),(6.55,.217),(-6.231,.693),(-2.437,.354)]:
            pin(pos(x,t,.236),radial(pi-x*.087),.267,flap,n=5)
    if code=='CM3':
        goldLeaf=tone('9ab154')
        for s in [-1,1]:
            spline=[(.241*s,.26),(1.326*s,.443),(9.379*s,.349),(11.68*s,.667)]
            fillet(spline,.163,edge)
            pairs=arc([V((x,y,0)) for x,y in spline],18)
            for i in range(7):
                x,y,_=pairs[2+i*2]
                k=(-1)**i
                q=pos(x,y,.234)
                m=pos(x+s*(.329+1.131*(k>0)),y+k*.046,.563)
                r=pos(x+s*(2.371-.739*(k>0)),y+.046+k*.083,.314)
                leaf(q,m,r,.651,goldLeaf,HED,radial(pi-x*.093),edge,.33,5)
        gemcut(pos(0,.307,.494),-Z,1.471,jewel,1.366,4,seat=edge)
    if code in ('CM4','CR4'):
        near=code=='CR4'
        rim=patina(edge,.741)
        mid=.489 if near else .437
        for s in [-1,1]:
            fillet([(.03*s,mid+.126),(s*4.716,mid),(s*.03,mid-.154)],.186,rim)
            for i in range(3):
                if near:
                    t=mid-.023-i*.073
                    positions=[(s*2.114,t),(s*5.691,t+.049),(s*9.643,t+.051),(s*(13.547-i*1.109),t+.167)]
                else:
                    t=mid+.098-i*.066
                    positions=[(s*2.67,t),(s*4.048,t-.062),(s*7.91,t+.047),(s*(9.678-i*1.243),t+.093)]
                fillet(positions,lambda t:.069+.149*sin(pi*t),rim)
                x,y=positions[-1]
                pin(pos(x,y,.311),radial(pi-x*.089),.311 if near else .436,edge,n=6)
            if near:continue
            fillet([(.247*s,.59),(s*3.636,.753),(s*.129,.843)],.129,rim)
        gemcut(pos(0,mid,.398),-Z,1.367 if near else 1.842,jewel,1.471,4,seat=edge)
        if not near:
            for j in range(3):
                gemcut(pos(0,mid+.245+j*.056,.334),-Z,.567-.133*j,edge,1.423,4,seat=rim,simple=True)
    if code=='CM5':
        p=pos(0,.392,.612)
        crescent(p,-Z,3.423,edge,HED,angle=-.231)
        rosette(p-Z*.621+Y*.119,-Z,1.314,pearl,points=4,shape=.362,jewelColor=jewel)
        for s in [-1,1]:
            fillet([(.661*s,.562),(3.114*s,.434),(7.433*s,.392),(12.81*s,.61)],.099,edge)
            for j,(u,t) in enumerate([(4.431,.471),(7.823,.334),(9.861,.492),(10.283,.431),(3.16,.226)]):
                rosette(pos(s*u,t,.273),radial(pi-s*u*.09),.863 if j%2==0 else .538,
                        edge if not j%2 else pearl,points=4,shape=.347,ratio=1.127)
    if code=='CR1':
        fillet([(-.251,.326),(.138,.41),(-.018,.562)],.134,patina(flap,.69))
        for s in [1,-1]:
            for j in range(3):
                k=.306+.069*j
                a=pos(s*.072,k,.24);b=pos(s*(1.311-.281*j),k+.041,.611)
                h=pos(s*(2.046-.426*j),k+.13,.26)
                leaf(a,b,h,.518,patina(edge,.791),HED,-Z,flap,.331,n=5)
        pin(pos(0,.259,.423),-Z,.573,edge,n=6)
    if code=='CR3':
        for s in [-1,1]:
            for j in range(2):
                t=.203+.061*j
                fillet([(.186*s,t),(5.871*s,t+.096),(8.383*s,t+.123),(12.43*s,t+.223)],.153,edge)
            # Fletching on the side, clear of the point of the hood.
            fillet([(14.372*s,.24),(13.984*s,.351),(12.224*s,.677)],.121,edge)
            for i in range(4):
                a=(14.033-.311*i)*s;h=.283+.069*i
                leaf(pos(a,h,.196),pos(a-1.63*s,h+.061,.46),
                     pos(a-3.54*s,h+.103,.18),.543,patina(edge,.821),HED,radial(pi-a*.091),None,.243,n=5)
    if code=='CR5':
        q=pos(0,.473,.49)
        for s in [-1,1]:
            for j in range(5):
                t=.476-.029*j
                u=(10.474-1.231*j)*s
                p=pos(u,t+.131-j*.031,.197)
                b=pos(.487*u,t+.036-j*.017,.814)
                leaf(pos(.59*s,t,.267),b,p,.712,edge,HED,radial(pi-.053*u),patina(flap,.66),.319,6)
        gemcut(q,-Z,1.371,jewel,1.297,4,seat=edge)
