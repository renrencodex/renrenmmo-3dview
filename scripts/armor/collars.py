"""胸衣的侧缝、护喉、翻领、短毛边和褶领。"""
def sideSeam(s):
    w=chestBind
    # Flexible gussets sit between the front shell and the back piece.
    def pt(u,y,d=0):
        a=s*(pi*.5-u*(.162+.032*bell(y-126,8.36)))
        return contour(a,y,.247+.513*(1-u*u)+d)
    heights=[104,108,112,115,118,121,124,127,130,133,136,139,142,145,148]
    grating([-1,-.781,-.36,0,.47,.81,1],heights,pt,
        lambda u,y:patina(cloth if not heavy else colorMix(base,ink,.349),.511+.242*abs(u)+.112*cos(1.29*y+u)),w,rev=s>0)
    for j in [-1,1]:
        rope([pt(j,y,.02) for y in heights],.228 if heavy else .167,metal if heavy else patina(base,1.14),w,5,look=X*s)
    if heavy:
        for i in range(3):
            y=118.65+i*6.834
            path=[pt(u,y+.229*u,.292) for u in span(6,-1.19,1.19)]
            ribbon(path,.693,patina(base,.52),w,X*s,.397,metal)
            pin(pt(.667,y+.151,.716),X*s,.471,metal,w,n=6)
    else:
        for j in [-1,1]:
            path=[]
            for i in range(7):
                y=116.18+i*3.017
                u=j*.763*(-1 if i%2 else 1)
                q=pt(u,y,.387)
                pin(q,X*s,.293,metal,w,n=5)
                if i:path.append(pt(0,y-1.511,.277+.144*j))
                path.append(q)
            rope(path,.167,patina(cloth,1.11) if role=='R' else metal,w,4,look=X*s)
def gorgetColor():
    if code=='CW1':return tone('aa662e')
    if code in ('MM2','CK5'):return gold
    if code in ('MW3','CK2','CK1'):return sil
    if code in ('CR2','CW2','MR2'):return cloth
    if code in ('MR7','MK7'):return tone('291c31')
    if code in ('CM1','CM3','CM4','MM5','MR5','MW4'):return cloth
    if code=='CR1':return leather
    return base
def neckline():
    w=chestBind
    ruff=code in ('MM2','MM4')
    scarf=code in ('CW2','CR2','MR2')
    furl='fur' in tags
    c=gorgetColor()
    light=role in ('M','R')
    low=code in ('CW1','CK1','CW2','CW3','CR2','MR3','CM2','MM2','MW2','CR5','MW1')
    scooped=code in ('CM3','CM4','CM5','CM6','MM7','MM5','MR7','CK4','MK4','MK7','MK5','MW5','MW6','CR4')
    partial=code in ('CM2','CR1','CW3','MK2','MK3','CR4','MM6','CW6','CW5','CK4','MW4','MW1','MK7','MR6','MW5')
    def at(a,t,d=0):
        ca=cos(a);front=max(0,ca);lat=abs(sin(a))
        drop=(4.483 if scooped else 2.133 if low else 1.048)*front**6
        h0=(149.17 if F else 150.816)-drop-1.641*lat*lat+.94*max(0,-ca)
        cut=front**(18 if partial else 6)
        trim=(2.667 if scooped else .63 if low else 1.283)*cut
        hi=(155.289 if F else 157.069)-(.947 if low else 0)+(.716 if scooped else 0)-trim
        y=lerp(h0,hi,t)
        p=contour(a,y)
        openR=.413+(1.19 if scooped and light else .234)*t**4
        delta=.379+.36*(1-t)**2+.291*sin(t*pi)
        r=(7.36 if F else 8.78)+openR+delta
        dz=(6.93 if F else 7.994)+openR+delta
        if code in ('CM5','CM6','MM7'):r+=1.374*t**3
        peak=V((r*sin(a),y,-3.529+dz*ca))
        # Do not interpolate through the shoulder on broad torsos. Clamp
        # the return against the shell along its radial section.
        r0=p.copy()
        p=p.lerp(peak,ease(.023,.907,t))
        fall=(p-r0).dot(radial(a))
        if fall<.216:p+=radial(a)*(.216-fall)
        # The game shares the upper trapezius triangles with the visible neck.
        # Round the rear corner over both adult builds without opening the throat.
        rear=ease(.91,-.43,ca)
        h=y-(153.04 if F else 156.55)
        easeBack=bell(h,2.11 if F else 1.94)*(.48+.54*abs(sin(a))**.36)
        room=rear*((1.619 if F else 1.417)*easeBack+.419*bell(h+1.65,2.73))
        p+=radial(a)*(d+room+.596*(1-t)**2+(.217*sin(13*a-.66*t) if scarf else .03))
        return p
    us=span(36,0,TAU)
    def paint(a,t):
        k=.039*cos(12*a-.271*t)
        if light:k=.111*cos(11*a+.59*t)
        elif scooped:k+=.143*cos(a*18+t*.347)
        elif code in ('MW1','CW1'):k+=.131*cos(24*a+1.861*t)
        return enamel(c,t,a,k-.113*bell(t-.176,.112)-.142*t**6)
    grating(us,[0,.061,.134,.287,.499,.743,.856,.941,1],at,paint,w,True,finish='plate')
    grating(us,[0,.091,.179,.581,.932,1],lambda a,v:at(a,1-v*.851,-.133-.723*ease(0,.2,v))-Y*(.21*v),
        lambda a,v:patina(metal if v<.132 else cloth,1.214-v*3.017 if v<.132 else .42-.24*v+.132*sin(13*a)),w,True,True)
    for y,r in [(0,.366),(1,.251)]:rope([at(a,y,.06) for a in us],r,metal,w,5,look=Y,closed=True)
    # Bind the padded roll to the sternum at its outer edge and partly to the neck
    # along the inside. It covers the irregular cut at the base of the skin mesh.
    def roll(a,t):
        o=at(a,1,-.16)
        x=(3.91 if F else 5.67)*sin(a)
        z=-3.481+(3.46 if F else 4.62)*cos(a)
        h=(155.87 if F else 158.11)-2.655*max(0,cos(a))**3+.02*abs(sin(a))
        p=o.lerp(V((x,h,z)),t)
        p.y+=.293*sin(pi*t)-.37*(1-t)**3-.881*t**4+.061*cos(a*38)*ease(0,.42,t)
        return p
    def bind(q):
        t=ease(9.71 if F else 11.09,4.9 if F else 6.06,sqrt(q.x*q.x+(q.z+3.48)**2))
        return weave(w(q),'neck_01',.42*t)
    def felt(a,t):
        q=.29+.237*sin(pi*t)+.211*bell(t-.53,.061)+.061*cos(16*a+t*2.03)-.14*bell(t-.34,.09)+.033*cos(a*27+4*t)
        return patina(colorMix(cloth,ink,.46) if not heavy else cloth,q)
    grating(us,[0,.131,.342,.426,.536,.617,.742,.879,1],roll,felt,bind,True)
    if scarf:
        for i in range(2):
            path=[at(a,.291+.411*i,.619+1.21*sin(a)**2)-Y*(1.81*max(0,cos(a))**3+.247*cos(6*a)) for a in us]
            ribbon(path,1.738,cloth,w,lambda t:radial(TAU*t),1.27,None)
    if ruff:ruffFrill(at)
    if furl:furTippet(at)
    if not scarf and not furl and not ruff:
        if partial:
            for s in [-1,1]:
                path=[at(s*(.08+.166*v**1.71),v,.239) for v in span(8)]
                ribbon(path,.266 if heavy else .219,metal,w,radial(s*.131),.296)
        if code in ('MW1','MW3','MW4','CR5','MR4','CW3','MK6','MR6','MK2','CR1'):
            q=at(.012,.47,.656)
            path=[at(a,.44,.436) for a in span(7,-.369,.369)]
            ribbon(path,.431,cloth,w,Z,.407,metal)
            for s in [-1,1]:
                pin(at(.321*s,.446,.94),radial(s*.321),.568,metal,w,n=6)
            disk(q,Z,.813,metal,.479,6,w,1.131)
        elif heavy:
            for a in [.47,1.121,2.16,pi,TAU-2.16,TAU-1.12,TAU-.47]:
                pin(at(a,.366,.293),radial(a),.374,metal,w,n=5)
        elif code in ('CM1','CM5','CM6','MM7'):
            for j in range(-2,3):
                a=j*.441
                p=at(a,.46,.283)
                rosette(p,radial(a),1.111 if not j else .616,metal,w,4,.373)
def ruffFrill(at):
    w=chestBind
    n=25 if code=='MM4' else 22
    c=tone('e6baf1' if code=='MM4' else 'e6b784')
    def point(a,u):
        t=cos(a*n)
        path=at(a,.67-u*.48,.18)
        path+=radial(a)*(u*(4.414+.84*t))+Y*(u*(-1.097+1.561*t)+.664*sin(pi*u))
        return path
    us=span(n*3,0,TAU)
    grating(us,[.037,.31,.69,.94,1.],point,
        lambda a,u:patina(c,.618+.42*u+.241*cos(n*a-.322)),w,True,True,finish='weave')
    rope([point(a,1) for a in us],.214,c,w,4,look=Y,closed=True)
def furTippet(at):
    w=chestBind
    c=tone('d7d5ec') if code=='CM2' else tone('edd6c0') if code=='MR3' else bone
    spotted=code=='MR3'
    cols=31 if not spotted else 33
    def p(t):
        h=2.517*max(0,cos(t))**3
        return at(t,.047,1.159)+radial(t)*.477-Y*h
    if code=='CM2':plumes(p,w)
    rope([p(t) for t in span(32,0,TAU)],lambda t:(2.671+1.21*sin(TAU*t)**2,2.16+.59*cos(11*TAU*t)),c,w,7,look=Y,closed=True,metallic=False)
    for i,t in enumerate(span(cols,0,TAU)[:-1]):
        up=p(t)-radial(t)*1.096+Y*3.55
        k=1 if t<pi else -1
        nextT=t+k*(.278+.133*cos(1.491*i))
        n=radial(t,.16)
        mid=p(t)+n*5.891+Y*1.147
        tip=p(nextT)+radial(nextT)*3.24-Y*(3.991+1.491*sin(11.141*t))
        leaf(up,mid,tip,2.047,patina(c,.915+.112*cos(i*2.79)),w,n,depth=1.29,n=5)
        if spotted:
            pin(bez([up,mid,tip],.57)+n*1.881,n,.611+.146*cos(i*4.624),graphite,w,n=5,depth=.38)
        if i%2==1 or abs(sin(t))<.68:
            leaf(up,mid+n*1.239+Y*.693,tip+Y*1.93+n*1.122-X*k*.593,1.371,patina(c,1.147+.097*sin(7.91*t)),w,n,depth=1.123,n=4)
