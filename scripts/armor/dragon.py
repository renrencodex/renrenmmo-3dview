"""龙首盔。前段骨桥和颧骨分别放样，藏在里面的黑色凹窝有侧壁，保持角色视线。"""
def dragonMask(hollow):
    red=tone('9c1728');scale=tone('c83530');dark=tone('5e1624')
    pale=tone('ffe1b6');iv=tone('fff2d1');raw=tone('c78346')
    c=pale if hollow else red
    col=iv if hollow else scale
    lip=raw if hollow else metal
    trim=tone('eca42d') if hollow else metal
    if not hollow:darkInner(charcoal)
    carapace(patina(c,.81),0)
    mailSkirt(tone('494259'),trim if hollow else charcoal,limit=-16.09,gap=.815 if hollow else .0,
              columns=21 if hollow else 31,rows=6,flare=.78,start=2.6,dyed=hollow)
    if not hollow:
        grating(span(30,0,TAU),[-15,-12,-6,0,2.3],
                lambda a,t:ringp(a,t,9.83-3.81*ease(-7,-15,t),12.41-4.41*ease(-7,-15,t),-2.),lambda a,t:patina(charcoal,.43+.12*cos(a*18)),loop=True,cap=ink)
    # The facial planes, from muzzle through cheek and temple to behind the jaw.
    def surf(u,t,b=0):
        # Station x,y,z on the mouth and x,y,z on the parietal brim.
        m=abs(u);s=sgn(u)
        if hollow:
            rows=[(0,0,-1.67,21.32,0,14.61,3.29),(.11,1.147,-.14,20.31,1.48,14.5,3.11),
              (.23,2.271,2.39,19.19,3.41,14.12,2.87),(.32,3.881,2.71,18.36,4.63,13.85,2.26),
              (.45,5.71,3.673,16.22,6.81,12.75,1.81),(.58,7.863,3.491,13.927,8.07,11.333,.8),
              (.727,9.139,2.944,10.816,9.74,9.767,-.09),(.83,11.914,3.09,9.71,10.36,9.88,-1.58),
              (.93,10.17,4.436,6.17,10.85,9.44,-3.42),(1.13,11.33,2.96,2.31,10.05,8.698,-6.11),
              (1.33,10.67,1.79,-4.73,8.93,7.411,-8.86)]
        else:
            rows=[(0,0,-7.97,21.16,0,15.31,3.42),(.11,1.47,-5.822,19.43,1.759,14.97,3.39),
              (.23,2.498,-4.15,17.63,3.373,14.627,3.47),(.32,4.137,-3.609,16.18,4.867,14.13,3.14),
              (.45,6.19,-2.597,14.42,6.731,13.613,2.478),(.58,8.173,-2.081,11.81,8.7,12.637,1.2),
              (.727,9.667,-3.48,10.49,10.14,11.433,-.17),(.83,12.13,-4.61,9.67,10.71,10.237,-1.89),
              (.93,11.343,-.72,7.29,10.681,9.67,-3.55),(1.13,11.63,1.671,2.27,10.105,8.694,-6.114),
              (1.33,10.67,1.79,-4.73,8.93,7.411,-8.86)]
        x0,y0,z0,x1,y1,z1=curve(rows,m)
        k=sin(pi*t)
        if not hollow:
            z0+=5.18*bell(m,.388);y0+=1.88*bell(m,.331)
            z1+=1.12*bell(m,.42);y1+=2.6*bell(m,.29)
        return hp(s*(lerp(x0,x1,t)+sin(m*1.84)*1.51*k),
             lerp(y0,y1,t)+(.981 if hollow else 1.24)*k,
             lerp(z0,z1,t)+(1.78+1.22*cos(m*3.191))*k)+radial(u*1.36,.27+1.22*t*t)*b
    # Eyelids are two sets of points on the same surface, joined at the tips only.
    def aperture(u):
        t=sat((u-.237)/.654)
        h=(.221 if hollow else .146)*sin(t*pi)**(.778 if hollow else 1.04)+.009
        v=(.345 if hollow else .281)+(.199 if hollow else .231)*t-.06*sin(t*pi)
        return v-h,v+h
    for s in [-1,1]:
        def p(u,t,b=0):return surf(s*u,t,b)
        def plane(u,t):
            return enamel(c,t,u,-.263*bell(t,.14)+.12*sin(u*16-t*7)+.14*cos(u*6.5+t*1.41))
        def lid(u,a,b=0):
            l,h=aperture(u);return p(u,lerp(l,h,a),b)
        knots=[0,.07,.11,.17,.23,.237]+span(13,.237,.891)[1:]+[.93,1.04,1.139,1.23,1.33]
        for j in (0,1):
            def tOf(u,t):return lerp(aperture(u)[1],1.,t) if j else aperture(u)[0]*t
            grating(knots,([0,.11,.33,.57,.81,.95,1] if j else [0,.11,.37,.69,.93,1]),
                lambda u,t:p(u,tOf(u,t)),lambda u,t:plane(u,tOf(u,t)),rev=s<0,finish='hammer')
            path=[p(u,j,.044) for u in knots]
            if not j:
                rope(path,.291 if hollow else .247,lip,HED,6)
                grating(knots,[0,.36,1],lambda u,t:p(u,0,-1.39*t)+Y*t*.541,lambda u,t:patina(lip,1.03-.77*t),rev=s>0)
        # The dark cavity continues behind both lid rims. Cavity stays solid at the tear duct.
        knots=span(13,.237,.891)
        grating(knots,[0,.13,.29,.533,.74,.92,1],
           lambda u,t:lid(u,t,-.238-.799*sin(pi*t)*sin(pi*sat((u-.237)/.654))),
           lambda u,t:patina(tone('1d101a'),.39+.42*t),rev=s<0)
        for j in [0,1]:
            grating(knots,[0,.24,1],lambda u,t:lid(u,j,.137-.51*t),lambda u,t:patina(lip,.89-.63*t),rev=(s>0)==(j==0))
            path=[lid(u,j,.21) for u in knots]
            if j:
                path.extend([p(1.04,.866,.822),p(1.19,.853,.56)])
                ribbon(path,lambda t:.124+1.37*sin(t*pi)**.782*(1.38-.63*t),pale if hollow else trim,HED,
                  lambda t:radial(s*(.461+1.061*t),.64),1.16,raw if hollow else gold)
            else:
                ribbon(path,lambda t:.152+.66*sin(t*pi)**.633,iv if hollow else scale,HED,
                    lambda t:radial(s*(.43+t),.25),.509,lip)
        def xyz(x,y,z):return hp(s*x,y,z)
        # Two little points sit on each brow. On the red mask they are cut from one
        # angular spur so the silhouette breaks away from the forehead.
        if hollow:
            path=through([p(.165,.116,.19),p(.251,.257,.74),p(.293,.507,.73),p(.423,.726,1.14),
                   p(.612,.799,1.29),xyz(11.31,13.47,6.13),xyz(12.82,15.877,3.71)])
            ribbon(path,lambda t:.149+.87*sin(t*pi)**.661,pale,HED,radial(s*.59,.523),.854,raw)
            for j in range(2):
                q=p((.123 if F and j==0 else .137)+j*.358,.043,.038)
                end=q+V((s*(-.651+.21*j),-4.713+j*2.86,1.66-j*.65))
                sweepHorn([q,q+V((-s*.414,-3.58+j*1.95,.842)),end],.917-.284*j,iv,n=8,sides=7,tip=bone)
            # Carved tapered nasal vent just below the bridge.
            def duct(t,u,b=0):
                a=.079+.11*t
                return p(a+u*(.046+.011*t)*sin(pi*t)**.59,.119+.317*t-.0162*u,.273+b)
            grating(9,[-1,-.27,.48,1],lambda t,u:duct(t,u),lambda t,u:patina(ink,.3+.41*t),rev=s>0)
            for j in [-1,1]:
                rope([duct(t,j,.063) for t in span(9)],.154,raw if j<0 else iv,HED,5)
        else:
            wyrmFace(s,p,lid)
            q=p(.584,.563,1.28)
            sweepHorn([q,q+Y*2.879+Z*.96+X*s*1.26,q+Y*5.394-Z*1.72+X*s*2.09],
                       1.71,trim,n=9,sides=7,tip=tone('fff3a1'))
            path=through([p(.166,.073,.04),p(.407,.108,.936),p(.679,.146,.947),p(.83,.072,.513),p(.952,.222,1.27),xyz(15.42,1.67,6.44)])
            ribbon(path,lambda t:.183+.783*sin(t*pi),trim,HED,radial(s*1.11),.813)
            q=p(.344,.063,.109)
            sweepHorn([q,q+V((s*1.071,-1.56,1.684)),q+V((.68*s,-4.27,1.46)),q+V((-.93*s,-5.91,.48))],1.328,tone("e7902c"),n=13,sides=9,tip=iv)
        # Knuckles of the horns have two metal clamp rings in contact with the shaft.
        anchor=xyz(8.51,10.31,-.47)
        direction=V((.643*s,.38,-.68)).normalized()
        disk(anchor,direction,4.68,trim,1.89,12)
        if hollow:
            path=[anchor,xyz(16.19,12.02,-3.99),xyz(22.25,7.778,-15.81),xyz(23.68,11.46,-22.89),xyz(24.06,17.634,-25.)]
            ps=sweepHorn(path,5.34,pale,look=Z,n=23,sides=13,tip=iv,bulge=.087)
            for j,i in enumerate([4,15]):
                q=ps[i];d=(ps[i+1]-ps[i-1]).normalized();r=5.27-j*2.28
                # The raised centre ring and rolled end stops share a profile.
                g=d.cross(Z).normalized();f=d.cross(g)
                def collar(a,u,pad=0):
                    radius=r*(1-u*(.06+.06*j)+.046*cos(u*2*pi))+pad
                    return q+(g*.847*cos(a)+f*sin(a))*radius+d*u*1.45
                grating(span(18,0,TAU),[-1,-.913,-.731,-.68,-.518,0,.52,.68,.731,.913,1],collar,
                  lambda a,u:patina(trim,.96+.26*cos(2*a)+.24*cos(u*2*pi)-.3*bell(abs(u)-.64,.11)),loop=True,cap=raw)
                for u in (-.78,.78):rope([collar(a,u,.16) for a in span(18,0,TAU)],.253,trim,HED,5,closed=True)
                for z in range(8):
                    a=TAU*z/8;w=g*cos(a)+f*sin(a)
                    pin(collar(a,.03,.065),w,.36,trim,n=5)
            q=xyz(7.826,12.07,-2.11)
            sweepHorn([q,xyz(12.573,17.38,-7.47),xyz(14.81,14.23,-14.62),xyz(16.91,19.22,-23.883)],3.52,
                 pale,look=Y,n=14,sides=9,bands=4,trim=trim,tip=iv)
        else:
            path=[anchor,xyz(13.4,11.02,-.83),xyz(21.82,14.48,-5.53),xyz(18.71,22.24,-14.33),xyz(11.69,23.72,-14.92),xyz(11.19,27.84,-9.75),xyz(15.88,30.35,-5.45)]
            ps=wyrmHorn(path,5.3,HED)
            for i in []:
                q=ps[i]
                leaf(q+Y*(5.631-i*.213),q+X*s*(5.447-i*.187)+Z*1.644,q+X*s*(5.654-.228*i)-Y*(3.067-.089*i),
                     1.463-.04*i,patina(red,1.18) if i==16 else tone('514054'),HED,radial(s*.78,.391),lip=raw,n=5)
        # Staggered fins, one shorter row covers the roots of the next.
        for j in range(3 if hollow else 0):
            q=xyz(8.43,9.64-j*4.38,-2.631)
            end=xyz(13.891-j*.344,13.19-j*6.454,-17.12-j*.971)
            leaf(q,q+V((s*8.81,2.45,-6.41)),end,3.876,col if j!=1 else c,HED,radial(s*1.76),lip,1.72,7)
        for j in range(4 if hollow else 0):
            q=xyz(9.34,2.34-j*3.324,4.088)
            tip=xyz(15.58-j*.317,-1.08-j*4.557,-9.294)
            path=[q,q+V((s*4.891,.011,-1.23)),q+V((s*5.01,-1.239,-5.76)),tip]
            ribbon(arc(path,10),lambda t:3.443*(.09+sin(t*pi)**.61)*(1.33-.65*t),
                pale if hollow else scale if j%2 else red,HED,radial(1.394*s),1.176,lip)
        # Ear rings feed the lock of the articulated cheek guard.
        q=xyz(10.254,-.61,6.149)
        n=radial(s*1.18)
        disk(q,n,1.87,trim,1.173,9,aspect=1.16)
        hoop(q-Y*1.18+n*.765,n,1.518,trim,.396,HED,1.264,12)
        path=through([q+Y*1.74,q-Y*2.81+Z*.779,xyz(10.72,-6.66,8.211),xyz(8.34,-12.831,11.174)])
        ribbon(path,lambda t:.117+2.067*sin(t*pi)**.77,col,HED,n,1.162,trim)
        leaf(path[3],path[6]-Z*4.366+Y*.67,xyz(13.46,-4.14,3.097),1.19,iv if hollow else trim,HED,n,lip,.81,6)
        if hollow:
            q=xyz(12.38,-3.77,6.29)
            fringe(q,n,9.91,ivory,trim,1.234,strands=6)
            path=arc([q,q+V((s*5.93,-8.677,-4)),xyz(14.67,-2.27,-9.461)],12)
            braid(path,.491,trim,raw,turns=3)
    n=V((0,.791,1)).normalized()
    if hollow:
        path=[surf(0,t,.257) for t in span(18)]
        ribbon(path,lambda t:.151+.411*sin(t*pi),iv,HED,n,.784,raw)
        q=surf(0,.633,1.34)
        disk(q-n*.33,n,3.422,raw,1.78,4,aspect=1.48,angle=pi/2)
        gemcut(q+n*.566,n,3.181,jewel,1.512,4,seat=trim)
    else:
        for j in range(5):
            t=.205*j
            a=.217+.091*sin(pi*t)
            pts=[surf(u,v,.74) for u,v in [(0,t),(a*.712,t+.094),(a,t+.182),
                 (.147,t+.172),(0,t+.26 if j!=4 else .999),(-.147,t+.172),(-a,t+.182),(-a*.712,t+.094)]]
            bevelPoly(pts,n,scale,1.09,HED,patina(scale,1.263),.161,1.376)
        q=surf(0,.183,1.956)
        gemcut(q,n,2.747,tone('ec473b'),1.139,4,seat=lip)
    if not hollow:wyrmNeck(surf)
    for i in range(4 if hollow else 0):
        q=capSurf(pi,.989-.151*i,-.13)
        sweepHorn([q,q+V((0,3.97,-1.21)),q+V((0,6.58-i*.598,-5.31-i*1.521))],2.445,c,n=10,sides=8,tip=col)
    for j in range(3 if hollow else 0):
        q=capSurf(pi,.847-j*.269,.35)
        for s in [-1,1]:
            path=through([q-Y*2.16,capSurf(pi+s*.483,.861-j*.267,.376),capSurf(pi+s*.876,.906-j*.218,.688)])
            ribbon(path,lambda t:1.183+.37*sin(t*pi)-1.066*t,c,HED,radial(pi+s*.478),.822,lip)
    if hollow:
        for s in [-1,1]:
            path=arc([hp(s*11.13,2.81,-4.34),hp(s*15.91,-4.22,-10.41),hp(s*10.37,-15.29,-10.32)],11)
            ribbon(path,lambda t:3.53+.716*t,cloth,HED,radial(s*2.19),.784,trim)
            for j in range(4):
                p=path[j*2+3]+radial(s*2.19,.11)*.87
                rosette(p,radial(s*2.19,.11),.854,metal,points=4,ratio=1.074)
