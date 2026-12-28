"""袖口与护腕。袖管折痕沿着手肘内弯，前臂上的护甲与下臂整体转动。"""
def armRadius(x):
    return curve([(ROOT-5.33,4.276),(ROOT,6.479),(ROOT+3.7,6.976),(ROOT+7.4,6.554),
        (ELBOW-9.06,5.691),(ELBOW-6.08,5.629),(ELBOW-3.03,5.537),(ELBOW,4.847),
        (ELBOW+3.46,5.039),(ELBOW+6.517,5.141),(WRIST-9,4.337),(WRIST-4.81,3.71),
        (WRIST,3.386),(WRIST+3.463,3.207)],x)[0]*(1. if F else 1.173)
class Sleeve:
    def __init__(self,s):
        self.s=s
        self.name='hands'+choose(s).upper()
        self.scale=1. if F else 1.129
        self.fiber=role=='M'
        self.away=X*s
        self.glove=glovePaint()
        self.title='lowerarm_'+choose(s)
        self.tall=code in ('CW6','CK6','MW3','MK1','MK7','CM4','CM6','MM5','CR3','MR7') or role=='R' and s<0
        self.short=code in ('CM1','CM5','MM1','MM3','MM6') or code in ('CR4','CR2','CR5') and s>0
        self.angle=.817 if role=='R' and s>0 else .673 if heavy else .77
        cut=4.143 if self.tall else 5.999 if not self.short else 9.996
        self.start=ELBOW+cut
        self.end=WRIST-1.944 if heavy else WRIST-.529
        self.crease=7 if role=='K' else 9 if role=='R' else 11 if role=='M' else 8
    def n(self,t,rise=0):
        return V((self.s*rise,sin(t),cos(t))).normalized()
    def center(self,x):
        z=curve([(ROOT,ARMZ),(ELBOW,FOREZ),(WRIST,WRISTZ)],x)[0]
        return V((self.s*x,ARMY-.309,z))
    def base(self,t,x,d=0):
        width=armRadius(x)
        proj=sin(t);sc=cos(t)
        flare=.733*bell(x-ROOT-11.881,7.944) if self.fiber else 0
        fold=sin(self.crease*t+.227*x+.49*sin(t*3.96))
        crimp=cos((x-ELBOW)*1.636-1.383*sc)*(.323-.133*proj)*bell(x-ELBOW,6.234)
        width+=d+flare+(.251 if self.fiber else .09)*fold
        return self.center(x)+V((0,.931*proj*(width+crimp),sc*(width+crimp*.89)))
    def upper(self):
        s=self.s
        # The lining continues to the hand even if the bracer is cut high.
        heights=[ROOT-5.331,ROOT-1,ROOT+2.1,ROOT+4.79,ROOT+7.31,ELBOW-11.794,ELBOW-9.883,
            ELBOW-8.46,ELBOW-7.37,ELBOW-5.691,ELBOW-4.434,ELBOW-3.464,ELBOW-2.207,ELBOW-1.36,
            ELBOW-.211,ELBOW+.721,ELBOW+2.283,ELBOW+3.743,ELBOW+5.819,ELBOW+7.24,ELBOW+9.912,WRIST-8.036,WRIST-4.21,WRIST+.689]
        cc=cloth if code not in ('CW2','MW1','MR2','MM1','MK7','CK5','CK1','CK2','CM3','CW4','MR6') else self.glove
        if code in ('CK2','MK3','CW3'):cc=base
        if code in ('MM6','CM1','MK6','CM2'):cc=ivory if code!='CM2' else base
        def shade(t,x):
            phase=sin(self.crease*t+.227*x+.49*sin(t*3.96))
            f=cos((x-ELBOW)*1.636-1.383*cos(t))*bell(x-ELBOW,6.439)
            val=.812+.119*phase+.056*sin(4*t)+.116*f+.061*cos(3.991*t+.471*x)
            if x>ELBOW+5:val-=.119
            return patina(cc,val)
        grating(span(20,0,TAU),heights,self.base,shade,arm,True,s>0,cap=True,finish='weave')
        h=ELBOW-(6.219 if not self.fiber else 5.47)
        def seam(t,u):
            y=h+.94*cos(3*t+.573)+u*.877
            return self.base(t,y,.323+.291*cos(u*pi*.5))
        grating(span(16,0,TAU),[-1,-.69,0,.79,1],seam,lambda t,u:patina(metal if abs(u)>.61 else self.glove,.73+.271*sin(t*3)+.179*cos(u*4)),arm,True,s>0)
        if heavy:
            for j in range(2):
                x=ELBOW+(.681 if j else -2.041)
                path=[self.base(t,x+.613*cos(2*t),.193) for t in span(12,-.667,3.427)]
                ribbon(path,.594,patina(base,.661),arm,lambda u:self.n(4.094*u-.667),.417,metal if j==0 else None)
            c=self.base(1.87,ELBOW,.336)
            n=self.n(1.87);p=self.away
            v=V((0,cos(1.87),-sin(1.87)))
            points=[c+p*x+v*y-n*.681*abs(y/4.119) for x,y in [(-4.62,0),(-2.241,3.372),(.117,4.471),(2.883,2.41),(3.934,0),(2.091,-3.573),(-1.821,-4.176)]]
            bevelPoly(points,n,base,1.616,arm,metal,.148,1.026,True)
            pin(c+n*2.614,n,1.146,metal,arm,n=8)
        elif role=='R':
            for j in [1,-1]:
                path=[self.base(t,ELBOW+1.513*j+1.461*sin(t+.62),.143) for t in span(14,0,TAU)]
                rope(path,(.691,.263),self.glove,arm,6,closed=True,look=lambda t:self.n(TAU*t))
            q=self.base(.471,ELBOW-1.143,.419)
            pin(q,self.n(.47),.847,metal,arm,n=6)
        if self.fiber:self.fold()
    def fold(self):
        # Bell sleeve with a rolled inner face and denser cloth at the gathers.
        e=self.away
        start=ROOT+5.39;end=ELBOW+(7.793 if self.short else 4.227)
        num=10 if MIL else 8
        def at(t,u,d=0):
            flutter=sin(t*num-1.44*u)
            fall=1.079*(1-sin(t))+.68*flutter
            y=lerp(start,end+fall,u)
            radius=(.491+u*(.781+.971*fall)+1.231*bell(u-.614,.211))
            return self.base(t,y,d+radius+.317*u*flutter)
        dye=cloth if code in ('CM1','CM4','CM6','MM2','MM5','MM7') else base
        def tint(t,u):
            k=.879+.139*sin(t*num-1.44*u)+.066*cos(5*t+.26*u)-.16*bell(u-.839,.073)
            return patina(dye,k)
        us=span(26,0,TAU)
        grating(us,[.01,.26,.457,.61,.702,.814,.908,.951,1],at,tint,arm,True,self.s>0,finish='arm')
        for u in [.907,1.]:rope([at(t,u,.061) for t in us],.139 if u<1 else .329,metal,arm,5,look=e,closed=True)
        grating(us,[0,.126,.56,1],lambda t,u:at(t,1.-.329*u,-u**.66*2.37),lambda t,u:patina(dye,.683-.273*u),arm,True,self.s<0)
    def guard(self,t,u,d=0):
        # t is a signed angle relative to the back of the vambrace.
        a=self.angle+t
        k=(cos(t)+1)*.5
        scale=self.scale
        up,lo=0,0
        if code in ('CK4','CM4','MW7','MW3','CW6','MM4','CR6'):
            up=(1.36-2.59*k**4-.826*cos(6*t))
            lo=1.361*k**8+.71*cos(4*t)
        elif code in ('MK7','MR7','MK3','CM6','MM7'):
            up=-1.461*k**4-.871*cos(4*t)
            lo=.937*cos(5*t)
        elif role=='M':
            up=.867*cos(3*t)
            lo=1.441*cos(5*t+.16)
        elif role=='R':up=2.328*sin(a)
        x=lerp(self.start+up,self.end+lo,u)
        width=armRadius(x)
        wide=(1-u)**2
        flared=.861 if self.tall else .419 if role=='R' else 1.264
        if code in ('MK7','MK3','MR7','CM6','MM5','MM7'):flared=1.841
        thickness=.646 if heavy else (.718 if self.fiber else .404)
        groove=.153*cos((8 if heavy else 6)*t)*(1-u*.537)
        rise=(groove+thickness+.316*k+flared*wide)
        return self.center(x)+V((0,(width*.97+rise+d)*sin(a),(width+rise+d)*cos(a)))
    def bracer(self):
        w=self.title
        e=self.away
        C=self.guard
        # Place the hand-painted panel opposite the two return seams. The
        # underside has a separate color, so a crest is never duplicated.
        rows=[0,.044,.104,.217,.346,.517,.684,.794,.916,.969,1]
        def at(a,t,i,j):return C(a,t)
        def paint(a,u,k,uv):
            if abs(a)>pi*.52:
                shade=.761+.219*sin(4*a)+.063*cos(7*u)
                return patina(self.glove,shade)
            return 0,[sheet(self.name,.5+self.s*.477*sin(q*.964),lerp(.061,.396,t),.072) for q,t in uv]
        tube(rows,20,at,w,paint,None,True,self.s>0,True,(-pi,pi))
        us=span(20,-pi,pi)
        for i in [-1,1]:
            q=i*pi*.5
            rope([C(q,t,.098) for t in rows],.219 if heavy else .159,metal,w,5,look=self.n(self.angle+q))
            path=[C(q+.289*i,t,.134) for t in rows]
            ribbon(path,.646,base,w,self.n(self.angle+q+.241*i),.281)
        for j in [0,1]:
            sign=1 if not j else -1
            def rim(t,v):
                k=([0,.423,.564,.584,.427,.116,-.157,-1.227] if j==0 else [0,.34,.47,.41,.361,.293,-.14,-.876])[v]
                return C(t,j+sign*[.091,.081,.061,.027,.011,-.017,-.036,-.017][v],k)
            def dye(t,v):
                colors=metal if v not in (3,4) or heavy else self.glove
                return patina(colors,[.43,.81,1.29,1.087,1.213,.73,.54,.389][v]+.166*cos(t*3.77))
            grating(us,list(range(8)),rim,dye,w,True,self.s<0 if j==0 else self.s>0)
        if heavy or code in ('MR3','CR5','MR5'):
            for t in [-1.32,1.32]:
                for u in [.163,.847]:pin(C(t,u,.166),self.n(self.angle+t),.49,metal,w,n=6)
        if code in ('CW5','MW5','MW4','CR1','CR4','CR5','CR6','MR1','MR3','MR4','CM1','CM3','MM1','MM2','MM4'):
            path=[C(pi-.953+1.906*t,.44,.336) for t in span(9)]
            ribbon(path,.937,self.glove,w,self.n(self.angle+pi),.561,metal)
        if code in ('CK4','CK5','MK5','MW2','MW5','MR7','MM5','MM7','MK6','MK7','MK2') or self.tall:
            path=[C(t,.783,.271) for t in us]
            rope(path,(.571,.336),metal,w,6,look=lambda t:self.n(self.angle+TAU*t-pi),closed=True)
    def emblems(self):
        C=self.guard;w=self.title
        n=self.n(self.angle);p=C(0,.374,.497);e=self.away
        def look(t):return self.n(self.angle+t)
        edge=metal
        if code in ('MK1','MK7','CK3','CW4','MR7'):
            for t in [-1.066,-.54,0,.54,1.066]:
                a=t*(1.136 if code=='MK7' else 1)
                q=[C(a,.071+.644*v,.181) for v in span(7)]
                ribbon(q,lambda t:.413-.287*t,metal,w,look(a),.441)
            q=C(0,.718,.497)
            if code in ('MK7','MR7','CW4'):
                gemcut(q,n,1.339,jewel,1.389,4 if code!='MR7' else 8,w,edge,up=e,simple=True)
        if code in ('CR4','MW4','CM1') and (self.s<0 or code=='MW4'):
            for i in range(4):
                for t in [-.526,.526]:
                    p=C(t,.157+i*.211,.319)
                    pin(p,look(t),.486,edge,w,6)
                if i==3:break
                for s1 in [-1,1]:
                    path=[C(s1*.526*(2*v-1),.157+(i+v)*.211,.487+s1*.141) for v in span(6)]
                    rope(path,.193,metal,w,5)
        if code in ('CW1','CW2','MW1','CR1','CR2','MR2','MR4','MR6','MK4') or code in ('CR4','CR5') and self.s>0:
            for j,u in enumerate([.284,.739] if code in ('CR4','CR5','CW1') else [.643]):
                path=[C(t,u,.346) for t in span(19,-pi,pi)]
                ribbon(path,1.114 if not j else .774,cloth if role!='R' else self.glove,w,lambda t:look(-pi+TAU*t),.649,edge)
                t=1.136-.161*j
                pin(C(t,u,.927),look(t),.716,metal,w,6)
                if code in ('CR4','CR5','MR4','CW1'):
                    p=C(-.487,u,1.071)
                    v=V((0,cos(self.angle-.487),-sin(self.angle-.487)))
                    path=[p+e*x*1.114+v*y*1.377 for x,y in [(-1,-.71),(-.69,-1),(.71,-1),(1,-.71),(1,.71),(.71,1),(-.71,1),(-1,.71)]]
                    rope(path,.249,edge,w,5,closed=True)
                    rope([p-v*1.31,p+v*.266+look(-.487)*.361],.207,edge,w,5)
        if code in ('CW6','CK6','MW3','CK4','MW7','MK3','CR6','MR3','CM4','CR3'):
            for j in range(3):
                u=.151+j*.236
                c=base if code not in ('CK6','CK4','CR3') else cloth
                path=[C(t,u+.191*cos(t*2.31),.231) for t in span(11,-1.31,1.31)]
                ribbon(path,lambda t:.131+.527*sin(t*pi),c,w,lambda t:look(2.62*t-1.31),.584,metal)
        if code in ('CW3','CM2'):
            for j in range(11):
                t=-1.496+.327*j
                p=C(t,.044,.074)
                q=p+look(t)*2.96
                tip=p+e*(3.127+1.31*cos(j*2.746))+look(t)*1.541
                leaf(p-e*.91,q,tip,1.477,ivory if code=='CW3' else pearl,w,look(t),n=4)
        if code in ('MW3','CR6','CW6','CK6','CM3','CR5') and not (code=='CR5' and self.s>0):
            for j in range(3):
                t=.527+.429*j
                q=C(t,.744-.186*j,.27)
                b=C(t+.191,.364-.144*j,3.173)
                h=C(t+.36,.014,1.489)-e*(3.834-1.774*j)
                if code=='CR5':h,q=q,h
                leaf(q,b,h,1.969,base if code not in ('CM3','CR5') else cloth if code=='CM3' else bone,w,look(t),metal,.814,n=7)
        p=C(0,.441,.607)
        if code in ('CW5','MK2','MW6','MM4','MK6','CK4'):
            gemcut(p,n,2.016,jewel,1.289,4 if code!='MK2' else 6,w,metal,up=e)
        if code in ('MR1','MR5'):
            disk(p,n,2.846,cloth,.81,12,w)
            arrowTarget(p+n*.716,n,1.746,w)
        if code in ('CK5','MK5','CM2','MM2','MM5','MW5','CM5','MR3'):
            rosette(p,n,3.179,metal,w,6 if code in ('CM2','MW5') else 4,.429,jewel,up=e)
        if code=='MM1':
            for i in [-1,1]:
                rope([C(t,.391-abs(t)*.19,.209) for t in span(7,0,1.346*i)],.257,cloth,w,5)
            disk(p,n,1.217,cloth,.886,8,w)
            pin(p+n*.789,n,.551,rubine,w,n=5)
        if code in ('CM3','CW5','MW7','MR6','MK4','MM7'):
            path=[C(t,.784+.041*cos(2*t),.411) for t in span(35,-pi,pi)]
            braid(path,.689,cloth if code not in ('CM3','MR6') else gold,edge,w,8)
        if code in ('MM3','CM6','MM6'):
            for i in [-1,1]:
                path=[C(i*(.563+.496*cos(6.116*v)*v),.46+.331*v*sin(6.114*v),.409) for v in span(13,.136,1)]
                ribbon(path,.321,metal,w,look(i*.462),.354)
    def make(self):
        self.upper()
        self.bracer()
        self.emblems()
        cuffStamp(self)
        handcraft(self.s)
def gauntlets():
    use('hands')
    for s in [-1,1]:Sleeve(s).make()
