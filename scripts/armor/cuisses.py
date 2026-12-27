"""活动膝翼、胫甲上扣、护膝承托皮垫与腿甲。
向外伸展的甲片留在单侧绑定区，内侧为薄边，避免快跑时的硬折。"""
def articulation(s,hue,edge,size,dy=0):
    high=role in 'WK'
    y=KNEE+dy
    # Saddle pad. Its centre follows the cap and its returns wrap around the sides.
    spanA=1.546 if high else 1.244
    def radius(u):return size*(.909-.542*abs(u)**1.817)+1.012
    def at(u,t):
        a=u*spanA*(1-.201*t*t)
        h=y+t*radius(u)
        off=.573+(.483 if high else .391)*max(0,1-u*u)**.693*(1-.42*t*t)
        off*=.686 if abs(u)>.96 or abs(t)>.96 else 1
        return thighSurface(s,h,a,off)
    warm=tone('402533') if role=='K' or code in ('CW6','MW7') else tone('4a251b')
    us=[-1,-.927,-.781,-.56,-.38,-.18,0,.18,.38,.56,.781,.927,1]
    vs=[-1,-.86,-.716,-.442,0,.442,.716,.86,1]
    grating(us,vs,at,lambda u,t:patina(bootTrim() if abs(t)>.773 and abs(t)<.917 and high else warm,
            .726+.384*cos(3.22*u)+.227*cos(5.416*t)),leg,rev=s<0,finish='hide')
    if high:
        # Articulated side wings. The boss sits at the level of the knee pivot.
        for sign in [1,-1]:
            def cheek(u,t):
                q=lerp(.539,1.642 if sign>0 else 1.379,u)
                a=sign*(q-.077*t*t)
                h=y+t*(3.53+1.557*sin(pi*u)-.836*u)*(1-.519*u**3)+.53*u
                projection=.841+.183*(1-u)+.413*sin(pi*u)-.217*t*t-.157*abs(t)**6
                return thighSurface(s,h,a,projection)
            vv=[-1,-.864,-.706,-.294,0,.294,.706,.864,1]
            grating(8,vv,cheek,lambda u,t:patina(edge if abs(t)>.833 or u>.928 else hue,
                    .76+.371*bell(u-.54,.323)+.213*cos(6.169*t+.51)-.316*max(-t,0)),leg,rev=s*sign<0,finish='plate')
            mid=cheek(.679,0)
            n=V((s*sign*.896,0,.439)).normalized()
            rad=1.603 if sign==1 else 1.226
            disk(mid,n,rad,patina(edge,.596),.38,10,leg,1.06,.126)
            pin(mid+n*.37,n,rad*.647,edge,leg,n=8)
            pin(mid+n*.839,n,rad*.271,patina(hue,.73),leg,n=6)
        if code in ('CK6','MK1','MK3','MK7','MW6','MW7','CW6','MK6','CK2','CK3','CK5','MW2'):
            # Short overlapping lame above the boot, only on the front of the shin.
            def fluke(u,t):
                h=y-9.819+3.267*abs(u)+t*(4.053+2.369*(1-abs(u)))
                a=u*(1.173-.281*t)
                return thighSurface(s,h,a,.826+.736*(1-u*u)+.347*t-.223*abs(u)**5)
            grating(span(12,-1,1),[0,.078,.199,.516,.868,1],fluke,lambda u,t:patina(
                    edge if t<.148 or abs(u)>.96 else hue,.74+.442*bell(u+.47,.312)+.284*bell(u,.119)-.273*t),leg,rev=s<0,finish='arm')
            rope([fluke(u,.096) for u in span(12,-1,1)],.232,edge,leg,5)

def privateCuisses(s):
    # The plate edge follows the widest silhouette of the garment.
    if role not in ('W','K'):return
    if code in ('CK1','CK2','CK5','MW4','CW3','MW1'):return
    y=KNEE
    col=bootTint();edge=bootTrim()
    battle=code in ('CK3','CK6','MK1','MK2','MK7','CW6','MW7','MW6','MW2','MK3','MK6')
    if code=='MK7':col=tone('312138');edge=gold
    if code in ('MK5','MW5'):col=tone('8e1322');edge=gold
    if code in ('MW6','MK6'):col=ivory;edge=gold
    if code=='MK2':col=tone('713825')
    if code in ('CW1','CW2'):col=tone('50343c')
    if code=='CK6':col=tone('c9ab95')
    if code=='CK3':col=tone('9b909d');edge=sil
    long=code in ('MW6','MK6','CK3','CK6','MK1','MK2')
    tall=code in ('MK7','CW6','MW7','MW2','MK3')
    extra=6.817 if long else 4.471 if tall else .829
    height=(24.131 if long else 16.783 if tall else 7.531)
    width=1.034 if long else 1.264 if tall else 1.232
    us=span(16,-1,1)
    ts=[0,.033,.109,.146,.317,.472,.623,.731,.828,.947,1.]
    def cuff(u,t,d=0):
        k=abs(u)
        h1=y+5.462+1.486*k+1.799*k*k
        h2=y+height+extra-(4.271 if long else 7.352 if tall else .116)*k**1.124
        if not long and not tall:
            h2=y+11.313+2.541*k-1.45*k*k
        if code in ('MW6','MK7','CW6','MW7'):h2+=2.157*max(0,1-3.2*k)
        h=lerp(h1,h2,t)
        a=width*u*((1.-t)+t*(.587 if tall else .912 if long else 1.033))
        if code in ('MK7','CW6','MW7','MW2'):a*=1-.681*t**3
        if code=='MK1':a*=.878
        bump=.489*(1-k)+.373*bell(u,.093)
        f=.432 if battle else .193
        return thighSurface(s,h,a,.331+f+.221*sin(pi*t)+bump+d-.231*(k**5+t**9))
    def shade(u,t):
        if abs(u)>.964 or t<.086 or t>.978:return patina(edge,.643+.496*cos(9.24*t+.314*u))
        a=.691+.384*bell(u+.362-.137*t,.213)+.209*bell(u-.614,.176)+.337*bell(u,.098)+.093*sin(6.456*t+u)
        dye=col if battle else patina(col,.724)
        return patina(dye,a)
    grating(us,ts,cuff,shade,leg,rev=s<0,finish='plate' if battle else 'hide')
    for t in [0,1]:
        rope([cuff(u,t,.064) for u in us],.226 if battle else .178,edge,leg,5)
    for k in [1,-1]:
        ps=[cuff(k,t,.063) for t in ts]
        rope(ps,.188,edge,leg,4)
        n=V((s*k*.829,0,.551))
        pin(cuff(k*.841,.297,.076),n,.391,edge,leg,n=6)
        if battle:
            pin(cuff(k*.826,.769,.075),n,.333,edge,leg,n=6)
            path=[cuff(k*(.669-.379*t),t,.141) for t in ts]
            ribbon(path,lambda t:.168+.148*sin(pi*t),edge,leg,V((s*k*.38,0,.891)),.224)
    if not battle:return
    # Relief on the central arris. Several chevrons are set into the dragon's guard.
    if code in ('CW6','MW7','CK6','MW2','MK7','MK3'):
        for j in range(2 if code!='MK7' else 1):
            ps=[cuff(u*.806,.233+.326*j+.117*abs(u),.19) for u in span(10,-1,1)]
            ribbon(ps,.489 if code!='MK7' else .306,edge,leg,Z,.471)
    if code in ('MK7','MW6','MK6','MK2','MK1','CK3'):
        v=[cuff(0,t,.153) for t in ts]
        ribbon(v,lambda t:.282+.421*(.84-.718*t),edge,leg,Z,.429)
    if code in ('CW6','MW7','MK7','MK3','MK6','MW6','MK2','CK6'):
        p=cuff(0,.527 if code=='MK7' else .403,.382)
        hue=rubine if code in ('CW6','MW7','MK7') else jewel
        gemcut(p,Z,1.276,hue,1.436,4,leg,edge,simple=True)
