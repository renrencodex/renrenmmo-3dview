"""靴楦与鞋底。跟高来自版型表，脚趾、脚掌和踝口按角色原骨架弯折。"""
def bootTint():
    sole={
      'CW':('874020','382832','a0aec3','502832','30416b','8b1621'),
      'MW':('302636','5a321a','253b78','71407e','a91917','e4cb9c','331f32'),
      'CK':('9ba4b3','c1cde4','3d5495','e0ceb6','e69527','e2d4b4'),
      'MK':('4b5167','2b4842','2a4592','4b1c49','395748','decfa9','211927'),
      'CM':('293669','497cca','165046','632576','453574','a11725'),
      'MM':('392f3c','632f18','ede4d7','6c2566','281636','e0d4af','331449'),
      'CR':('884524','762f18','192a35','311934','743017','381924'),
      'MR':('513028','9a4517','263e79','462149','281d28','e7d8c5','211b2b')}
    return tone(sole[code[:2]][seq-1])
def bootTrim():
    if code in ('CK1','CK2','CK3','MK3','CM2','MM3','MR3','MW1','MW3'):return sil
    if code in ('CW4','MW4','MK4','MM4','CR4','MR4','CM4','CM5','CR3','MM1'):return metal
    return gold if code not in ('CW1','CR1','CR2','MR1','MR2') else bronze
class Last:
    def __init__(l,s):
        l.s=s;l.x=s*FOOT;l.c=bootTint();l.ed=bootTrim()
        l.H=H
        l.baseY=-.4562 if F else -.607
        l.scale=(.918 if F else 1.046)*(1.029 if heavy else .963)
        l.hard=heavy or code in ('MR4','MR5','MR7','CR6','MM3','MM4')
        l.shaftC={'CK3':tone('253360'),'CR5':tone('3d5888'),'MK5':tone('b10819'),'MM1':tone('39283a'),'CW2':tone('382d38')}.get(code,l.c)
        l.zs=[-14.446,-14.12,-13.37,-12.636,-11.132,-8.52,-6.18,-4.173,-2.293,-.293,1.518,3.502,5.663,7.233,9.413,11.308,12.646,13.714,14.44,14.984,15.265]
    def section(l,z):
        width,lift,height=curve([
          (-14.446,.23,.58,6.612),(-14.12,2.378,.379,8.318),(-13.37,3.681,.131,10.379),
          (-12.636,4.332,.036,11.264),(-11.132,4.858,0,12.626),(-8.52,5.323,0,13.3),(-6.18,5.316,0,13.82),
          (-4.173,5.099,0,13.583),(-2.293,4.827,0,12.381),(-.293,4.959,0,10.845),(1.518,5.417,0,9.667),
          (3.502,5.893,0,8.514),(5.663,6.05,0,7.413),(7.233,6.187,0,6.731),(9.413,6.028,.056,6.166),
          (11.308,5.524,.277,5.72),(12.646,4.834,.572,5.344),(13.714,3.846,.857,4.884),
          (14.44,2.79,1.003,4.442),(14.984,1.627,1.147,4.117),(15.265,.331,1.164,3.827)],z)
        t=ease(8.313,15,z)
        if role=='M' or code in ('MK4','MK6','MK7','MM4'):
            width*=1-.391*t;lift+=.537*t;height+=.536*t
        if not F:height+=.684
        if code in ('MW1','MW2','MR1','CW1','CR1'):height+=.39
        # A continuous arch with a stable contact patch under the ball.
        ground=l.baseY+l.H*(1-ease(-4.811,5.934,z))+lift
        sole=(1.217 if role=='M' else 1.673 if heavy else 1.463)+(.394 if not F else 0)
        top=height+l.H*.599*(1-ease(-6.42,6.943,z))
        if code in ('MR1','CR1','MW1'):sole+=.16
        heelway=ground+sole
        top=max(top,heelway+.467)
        p=l.s*(.741*sin(pi*line(-7.664,11.09,z))-.877*ease(6.,14.,z))
        return l.x+p,ground,heelway,top,width*l.scale,z+(.761*ease(0,14,z) if not F else 0.)
    def upper(l,a,z,d=0):
        cx,ground,sole,top,rx,zz=l.section(z)
        f=powc(sin(a),.863)
        h=powc(cos(a),.811)
        crease=.0 if l.hard else .254*sin(2.63*z+1.417*f)*bell(z-2.421,3.376)*(1-.716*abs(f))
        x=cx+l.s*(rx*(.929+.053*h)+d)*f
        y=sole-.309+h*(top-sole+.309+d+crease)
        return V((x,y,zz))
    def instep(l):
        def toneAt(a,z):
            t=sin(a)
            k=.659+.238*cos(a)+.14*sin(a*5.371+z*.076)+.073*cos(a*10-z*.562)
            k+=.154*bell(z-.83+2.39*t,1.119)+.127*bell(z-10.61,1.273)
            k-=.237*bell(z+4.119,3.133)+.149*abs(t)**3
            if l.hard:k+=.226*bell(a+.541,.184)
            cap={
                'CW1':steel,'CM1':bronze,'CM2':tone('7894c1'),'CW4':tone('9f451c'),'MW2':bronze,'MW3':sil,'MW5':gold,'MW7':bronze,
                'CK5':gold,'MK1':steel,'MK2':bronze,'MK3':steel,'MM3':tone('172852'),'MM5':gold,
                'MM7':gold,'MR1':graphite,'MR4':base,'MR5':metal,'MR6':ivory}
            h=l.c
            if code in cap and z>10.191:
                h=colorMix(h,cap[code],ease(10.192,12.641,z))
                if z>14.:k-=.077
            if l.hard and z>7.8:
                k+=.196*bell(a+.21,.176)*bell(z-11.391,2.167)
            return patina(h,min(k,1.232 if l.hard else 1.084))
        angles=span(14,-pi*.5,pi*.5)
        grid=grating(angles,l.zs,l.upper,toneAt,boot,rev=l.s>0,finish='vamp')
        for i in [0,-1]:B.face(grid[i],patina(l.c,.748),True,(l.s>0)==(i!=0))
        for z in [1.771,4.511]:
            if l.hard:break
            path=[l.upper(a,z+.453*sin(a),.047) for a in span(11,-1.173,1.281)]
            rope(path,.104,patina(l.c,.677),boot,4,metallic=False)
    def sole(l):
        ring=[(z,1) for z in l.zs]+[(z,-1) for z in reversed(l.zs)]
        rows=[(0,.812,.249),(.123,.973,.488),(.249,1,.341),(.476,1.012,.629),(.611,1,.873),(.71,1.017,1.257),
              (.887,1.011,.887),(1,.937,.561),(.998,.762,.413)]
        def pt(i,t):
            z,j=ring[i];cx,g,hi,top,rx,zz=l.section(z)
            y,scale,br=rows[t]
            return V((cx+l.s*j*rx*scale,lerp(g,hi,y),zz))
        def col(i,t):
            z,j=ring[i];ed=l.ed if l.hard else bronze
            hue=ed if t in [5,6] else tone('281c21') if t<4 else l.c
            return patina(hue,rows[t][2]+.193*cos(i*.711)-.127*sin(i*1.289))
        rings=grating(list(range(len(ring)+1)),list(range(len(rows))),pt,col,boot,True,l.s>0,finish='hide')
        # Quad strips over a concave sole prevent a fan from closing the arch.
        for t in [0,len(rows)-1]:
            ids=rings[t]
            for j in range(len(l.zs)-1):
                B.face([ids[j],ids[j+1],ids[-j-2],ids[-j-1]],tone('201920') if t==0 else l.c,False,(l.s<0)==(t==0))
        if code in ('CW1','CW4','MW1','MR1','CR1','MR3','CR5'):
            for k in [-1,1]:
                for z in [5.558,7.797,9.844,11.641,13.293]:
                    cx,g,h,_,rx,zz=l.section(z)
                    p=V((cx+l.s*k*rx*.96,g+.76,zz))
                    q=p+V((.29*k*l.s,-.621,.127))
                    ribbon([p,q],.439,tone('2f2025'),boot,X*(k*l.s),.233)
        if code in ('CW1','MW1','CR1','MR3','MR1','CW2','CR2','CR5'):
            pts=[pt(i,6) for i in range(8,len(ring)-8)]
            for p,q in zip(pts,pts[1:]):
                rope([p.lerp(q,.143),p.lerp(q,.776)],.134,ivory,boot,4)
    def heel(l):
        # Top lip meets the last at the nominal heel plane. The lower ferrule
        # is tangent to the floor for all four women's lasts and the men's last.
        profile={'W':[.87,.923,.926,.909,.911,.98,1.017,1.066],'K':[.732,.787,.783,.761,.754,.893,1.,1.056],
            'R':[.897,.942,.933,.921,.934,.997,1.043,1.061],'M':[.553,.62,.616,.436,.456,.677,.983,1.057]}[role] if F else [.898,.947,.964,.956,.991,1,1.054,1.071]
        vals=[0,.09,.167,.246,.612,.864,.963,1+.561/H]
        def pt(a,t):
            k=profile[t]*l.scale;h=vals[t];power=.56 if role!='M' or not F else .79
            return V((l.x+4.524*k*powc(sin(a),power),l.baseY+H*h,
                -9.351+4.434*k*powc(cos(a),power)+(.966*(1-h) if role=='M' and F else 0)))
        def col(a,t):
            c=ink if t==0 else l.ed if t in [2,6] else l.c
            return patina(c,[.217,.449,1.097,.783,.873,.734,1.137,.487][t]+.197*cos(a*4+.3)+.148*sin(3*a))
        grating(span(16,0,TAU),list(range(len(vals))),pt,col,boot,True,cap=tone('1c1520'),finish='hide')
        if F and role=='W':
            for j in range(6):
                a=.571+TAU*j/6
                pin(pt(a,4),radial(a),.269,l.ed,boot,n=5)
        if F and role=='M':
            q=pt(0,4)-Z*1.879
            disk(q,Y,l.scale*2.341,l.ed,.381,10,boot)
    def shaft(l,a,y,d=0):
        # Distal tibia and calf; leave an overlap for the sole and the tongue.
        rz,rx,z=curve([(7,5.123,4.507,ankZ),(10,5.387,4.941,ankZ),(13,5.562,4.876,ankZ),
           (16,5.244,4.559,ankZ-.141),(19,4.973,4.532,ankZ-.141),(23,5.097,4.851,ankZ),
           (27,5.612,5.393,-7.749),(32,6.223,6.018,-7.716),(38,6.604,6.471,-6.821),
           (43,6.581,6.526,-6.017),(48,6.332,6.274,-5.39)],y)
        if not F:rx+=.611;rz+=.631
        if code in ('MM6','MR2','MM2','CM1'):rx+=.423*ease(27,39,y);rz+=.51*ease(27,39,y)
        if heavy:rx+=.143;rz+=.196
        if role=='K':rz+=.21
        u=sin(a);v=cos(a)
        fold=.553*ease(TOP-4,TOP,y)
        if not l.hard:fold+=.239*sin(1.437*y-2.611*u)*bell(y-18,5.17)
        if code in ('MM1','MR1','MW1','CR2','CM1','MR3','MM7'):fold+=.126*abs(u)*bell(y-24,5.)
        # Keep the front of the boot outside the leggings when mixed.
        return V((l.x+l.s*(rx+d+fold)*powc(u,.909),y,z+(rz+d+fold)*powc(v,.908)))
    def norm(l,a,slope=0):return V((l.s*sin(a),slope,cos(a))).normalized()
    def stem(l):
        bottom=max(6.907,H+1.947)
        vals=sorted(set([bottom,bottom+.986,11,12.663,14.663,16.49,18.31,20.,22.,24.4,27.4]+[q for q in [29.3,31.7,34.4,37,39.7,42.,44.] if q<TOP-2.41]+[TOP-2.391,TOP-.939,TOP]))
        def dye(a,y):
            k=.753+.128*cos(a)+.062*sin(6*a+y*.316)-.199*bell(y-11,4.91)
            k+=.166*bell(a-.749,.397)+.133*bell(a+2.471,.211)
            if l.hard:k+=.247*bell(a+.731+.114*sin(y*.23),.216)+.119*sin(4.911*a)
            if not l.hard:k+=.111*sin(y*1.436-2.17*sin(a))*bell(y-17.,5.674)
            k-=.073*bell(abs(a)-1.544,.176)+.146*bell(y-TOP,3.126)
            if role=='M':k+=.153*sin(a*3.194-y*.271)
            return patina(l.shaftC,min(k,1.117))
        def at(a,v):
            if v<bottom:return l.shaft(a,bottom,-1.179)-Y*1.05
            return l.shaft(a,v)
        grating(span(20,-pi,pi),[bottom-1.05]+vals,at,dye,boot,True,l.s<0,finish='shaft')
        # Tongue covers the join between the vamp and the shin.
        def tongue(u,t):
            q1=l.upper(u*.83,.176-1.379*abs(u),.109)
            q2=l.shaft(u*.851,14.143-1.674*abs(u),.198)
            m=q1.lerp(q2,t)
            m+=V((l.s*u*.491,.776,.866))*sin(pi*t)
            m+=Z*(.179*cos(pi*u)-1.086*abs(u)**3)*sin(pi*t)
            return m
        grating(span(10,-1,1),5,tongue,lambda u,t:patina(l.c,.814+.17*cos(u*5)+.164*bell(t-.763,.151)),boot,rev=l.s<0,finish='hide')
        for j in [-1,1]:
            path=[tongue(j,t) for t in span(5)]
            rope(path,.166,l.ed if l.hard else patina(l.c,.521),boot,4)
        for h in [.831,.973]:
            rope([tongue(t,h)+Z*.147 for t in span(9,-1,1)],.197,l.ed if h>.89 else l.c,boot,4)
        def cuff(a,i):
            y,d=[(TOP-1.026,.053),(TOP-.551,.419),(TOP,.456),(TOP+.317,.151),(TOP+.247,-.174),
                 (TOP-.021,-.376),(TOP-1.34,-.421),(TOP-4.17,-.489)][i]
            return l.shaft(a,y,d)
        grating(span(20,-pi,pi),list(range(8)),cuff,
            lambda a,i:patina(l.ed if i<5 else ink,[.41,.811,1.327,1.139,.735,.29,.13,.29][i]+.19*sin(a*5)),boot,True,l.s<0,finish='trim')
        # Back seam and heel seat join underneath the ankle closures.
        ps=[l.shaft(pi,y,.121) for y in vals[1:]]
        ribbon(ps,.416,l.c,boot,-Z,.334,l.ed)
        def counter(a,t):
            h0=l.baseY+H+1.477+.087*cos(a)
            h=lerp(h0,9.491+5.393*max(0,-cos(a))**2,t)
            return V((l.x+l.s*(5.534*l.scale+.279*(1-t))*powc(sin(a),.918),h,
                   -8.629+(6.261-.261*t)*cos(a)))
        arcA=span(12,1.377,TAU-1.377)
        grating(arcA,[0,.127,.341,.874,1],counter,lambda a,t:patina(l.ed if t<.09 or t>.916 else l.c,.771+.259*t+.121*sin(a*4)),boot,rev=l.s<0,finish='vamp')
        for t in [0,1]:
            rope([counter(a,t) for a in arcA],.237,l.ed,boot,5,look=-Z)
            grating(arcA,[0,1],lambda a,u:counter(a,t)-l.norm(a)*u*1.021,patina(l.c,.553),boot,rev=(l.s>0)==(t==0))
        for a in [2.191,TAU-2.191]:
            pin(counter(a,.781),l.norm(a),.417,l.ed,boot,n=6)
        for a in [arcA[0],arcA[-1]]:
            rope([counter(a,t) for t in [0,.516,1]],.187,l.ed,boot,4)
    def strap(l,y,width=1.334,c=None,edge=None,slope=0,off=.421,clasp=False,at=1.017):
        def pt(a,t,d=0):
            v=y+t*width+(slope(a) if callable(slope) else slope*sin(a))
            return l.shaft(a,v,off+d+.23*max(0,1-t*t))
        def dye(a,t):
            val=.781+.197*bell(t-.68,.31)+.147*sin(a*5.786+t)+.113*cos(3.144*a+1.137*t)
            if abs(t)==1:val=.53
            if abs(t)==.871:val+=.417
            return patina((edge or l.ed) if abs(t)>.776 else c or l.c,val)
        grating(span(16,-pi,pi),[-1,-.871,-.566,.292,.691,.871,1],pt,dye,boot,True,l.s<0,finish='hide')
        if clasp:
            a=at
            points=[pt(a+.41*u,1.249*v,.464-.217*u*u) for u,v in [(-.86,-1),(.91,-1),(1,-.791),(1,.813),(.861,1),(-.879,1),(-1,.834),(-1,-.784)]]
            n=l.norm(a)
            rope(points,.397,edge or l.ed,boot,5,look=n,closed=True)
            rope([pt(a+.387,0,.416),pt(a,0,.737),pt(a-.193,0,.617)],.311,edge or l.ed,boot,5)
            pin(pt(a-.736,0,.217),l.norm(a-.736),.327,l.ed,boot,5)
        return pt
    def reed(l,a,lo,hi,width=.349,c=None,offset=.307,edge=None,steps=11):
        def pos(t):
            return l.shaft(fold(a,t),lerp(lo,hi,t),fold(offset,t))
        path=[pos(t) for t in span(steps)]
        ribbon(path,width,c or l.ed,boot,lambda t:l.norm(fold(a,t)),.411,edge)
        return pos
    def ripple(l,y,c=None,dip=2.387,cant=.0,width=.376,offset=.841,spanA=1.376,edge=None):
        path=[l.shaft(a,y+dip*abs(a/spanA)**.826+cant*a,offset) for a in span(12,-spanA,spanA)]
        ribbon(path,width,c or l.ed,boot,lambda t:l.norm((2*t-1)*spanA),.379,edge)
        for i in [-1,1]:
            a=i*spanA;q=path[0 if i<0 else -1]
            ribbon([q,l.shaft(a*1.063,q.y,-.177)],width*.941,c or l.ed,boot,l.norm(a),.286,edge)
        return path
    def trimTab(l,lo,hi,c=None,edge=None,width=.937,lift=1.261,depth=.621,kite=False,spike=1.526):
        n=12 if fold(width,.8)>.791 else 8
        def pt(a,t,d=0):
            u=fold(width,t)*a
            r=lift*(1-abs(a))**1.641
            y=lerp(fold(lo,a),fold(hi,a),t)+spike*max(0,1-abs(a))**1.317*t*t
            return l.shaft(u,y,depth+r+d)
        def paint(a,t):
            val=.714+.437*bell(a+.371-.171*t,.213)+.211*bell(a-.739,.181)+.101*sin(8*a+t*2.89)
            if abs(a)<.073:val+=.463 if kite else .14
            return patina((edge or l.ed) if abs(a)>.923 or t<.029 or t>.974 else (c or l.c),val)
        us=span(n,-1,1);ts=[0,.034,.161,.331,.503,.66,.83,.964,1]
        grating(us,ts,pt,paint,boot,rev=l.s<0,finish='trim')
        for x in [-1,1]:
            path=[pt(x,t,.024) for t in ts]
            rope(path,.241,edge or l.ed,boot,4)
            grating([0,1],ts,lambda d,t:pt(x,t,-(depth+.29)*d),patina(c or l.c,.631),boot,rev=x==l.s)
        for t in [0,1]:
            path=[pt(u,t) for u in us]
            rope(path,.337,edge or l.ed,boot,5)
            grating(us,[0,1],lambda u,d:pt(u,t,-d*(depth+lift)),patina(edge or l.ed,.467),boot,rev=(l.s>0)==(t==0))
        return pt
    def sabaton(l,z0,z1,c=None,edge=None,off=.37,dip=1.241,width=1.387,flute=False):
        def pt(u,t,d=0):
            toecap=z1>14.059
            z=lerp(z0,15.265 if toecap else z1,t)-dip*abs(u)**1.37*(1-t if toecap else 1-.47*t)
            end=sat((z-13.871)*.68)
            k=(.166+.745*sin(pi*.517*t))*off
            n=.526*cos(17.261*u)*off if flute else 0
            dist=(.106+k+n+d)*(1.-.716*end)
            q=l.upper(width*u,z,dist)
            if toecap:q+=Z*(.276*ease(.639,1,t))
            return q
        us=span(14,-1,1)
        def hue(u,t):
            k=.831+.116*sin(8*u)+.159*cos(7*u-3*t)+.219*bell(u+.451,.161)+.174*bell(t-.851,.191)
            if flute:k+=.231*cos(u*17.261)
            return patina((edge or l.ed) if t>.951 or t<.054 or abs(u)>.963 else c or l.c,k)
        grating(us,[0,.140,.391,.669,.866,1],pt,hue,boot,rev=l.s>0,finish='steel')
        path=[pt(u,1,.087) for u in us]
        if z1<14.059:rope(path,.226,edge or l.ed,boot,5,look=Z)
        else:rope([pt(u,0,.139) for u in us],.259,edge or l.ed,boot,5,look=Y)
        if z1>14.059:
            grating(us,[0,1],lambda a,t:pt(a,1).lerp(l.upper(a*width,14.759,-.224),t),
                patina(c or l.c,.874),boot,rev=l.s<0)
            B.face([B.pt(pt(a,1),boot) for a in us],patina(c or l.c,.911),True,l.s>0)
        else:
            grating(us,[0,1],lambda a,t:pt(a,1,-(off+.311)*t),patina(c or l.c,.421),boot,rev=l.s<0)
        for i in [-1,1]:
            grating([0,1],[0,.223,.542,.877,1],lambda d,t:pt(i,t,-(.367+off)*d),
                patina(c or l.c,.637),boot,rev=(l.s==i))
        return pt
    def welt(l,z,c=None,v=.0,wd=.28,d=.333,aMax=1.379):
        path=[l.upper(t,z+v*abs(t),d) for t in span(14,-aMax,aMax)]
        rope(path,wd,c or l.ed,boot,5,look=Z)
        # The last few millimetres return into the upper instead of floating.
        for j in [0,-1]:
            q=path[j];a=(-1 if j==0 else 1)*aMax
            rope([q,l.upper(a,z+v*abs(a),-.229)],wd,c or l.ed,boot,4)
        return path
    def laces(l,y0,y1,spanA=.544,c=None,edge=None,count=5,holes=True,r=.241,cross=True):
        c=c or l.ed
        for j in [-1,1]:
            l.reed(j*spanA,y0-.391,y1+.249,.423,l.c,.237,edge or l.ed,9)
            if holes:
                for y in span(count,y0,y1):
                    p=l.shaft(j*spanA,y,.623)
                    pin(p,l.norm(j*spanA),.473,edge or l.ed,boot,n=6)
        for i in range(count):
            for j in ([-1,1] if cross else [(-1)**i]):
                path=[]
                for t in span(6):
                    a=spanA*(1-2*t)*j
                    y=lerp(y0,y1,(i+t)/count)
                    path.append(l.shaft(a,y,.763+sin(pi*t)*.236*j))
                rope(path,r,c,boot,5,look=Z)
    def spurs(l,r=1.761):
        p=V((l.x,10.669,-16.843))
        q=p+Z*2.763
        rope([p,q],.539,l.ed,boot,6)
        rosette(p,X*l.s,r,l.ed,boot,8,.567)
        pin(p+X*.41*l.s,X*l.s,.514,bronze,boot,n=6)
def shoeUpper(l):
    if role=='W':warriorTread(l)
    elif role=='K':knightTread(l)
    elif role=='M':mageTread(l)
    elif role=='R':scoutTread(l)
