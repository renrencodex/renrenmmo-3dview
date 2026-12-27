"""独立袖甲、手套与指札。用真实手骨的三个指节控制每根手指，腕片与指甲片相互搭接。"""
def glovePaint():
    palette={
        'CW1':'914326','CW2':'292440','CW3':'2c6269','CW4':'352d36','CW5':'39283e','CW6':'992321',
        'MW1':'433d46','MW2':'b5621e','MW3':'234173','MW4':'853776','MW5':'9d2020','MW6':'34253a','MW7':'402239',
        'CK1':'797e94','CK2':'a49694','CK3':'453648','CK4':'c6a894','CK5':'b26d1e','CK6':'dbbb99',
        'MK1':'3d3138','MK2':'2d473d','MK3':'9fa0bf','MK4':'432349','MK5':'bc5c12','MK6':'dccaae','MK7':'211931',
        'CM1':'302946','CM2':'5478b4','CM3':'173d31','CM4':'732075','CM5':'4b2e6d','CM6':'5d1928',
        'MM1':'49363b','MM2':'402633','MM3':'ddaead','MM4':'73236c','MM5':'3e1949','MM6':'eed0ae','MM7':'2b1b41',
        'CR1':'804129','CR2':'74361d','CR3':'1e383f','CR4':'37263f','CR5':'813b1b','CR6':'332331',
        'MR1':'402c29','MR2':'974722','MR3':'362f45','MR4':'703062','MR5':'302024','MR6':'e7cdae','MR7':'201c30'}
    return tone(palette[code])
def fingerPlate(q,b,d,e,f,r,t,name,col):
    # Arcuate dorsal scales end just forward of the knuckle.
    gleam=metal
    if code in ('CK1','CK2','CK3','MW1','MK3','MK6','CK6'):gleam=sil
    if code in ('MW6',):gleam=ivory
    copper=code in ('CW2','CW4','MK1','MK3','CW5','MW7','MW4')
    edging=code in ('MK7','MW6','CW4','MW7','MK1','CW5')
    engraved=code in ('MW6','MK7')
    claw=code in ('CW6','MW5','MW6','CR6')
    c=gleam if engraved or (code in ('MK5','MW2','CK5')) or (claw and t==2) else col
    length=(b-q).length
    narrow=.434 if engraved else .754 if copper else 1.
    def pt(a,u):
        k=r*(1.203-.087*u+.071*sin(pi*u))
        h=.166*cos(a)**4 if a<pi/2 else 0
        z=lerp(-.093,1.023 if t<2 else .832,u)+h*(u-.36)
        if t==2 and claw:
            z+=.621*u**2.54
            k*=1.-.98*u**2.39
        if engraved:k*=1.-.164*sin(pi*u)
        return q+d*z*length+f*k*sin(a*narrow)+e*(k*cos(a*narrow)+r*(.176*h-.48*(u**3 if claw and t==2 else 0)))
    def dye(a,u):
        edge=u<.121 or u>.881
        val=.53+.321*cos(a)+.311*bell(a-.19,.419)+.095*sin(4.4*u)
        if edge:val-=.194
        return patina(gleam if edge else c,val)
    grating(span(6,-1.17,1.17),[0,.134,.412,.804,1],pt,dye,name,finish='steel')
    if t==0 and not engraved:
        rope([pt(a,.131) for a in span(6,-1.151,1.151)],.139*r,gleam,name,4,look=e)
    if engraved:
        pin(q+e*1.19*r,e,.603*r,gleam,name,n=6,depth=1.02)
    elif t==0 and edging:
        pin(q+e*1.19*r+d*.68,e,.499*r,gleam,name,n=5)
def finger(s,fingerName,hand,dye):
    side=choose(s)
    seqs=[fingerName+'_0'+str(i)+('_leaf' if i==4 else '')+'_'+side for i in [1,2,3,4]]
    joints=[bones[k] for k in seqs]
    wrist=bones[hand]
    thumb=fingerName=='thumb'
    r=(1.14 if F else 1.229)*(.913 if fingerName=='pinky' else 1.163 if thumb else 1.)
    dr=(joints[-1]-joints[0]).normalized()
    up=Y if not thumb else V((0,.336,1.))
    cross=dr.cross(up).normalized();normal=cross.cross(dr).normalized()
    def weight(p):
        dist=(p-joints[0]).dot(dr)
        if dist<.61:return mixweights(hand,seqs[0],ease(-1.41,.61,dist))
        for k in [1,2]:
            t=(p-joints[k]).dot(dr)
            if t<.74:return mixweights(seqs[k-1],seqs[k],ease(-.813,.74,t))
        return seqs[2]
    # Smooth flex creases, fleshy tip, and the folds on the inside of the glove.
    stations=[(-.539,.902),(-.28,1.069),(0,1.05),(.259,1.021),(.581,.982),(.88,.913),(1,.977),
         (1.132,.984),(1.537,.921),(1.914,.842),(2,.917),(2.132,.831),(2.478,.803),(2.781,.734),(2.962,.442),(3.013,.103)]
    geom=[]
    for i,(t,rad) in enumerate(stations):
        j=min(2,max(0,int(t)))
        c=joints[j]+(joints[j+1]-joints[j])*(t-j)
        if t<0:c=c.lerp(wrist,.13*min(1,abs(t)*2))
        geom.append((c,r*rad))
    def pt(a,i):
        p,m=geom[i]
        return p+m*(cross*powc(sin(a),.874)+normal*powc(cos(a),.896))
    def paint(a,i):
        crease=.187 if i in (4,6,9,12) else 0
        return patina(dye,.811+.116*cos(a)+.089*cos(a*2)-crease+.061*sin(i*3.7))
    grating(span(8,0,TAU),list(range(len(stations))),pt,paint,weight,True,cap=True,finish='hide')
    if (heavy and code not in ('CW1','CK1')) or code in ('MR4','MM7','CR6','MR7'):
        c=base
        if code in ('CW2','MW7','MK1','CW5','MK7'):c=dye
        if code in ('CK2','MK3'):c=sil
        for t in range(3):
            if t and code in ('CW4','CW2','CW5','MW7','MK1','CR6','MR4'):continue
            if code in ('MR7','MM7') and t!=2:continue
            k=seqs[t]
            a,b=joints[t:t+2]
            fingerPlate(a,b,dr,normal,cross,r*(1.-.081*t),t,k,c)
            if t==2 and code in ('MR7','MM7'):
                gemcut(a.lerp(b,.494)+normal*r,normal,.648*r,tone('31c1c6') if code=='MR7' else jewel,1.472,4,k,metal,up=dr,simple=True)
    elif code in ('CK1','CR2','CR3','CW1','MR5','CM3'):
        name=seqs[0]
        path=[pt(a,4) for a in span(5,-1.761,1.761)]
        rope(path,.083 if code!='MR5' else .131,metal if code not in ('CR2','CW1') else colorMix(dye,metal,.27),name,4,look=normal)
    return joints[0]
def handcraft(s):
    key=choose(s);hand='hand_'+key;name='hands'+key.upper()
    wrist=bones[hand];dye=glovePaint()
    tips=[finger(s,k,hand,dye) for k in ('index','middle','ring','pinky','thumb')]
    end=sum(tips[:4],V((0,0,0)))/4
    out=X*s
    broad=1. if F else 1.057
    stations=[(-.216,3.127,3.219),(-.077,3.124,3.563),(.067,3.069,3.81),(.246,2.911,4.087),
        (.39,2.941,4.63),(.558,2.74,4.991),(.757,2.456,5.14),(.881,2.253,5.099),(.984,1.88,4.82),(1.022,1.44,4.749),(1.055,.881,4.341)]
    def shape(a,u,dist=0):
        p=wrist.lerp(end,u)
        hi,wide=curve(stations,u)
        t=cos(a);l=sin(a)
        plane=powc(l,.809)*(hi*broad+dist)
        z=powc(t,.811)*(wide*broad+dist)
        k=1.-.18*(max(-t,0)**2+.12*l*l)*max(0,u)**2
        return V((lerp(wrist.x,p.x,k),p.y+plane-.288+.27*u,p.z+z+.237*sin(u*pi)))
    def at(a,t,i,j):return shape(a,t)
    def paint(a,u,k,pts):
        if sin(a)<.04:
            return patina(dye,.781+.131*cos(2*a)+.073*sin(k*1.61))
        return 0,[sheet(name,.5+.438*cos(q),.412+.207*v,.133) for q,v in pts]
    tube([row[0] for row in stations],18,at,hand,paint,dye,True,s>0)
    # Thumb gusset spanning the fork between index and first free thumb bone.
    thumb=tips[-1]
    old=bones['thumb_02_'+key]
    p0=wrist+Z*2.24-Y*1.29
    q=thumb.lerp(old,.537)
    def webbed(a,u):
        c=p0.lerp(q,u)+out*(.66+1.869*sin(pi*u))
        return c+out*cos(a)*(2.66-1.51*u)+Y*sin(a)*(1.971-.581*u)+Z*(.683*sin(a))
    grating(span(10,0,TAU),span(5),webbed,lambda a,u:patina(dye,.789+.15*sin(a)),lambda p:mixweights(hand,'thumb_01_'+key,.391),True,s<0,cap=dye,finish='hide')
    def face(a,t,d=.18):return shape(pi/2+a,t,d)
    if heavy or code in ('MR4','CR6','MR7'):
        # Overlapping metacarpal lames with an upturned articulated edge.
        count=3 if code in ('CW2','CK2','CW3','CK4','CW4','CK5','MK3','CW6') else 1
        for j in range(count):
            def panel(a,u):
                v=(.043+j*.203+(.341 if count>1 else .753)*u)
                v+=.113*cos(a*2.49)*u**3
                return face(a,v,.188+(count-j)*.114+.266*u)
            def paint(a,u):
                if u>.88 or abs(a)>1.141:return patina(metal,.791+.517*sin(u*pi)+.197*cos(a*4))
                return patina(base if code not in ('MW6','MK7','CK5','MK5','CW2','CK6') else dye,.833+.136*sin(a*3+2*u)+.188*cos(a*2-1.49*u)+.081*j)
            grating(span(10,-1.267,1.267),[0,.161,.463,.777,.917,1],panel,paint,hand,rev=s>0,finish='arm')
            path=[panel(a,1) for a in span(10,-1.267,1.267)]
            rope(path,.184 if j==0 else .112,metal,hand,5,look=Y)
            if count>1:
                for i in [-1,1]:pin(panel(i*.961,.59),Y,.36,metal,hand,n=5)
        for j,v in enumerate(tips[:4]):
            q=v+Y*(1.442 if F else 1.577)
            p0=face((j-1.5)*.329,.19,1.029)
            if code in ('MW6','MK7','MW7','MR7'):
                rope([p0,p0.lerp(q,.674)+Y*.731,q],[.368,.231,.439],ivory if code=='MW6' else metal,hand,5,look=Y)
                pin(q,Y,.692,metal,hand,n=6)
            else:
                p=face((j-1.5)*.473,.756,.951)
                pin(p,Y,.651 if not F else .529,metal if code not in ('CK2','CM2','CW3') else sil,hand,n=6)
        p=face(0,.33,1.127)
        if code in ('MK7','MK2','MW7','MW3','CW5','MR7','MK4','MK6'):
            gemcut(p,Y,1.561,jewel,1.117,4 if code!='MK2' else 6,hand,metal,up=out,simple=True)
        elif code=='MW1':
            hoop(p,Y,1.862,sil,.234,hand,n=12,up=out)
            rope([p-out*2.644,p+out*2.441],.281,sil,hand,5)
        elif code=='MK5':wrappedKnot(p,Y,cloth,1.662,hand,metal)
    else:
        for i in [-1,1]:
            path=[face(i*1.14,v) for v in span(7,.026,.82)]
            rope(path,.114,patina(dye,1.247),hand,4,look=Y)
        if role=='M' and code in ('MM7','CM2','CM5','MM5','CM6','MM2'):
            center=face(0,.433,.289)
            if code=='MM7':mysticEye(center,Y,2.239,jewel,metal,hand)
            else:rosette(center,Y,1.94,metal,hand,6 if code=='CM2' else 4,.314,jewel,up=out,ratio=1.271)
        if role=='R':
            for j in range(4):
                angle=(j-1.5)*.447
                path=[face(angle*(.93+.09*u),u,.174) for u in span(5,.296,.811)]
                rope(path,lambda t:.079+.051*sin(t*pi),metal if code in ('MR6','MR3') else patina(dye,1.189),hand,4)
    rope([face(a,-.037,.084) for a in span(14,0,TAU)],.224,patina(dye,1.34),hand,5,look=out,closed=True)
