"""肩托。主甲贴合锁骨，活动下札随各自的上臂转动，徽饰、梁托、盘保持刚性。"""
def signpost(s,a,t=0):
    return V((s*sin(a),t,cos(a))).normalized()
def raisedWeave(p,n,r,c,w,bar=None):
    e,f,g=frame(n)
    if bar is None:bar=metal
    disk(p,n,r*1.086,bar,r*.305,8,w,angle=pi/2)
    disk(p+g*r*.28,n,r*.884,c,r*.139,8,w,angle=pi/2)
    pin(p+g*r*.47,g,r*.52,bar,w,7)
def mitre(p,e,f,r,c,w):
    p=V(p);e=V(e);f=V(f)
    for side in [1,-1]:
        path=arc([p+e*side*r,p+e*side*r*.41+f*r*.61,p+f*r*.83],6)
        ribbon(path,r*.093,c,w,e.cross(f),r*.085)
def tinyBalance(p,n,r,trim,w):
    e,f,g=frame(n)
    rope([p-f*r*.91,p+f*r*.83],.069*r,trim,w,6,look=g)
    rope([p+e*x*r+f*r*(.31+.1*x*x) for x in span(8,-.79,.79)],r*.066,trim,w,6,look=g)
    rosette(p+f*r*.75+g*.11,g,.277*r,trim,w,points=4,shape=.69,jewelColor=jewel)
    for s in [-1,1]:
        ctr=p+e*r*.639*s-f*r*.246
        rope([ctr-e*.321*r,ctr+f*.61*r,ctr+e*.321*r],r*.042,trim,w,5,look=g)
        pin(ctr+f*.61*r,g,r*.104,trim,w,n=5)
        dish=[ctr+e*r*.379*t+f*r*(.16*t*t-.182) for t in span(7,-1,1)]
        ribbon(dish,lambda t:r*(.033+.048*sin(pi*t)),trim,w,g,.246)
    rope([p+e*.3*r-f*.756*r,p-f*.531*r,p-e*.3*r-f*.756*r],r*.074,trim,w,5)
def weltArch(path,normal,c,border,w,width=.49,h=.31):
    ribbon(path,lambda t:width*(1.-.26*cos(t*TAU)),c,w,normal,h,border)
def hemBells(path,n,r,c,trim,w,threads=5):
    for i,p in enumerate(path):
        f=i/(len(path)-1)
        d=n(f) if callable(n) else n
        h=r*(.72+.31*sin(f*pi))
        pin(p,d,r*.142,trim,w,n=5)
        q=p+V(d)*h*.254-Y*h
        rope([p,p.lerp(q,.19)+d*.06*h,p.lerp(q,.46)+d*.097*h,q],
             [h*.057,h*.146,h*.135,h*.269],c if not i%2 else patina(c,.89),w,7,look=d,metallic=False)
        rope([q+Y*h*.109,q],h*.273,trim,w,7)
def inner(pts,reverse=False):
    return pts[::-1] if reverse else pts
class Shoulder:
    def __init__(self,s):
        self.s=s;self.side=choose(s)
        self.heavy=role in ('K','W')
        self.mode=S['pad']
        self.count=S['layers']
        self.dress=self.mode in ('halo','disk','orb','bell','lantern','arch','fan','chevron','epaulette')
        self.fabric=role=='M' or self.mode in ('leaf','petal','braid','fringe','fur')
        self.square=self.mode in ('tower','slab','blade','epaulette','chevron')
        self.scl=(1 if F else 1.118)*(.914 if role=='R' else .939 if role=='M' else 1.)
        self.big=1. if self.mode in ('tower','wing','halo','fang','blade','arch') else .68 if self.mode in ('thorn','petal','disk') else 0.
        self.rx=(10.36+.61*self.big)*self.scl
        self.rz=(11.27+.91*self.big)*self.scl
        self.x=ROOT+4.03+self.scl*1.81
        self.y=ARMY+.63+(.446 if not F else 0)
        self.z=ARMZ+.66
        self.high=11.38*self.scl+self.big*1.12
        if self.mode in ("feather","leaf","cowl","fringe","braid","fan","fin","petal","orb","lantern"):self.high*=.817
        if self.mode in ("arch","thorn","blade"):self.high*=1.068
        if self.mode=="round":self.high*=.851
        self.wave=.83 if self.fabric else .23 if self.mode not in ('halo','dome','round') else .09
        self.pwr=.634 if self.square else .856 if self.heavy else .958
        self.sideAxis=X*s
        self.follow(.086 if self.dress else .151)
    def follow(self,t):
        # Bake the design pose into the bind coordinates. Weights are constant on
        # each rigid element. The ratio only changes between sliding elements.
        self.w=mixweights('clavicle_'+self.side,'upperarm_'+self.side,t)
        theta=-self.s*radians(76.8)
        a=1-t+t*cos(theta);b=t*sin(theta);k=1/(a*a+b*b)
        root=V((self.s*ROOT,ARMY,ARMZ))
        def bind(p):
            v=p-root
            return root+V(((a*v.x+b*v.y)*k,(-b*v.x+a*v.y)*k,v.z))
        B.localToBind=bind
    def point(self,x,y,z):
        return V((self.s*(self.x+x),self.y+y,self.z+z))
    def n(self,a,t=0):
        return signpost(self.s,a,t)
    def at(self,a,t,d=0):
        sa=sin(a);ca=cos(a);side=powc(sa,self.pwr);front=powc(ca,self.pwr)
        y=self.high*t
        if self.square:
            rm=curve([(0,1),(.09,1.007),(.29,.981),(.61,.91),(.831,.82),(.937,.71),(.977,.62),(1,.17)],t)[0]
        elif self.mode in ('cowl','fringe','feather','fang','facet','leaf','fin'):
            rm=(1.-.97*t**1.41)**.58
        else:rm=sqrt(max(.008,1-t*t*.997))
        ridge=1+.057*bell(t-.79,.212) if self.mode=='halo' else 1
        style=self.mode
        if style in ('fan','petal','braid','facet','fur','fin','fringe','chevron'):
            y+=(.96 if style in ('petal','braid','fringe') else .66)*cos(9*a)*(1-t)**2.16
        lip=-1.17-1.69*sa
        if style in ('halo','arch','dome','round','fang','thorn','chevron','slab'):
            lip-=1.64*abs(cos(a-.324))**12
        if style=='halo':lip+=.81*sin(a*3)**2
        y+=lip*(1-t)**1.67
        if style=='halo':y+=.57*t
        ridge*=1.+self.wave*.051*cos(9*a+.87*t)*(1-.31*t)
        q=rm*ridge
        x=side*(self.rx*q+d)
        if style=="fin":x+=t*t*4.33
        if style in ("feather","leaf","fang","facet","wing"):x+=max(0,sa)**2*(2.3+2.21*t)
        if style in ("halo","arch","wing","fang"):y+=.94*max(0,sa)**2*(1-t)+.32*t**3
        if style=="dome":x-=t*t*1.316
        return self.point(x,y+t*.53*d,front*(self.rz*q+d))
    def plate(self,c=None,edge=None):
        c=c or base;edge=edge or metal
        m=self.mode
        if code=='CK5':c=gold
        if code=='CW1':c=tone('ae632f')
        if code=='CW4':c=tone('463337')
        if code=='CW2':c=tone('7686a4')
        if code=='MM3':c=tone('334784')
        if code in ('MW4','MR2','MK3','CM6'):c=patina(base,.89)
        n=self.s
        def color(a,t):
            mod=.053*cos(12*a-1.96*t)+.112*sin(6*a+2.66*t)+.083*cos(a*2)+.119*bell(t-.54,.21)
            if self.fabric:mod=.142*sin(9*a+.91*t)+.091*cos(5*a+t*2.08)
            if m=='halo':mod+=.153*cos(8*a-.56*t)
            if t<.086:return patina(edge,.51+7*t)
            return enamel(c,t,a,mod-.241*bell(t-.119,.073))
        us=span(28,0,TAU)
        ts=[0,.037,.079,.128,.238,.369,.52,.667,.781,.86,.922,.963,.989,1]
        upper=grating(us,ts,lambda a,t:self.at(a,t),color,self.w,True,n<0,False,False,finish='plate')
        def inside(a,t):
            return self.at(a,.044*t,-.91*t)-Y*.14*t
        grating(us,[0,.69,1],inside,lambda a,t:patina(edge,.86-.53*t),self.w,True,n>0)
        # Curved lip under the shoulder pad, closed at the top.
        grating(us,[0,.34,.81,1],lambda a,t:self.at(a,t*.876+.044,-.91-1.27*t),
            lambda a,t:patina(cloth,.29+.19*t),self.w,True,n>0,cap=False)
        center=B.pt(self.at(0,1).lerp(self.at(pi,1),.5)+Y*.17,self.w)
        for j in range(28):
            a=j*TAU/28
            ids=[upper[-1][j],upper[-1][(j+1)%28]]
            B.face([*ids,center],patina(c,.98+.11*cos(7*a)),False,n<0)
        for t,r in [(0,.4),(.11,.169)]:
            rope([self.at(a,t,.081) for a in us],r,edge,self.w,6 if not t else 4,look=Y,closed=True)
        for i in range(7 if self.square else 5):
            a=(i+.419)*pi/(6.33 if self.square else 4.56)
            if i==0 and not self.square:continue
            pin(self.at(a,.187,.185),self.n(a,.21),.463,edge,self.w,n=6)
        if not self.fabric and m not in ('tower','disk','bell'):
            for a in [.889,2.234,3.92,5.449]:
                path=[self.at(a,t,.144) for t in span(9,.133,.973)]
                ribbon(path,lambda t:.18+.141*sin(t*pi),edge,self.w,lambda t:self.n(a,t*t*3.43),.21)
        if self.square:
            rope([self.at(a,.86,.129) for a in us],.29,edge,self.w,5,look=Y,closed=True)
    def scale(self,j,colour=None,lobes=0,depth=0):
        # Lower lames rotate on the arm as one, independently of the upper shell.
        color=colour or (base if j==1 else patina(base,.87))
        heavy=self.heavy
        r=(9.26-.681*(j-1)+depth)*self.scl
        h=7.36 if self.heavy else 6.867
        low=self.y-2.84-j*(4.68 if heavy else 4.389)
        square=.816 if self.square else .96
        gap=.4 if not self.fabric else .173
        p0=self.n
        def fn(a,t,d=0):
            u=sin(a)
            lip=1.17*max(0,u)**2-1.04*abs(cos(a))**4
            if lobes:
                lip+=1.31*cos(a*lobes)
            if self.mode in ('slab','tower','halo','chevron'):
                lip+=2.04*abs(cos(2*a-.55))**6
            y=low+t*h-(1-t)**1.61*lip
            center=ROOT+(ARMY-y)*.23+.81
            k=r+d+1.27*(1-t)**2-.46*t
            x=center+powc(u,square)*k
            return V((x*self.s,y,self.z+(k+.41)*powc(cos(a),square)))
        ts=[0,.056,.121,.216,.47,.771,1]
        us=span(19,-gap,pi+gap)
        grating(us,ts,lambda a,t:fn(a,t),lambda a,t:enamel(color,t,a,.136*cos(8*a)+.097*cos(a*5)-.47*t**2),self.w,rev=self.s<0,finish='plate')
        for t in [0,.18] if not self.fabric else [0]:
            rope([fn(a,t,.081) for a in us],.338 if not t else .136,metal,self.w,5)
        for a in [us[0],us[-1]]:
            rope([fn(a,t) for t in ts],.271,metal,self.w,5)
        for a in [.086,pi-.086]:
            pin(fn(a,.289,.129),p0(a),.49,metal,self.w,n=5)
        if heavy and self.count>2:
            path=[fn(.573,t,.176) for t in ts]
            ribbon(path,.816,cloth,self.w,self.n(.573),.25,metal)
            pin(path[4]+self.n(.573)*.341,self.n(.573),.591,metal,self.w,n=5)
        return fn
    def lower(self):
        self.follow(1.)
        if self.count<=1:return
        lobes=9 if self.mode in ('petal','braid','fringe') else 0
        for j in range(self.count-1,0,-1):
            c=(cloth if j==2 and self.mode in ('halo','feather','leaf','round','arch','epaulette','fringe') else base)
            if self.mode in ('wing','dome') and j==2:c=patina(base,.93)
            if code=="CW1":c=tone("c57831")
            final=self.scale(j,c,lobes)
    def armourBinding(self):
        if self.count<2 or self.mode in ('leaf','braid','cowl','halo','bell','lantern','orb','petal','arch','feather','fringe'):return
        pos=self.at(1.49,.52,.413)
        n=self.n(1.47,.37);e,f,g=frame(n)
        if self.mode in ('tower','slab','chevron'):
            q=self.at(1.53,.36,1.144)
            n=self.n(1.53,.21)
            pts=[q+e*u*3.86+f*t*3.917-n*(.219*abs(u)) for u,t in [(-1,.86),(.0,1.06),(1,.86),(.894,-.284),(0,-1.16),(-.894,-.284)]]
            bevelPoly(pts,n,cloth,.471,self.w,edge=metal)
            raisedWeave(q+n*.413,n,1.69,base,self.w,metal)
        elif self.mode!='disk':
            raisedWeave(pos,n,1.917,cloth,self.w,metal)
    def make(self):
        self.plate()
        crestTrim(self)
        if code in ("CW4","CW2","CK3","CK2","MK1","MR1"):self.armourBinding()
        if code=='MK7':justiceScale(self)
        elif code[:2]=='CK':orderArms(self)
        elif code[:2]=='CW':warriorArms(self)
        elif code[:2]=='MW':westernArms(self)
        elif code[:2]=='MK':royalArms(self)
        elif role=='M':mageArms(self)
        elif role=='R':lightArms(self)
        if role!='M' and code not in ('CR1','CR4','CR5','CR6','MR2','MR3','MR6','MR7'):self.lower()
        if code in ('CW1','CW6','CK1','MK2','MW1','MW5'):armBuckle(self)
        B.localToBind=None
def shoulders():
    use('shoulders')
    for s in [-1,1]:Shoulder(s).make()
def justiceScale(a):
    s=a.s;w=a.w;gild=tone('ecac4f');hot=tone('faaf30');c=tone('22172b')
    p=a.at(.137,.418,.51)
    n=a.n(.137,.253)
    # Individually chased scales on both faces of the black enamel, with an aureole.
    for r in [1,-1]:
        n=V((s*.16,.339,r)).normalized()
        p=a.at(.161 if r==1 else pi-.161,.422,.61)
        disk(p,n,5.096,c,.877,14,w,aspect=.996)
        hoop(p+n*.7,n,4.77,gild,.223,w,n=16)
        tinyBalance(p+n*.996,n,4.439,hot,w)
    # A suspended three-chain pan with turned inner and outer lips.
    point=a.point(a.rx+5.79,11.89,1.39)
    pad=a.at(1.491,.711,.56)
    path=arc([a.point(1.31,10.97,1.16),pad+Y*3.26,point+V((-s*2.03,-.54,0)),point],11)
    ribbon(path,lambda t:.61+.68*sin(t*pi),gild,w,Z,.66,bronze)
    path2=arc([a.at(1.516,.413,-.98),pad+V((s*1.11,-1.,.116)),point-Y*.13],9)
    raisedWeave(a.at(1.516,.41,.27),a.n(1.516,.41),1.51,c,w,gild)
    ribbon(path2,lambda t:.19+.51*sin(t*pi),hot,w,Z,.451)
    gemcut(point+Z*.132,Z,1.88,jewel,1.24,4,w,gild)
    rosette(point-Z*.66,-Z,1.91,gold,w,points=4,shape=.56,jewelColor=jewel)
    p=point-Y*2.02
    hoop(p,Z,1.03,gild,.23,w,aspect=1.12,n=11)
    center=p-Y*10.37
    for i in range(3):
        phi=i*TAU/3+pi/3
        q=center+radial(phi)*4.09+Y*.26
        path=arc([p-Y*.74,p.lerp(q,.5)+radial(phi)*.29,q],6)
        if i!=0:links(path,.135,gold,w,True)
        else:rope(path,.176,gild,w,5)
        pin(q,radial(phi,.636),.539,gild,w,n=6)
    # Build the whole bowl and foot in the same local space as the beam.
    rows=[(.06,-2.23,.37),(.63,-1.89,.74),(.873,-1.21,.941),(1.031,-.16,1.12),(1.04,.16,1.36),
          (.96,.33,1.),(.917,.11,.63),(.67,-.63,.86),(.31,-.98,.93),(.036,-1.19,1.24)]
    def at(t,k):
        r,y,_=rows[k]
        return center+Y*y+radial(t)*4.29*r
    grating(span(20,0,TAU),list(range(10)),at,lambda t,i:patina(hot,rows[i][2]+.141*cos(6*t+.12*i)),w,True,cap=True)
    hoop(center-Y*.46,Y,4.18,bronze,.211,w,n=20)
    pin(center-Y*2.27,-Y,.89,metal,w,n=8)
    for i in range(11):
        phi=.287+.251*i
        p=a.at(phi,.043,.24)
        q=p-Y*(5.11+1.43*sin(phi))+radial(phi*s)*2.57
        r=radial(s*phi)
        ribbon(arc([p,p.lerp(q,.41)+r*1.21,q],6),1.693 if i else 1.813,hot if i%2 else gold,w,r,.411,gild)
