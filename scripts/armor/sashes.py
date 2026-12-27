"""法师与游侠的腰饰。不同挂点沿同一截面独立安放。"""
def tabletRoll(b,a,r,material,cordC,edge,seal=False):
    n=b.normal(a)
    p=b.at(a,-.621,2.671)
    e,f,g=frame(n)
    w=body(p)
    def fn(v,t):
        return p+r*((e*sin(v)+g*cos(v))*(1.+.026*sin(5*v)-.06*abs(t/3)**13)+f*t)
    grating(span(11,0,TAU),[-3.441,-3.36,-2.567,-1.31,0,1.311,2.564,3.367,3.442],fn,
        lambda v,t:enamel(material,.891,v,-.109*abs(t/3)**4),w,True,cap=True,finish='weave')
    if seal:
        for j in [-1,1]:
            q=p+f*r*3.161*j
            disk(q,f,r*1.071,edge,r*.66,10,w)
            disk(q+f*.36*r*j,f,r*.739,bronze,r*.414,9,w)
            pin(q+f*.733*r*j,f*j,r*.417,edge,w,6)
        rope([p+g*r+f*r*t for t in [-2.961,2.766]],.128,edge,w,4)
        q=p+f*r*3.646
        hoop(q,n,r*.619,edge,.224,w,n=9)
    else:
        path=[fn(-.91,t) for t in span(4,-3.367,3.367)]
        rope(path,.183,ivory,w,4)
        for j in [-1,1]:
            path=[p+f*3.441*r*j+(e*cos(v)+g*sin(v))*r*(.146+.065*v) for v in span(18,0,4*pi)]
            rope(path,.132,leather,w,4)
    for j in [-1,1]:
        q=p+f*r*1.369*j
        disk(q,f,r*1.156,cordC,r*.757,12,w)
        disk(q,f,r*1.184,edge,r*.177,12,w)
        ribbon([b.at(a+.063,j*.531,.388),q+X*.217-g*r*.614,q+g*r*.59],r*.271,cordC,w,n,.63,edge)
        pin(q+n*r*1.167,g,r*.236,edge,w,n=6)
def mageBuckle(b):
    c=b.ed;p=b.p;w=b.w
    if code=='CM1':
        p=b.cab(night,gold,4.246)
        rosette(p+Z*.281,Z,3.571,gold,w,8,.286,jewel)
        b.keeperPair(.716,cloth)
        for j in range(2):
            a=b.drop(-.244-j*.13,16.117-3.341*j,cloth,2.013,gold,.161-.347*j)
            for u in [-1,0,1]:
                q=a(u,1,.143)
                rope([q,q+V((u*.277,-2.434,.227))],.226,gold,body,5)
                pin(q-Y*2.273+Z*.293,Z,.433,gold,body,6)
        q,n=b.pouch(.989,3.933,tone('b57236'),1.094)
        tabletRoll(b,.664,1.393,ivory,leather,metal)
    if code=='CM2':
        p=b.cab(tone('3667b1'),sil,3.654)
        for s in [-1,1]:
            for j in range(2):
                path=[b.at(s*a,(-.081+j*.527)-.641*sin(t*pi),.466) for t,a in [(v,lerp(.161,1.734,v)) for v in span(20)]]
                braid(path,.446,pearl,sil,body,turns=4)
        for j in range(6):
            a=TAU*j/6
            n=X*sin(a)+Y*cos(a)
            q=p+Z*.497+n*3.716
            gemcut(q,Z,1.19,jewel,1.719,4,w,sil,up=n,simple=True)
        gemcut(p+Z*.829,Z,2.116,jewel,1.106,6,w,pearl)
        for i in range(2):
            a=.228+i*.144
            q=b.at(a,-.426,1.367)
            h=q-Y*(9.639-i*2.421)+Z*2.336
            path=arc([q,q-Y*5.934+Z*1.769,h],7)
            rope(path,.211,pearl,body,4)
            for u in path[1:-1:2]:pin(u,Z,.439,pearl,body,n=6)
            gemcut(h,Z,1.334,jewel,1.947,4,body,sil)
    if code=='CM3':
        for s in [-1,1]:
            b.keeper(.824*s,.073,.747,gold)
            ps=[b.at(s*lerp(.191,1.843,t),.164*sin(4*pi*t),.729) for t in span(23)]
            braid(ps,.983,tone('144231'),tone('266746'),body,turns=4.31)
            path=b.cord(s,-.337,-.21,1.149,gold,.244,0,12,.041,.844,.926)
            for q in [path[5],path[10]]:
                e=q-Y*2.119
                gemcut(e,Z,1.101,tone('f8b41a'),1.744,6,body,gold,simple=True)
                pin(q,Z,.481,gold,body,n=6)
            a=.846*s
            q=b.at(a,-.791,1.244)
            hoop(q,b.normal(a),.916,gold,.28,body,n=9)
            gemcut(q-Y*2.864+radial(a)*1.221,b.normal(a),1.536,base,1.872,4,body,gold)
        p=b.cab(tone('1b5337'),gold,3.616)
        gemcut(p-Y*1.829+Z*.267,Z,2.739,tone('f5a31f'),1.631,6,w,gold)
        for s in [-1,1]:
            for j in [0,1]:
                q=p+X*5.821*s-Y*(.496+j*3.483)
                leaf(p+Y*1.234+Z*.961,q+Y*(3.083-.631*j)+Z*.849,q-Z*.677,1.296,cloth,w,Z,gold,.676,6)
                rope([p+Y*1.234+Z*.969,q+Z*.021],.144,gold,w,4)
        pin(p+Y*1.823+Z*1.411,Z,1.487,gold,w,9)
    if code=='CM4':
        p=b.plaque(ink,c,4.961,6.067,diamond=True)
        gemcut(p,Z,3.814,jewel,1.365,4,w,metal)
        for j in [-1,1]:
            b.arc(j*.226,j*1.734,lambda t:.774-1.433*t,.541,metal,.617)
            b.arc(j*.289,j*1.893,lambda t:.681-1.621*t,.213,base,.347)
            b.drop(.639+j*.056,13.27+j*2.367,cloth if j==1 else base,2.329,metal,.213*-j,True)
    if code=='CM5':
        p=b.cab(tone('64397b'),pearl,3.49)
        gemcut(p+Z*.134,Z,2.748,jewel,1,10,w,sil)
        crescent(p-X*.349+Z*2.014,Z,4.762,ivory,w,-.931)
        for j in [0,1]:
            b.cord(-1,-.279-j*.213,.196,.951+.469*j,sil,.161,1,12,.237,1.316,1.09)
            b.drop(.346+j*.171,16.691-j*2.647,base,2.619,ivory,-.21+j*.292,True)
        b.cord(1,-.419,.073,.814,sil,.174,1,10,.27,1.231,1.39)
        for s in [-1,1]:pin(b.at(.34*s,.134,1.344),Z,.923,pearl,body,8)
    if code=='CM6':
        p=b.cab(tone('802322'),gold,3.562)
        gemcut(p+Z*.976,Z,1.971,jewel,1.113,9,w,gold)
        for s in [-1,1]:
            dragonRelief(p+X*s*3.611+Y*1.017,Z,2.76,metal,bronze,w,-s,False)
            b.keeper(s*.939,.099,.513)
            a=b.at(s*.939,0,1.471)
            rosette(a,b.normal(s*.939),2.247,gold,body,6,.641,jewel)
        b.tail(0,gold,1.381,13.991,-1.026)
        b.drop(-.676,14.94,base,2.691,gold,-.049,True)
    if code=='MM1':
        p=b.plaque(ink,bronze,4.316,4.171,4)
        for j in [-1,1]:
            tabletRoll(b,.91+.121*j,1.544,graphite,rubine,bronze,True)
            b.link(j*.446,.294,.506)
        for j in range(3):
            q=p+V((1.656,.171,.226))
            leaf(q,q-X*1.713+Y*(3.156-.823*j),q-X*(4.692-.167*j)-Y*(.944*j-.849),.666-.116*j,bronze,w,Z,n=4)
        q=b.at(-.679,-.879,1.566)
        bevelPoly([q+V((x,y,.0)) for x,y in [(-2.,1.331),(2.,1.331),(2.431,-2.131),(-2.431,-2.131)]],b.normal(-.679),ivory,.514,body,bronze,.069)
        rope([b.at(-.679,.577,.396),q],.211,rubine,body,4)
        pin(q+Z*.361,Z,.967,rubine,body,7)
    if code=='MM2':
        p=b.cab(night,bronze,4.57)
        hoop(p,Z,3.862,gold,.284,w)
        rosette(p+Z*.149,Z,3.627,metal,w,8,.236,jewel)
        for s in [-1,1]:
            path=[b.at(s*lerp(.287,2.314,t),.096*cos(6*t),.427) for t in span(36)]
            braid(path,1.414,gold,cloth,body,turns=6)
            b.keeper(s*.766,.089,.969)
            b.cord(1,-.641,-.104,1.231+.291*s,gold,.236,0,14,.127,1.217,.889)
            a=.799*s
            q=b.at(a,-.977,1.824)
            hoop(q,b.normal(a),.971,gold,.333,body,n=10,aspect=1.529)
            d=q-Y*3.57+radial(a)*1.174
            gemcut(d,b.normal(a),1.786 if s==1 else 2.213,jewel if s==1 else cloth,1.671 if s==1 else 1.114,5,body,gold)
            pin(d+Y*2.342,Z,.671,bronze,body,6)
    if code=='MM3':
        p=b.cab(tone('142456'),sil,4.113)
        hoop(p+Z*.329,Z,3.473,sil,.411,w,n=17,begin=.867,end=5.927)
        bevelPoly([p+V((x,y,.53)) for x,y in [(-2.419,-1.191),(.371,.518),(5.239,2.197),(1.097,-.516)]],Z,sil,.836,w,steel,peak=.644)
        pin(p+Z*1.011,Z,1.037,sil,w,7)
        for j in [-1,1]:
            b.arc(j*.261,1.427*j,lambda t:.37*sin(t*3*pi),.329,sil,.637,16)
            b.drop(.299+.094*j,13.471+j*2.141,base,2.474,sil,-.166*j,False,True)
    if code=='MM4':
        p=b.plaque(ink,metal,6.784,5.533,diamond=True)
        gemcut(p+Z*.823,Z,2.411,jewel,2.689,4,w,sil,up=V((.514,.857,0)))
        for s in [-1,1]:
            for i in range(4):
                a=s*(.361+.197*i)
                q=b.at(a,.047*(-1)**i,.556)
                n=b.normal(a)
                gemcut(q,n,1.987,metal if i%2 else cloth,2.211,4,body,base,simple=True)
    if code=='MM5':
        p=b.cab(tone('2c214b'),gold,4.341)
        aureoleBall(p+Z*1.074,3.471,gold,w)
        rosette(p+Z*2.483,Z,2.873,gold,w,8,.268)
        b.keeperPair(.519)
        for s in [-1,1]:
            for j in [-1,1]:
                b.arc(.214*s,1.979*s,j*.518,.349,gold,.594)
        q=b.drop(.623,14.169,base,2.754,gold,.061,True)
        rosette(q(0,.439,.316),b.normal(.663),2.163,gold,body,8,.34)
        for a in [.513,.867]:b.tail(a,gold,.569,8.217,-.716)
    if code=='MM6':
        p=b.plaque(tone('438565'),gold,5.24,4.261,8)
        disk(p+Z*.171,Z,2.496,gold,1.417,12,w)
        pin(p+Z*1.334,Z,2.136,tone('eb9318'),w,n=10)
        for s in [-1,1]:
            b.keeper(.841*s)
            for j in [-1,1]:
                q=p+X*s*3.127+Y*j*1.459
                curlingStem(q,Z,1.611,gold,w,s*j)
            q=b.at(.653*s,-.323,1.023);n=b.normal(.653*s)
            wrappedKnot(q,n,rubine,1.713,body,gold)
            fringe(q-Y*1.144+n*1.286,n,9.866,rubine,gold,1.267,body,5)
    if code=='MM7':
        p=b.plaque(tone('470c67'),gold,4.421,6.356,diamond=True)
        mysticEye(p+Z*.547,Z,3.836,jewel,gold,w)
        for s in [-1,1]:
            for t in [-1,1]:
                b.arc(.186*s,1.413*s,lambda v:t*(.741-.38*sin(v*2*pi)**2),.319,gold,.583)
            a=.719*s
            q=b.at(a,.14,.817)
            gemcut(q,b.normal(a),1.976,jewel,1.384,6,body,gold)
            b.tail(a,gold,.864,8.29,-.731)
        b.tail(0,gold,1.153,11.74,-1.299)
def broadwing(p,c,edge,r,w):
    for s in [-1,1]:
        e=X*s
        n=V((s*.23,0,1)).normalized()
        for i in range(4):
            q=p+e*(r*(.51-.05*i))+Y*r*(.39-.143*i)+Z*.719
            h=p+e*r*(1.037-.163*i)+Y*r*(.52-.213*i)-Z*(2.291-i*.38)
            root=p-Z*.231+Y*r*(.117-.117*i)+e*.297
            leaf(root,q,h,r*(.124-.016*i),c,w,n,edge,r*.091,6)
    q=p+Y*(.139*r)+Z*.863
    leaf(q+Y*1.187,q+V((0,-.413,.733)),q-Y*r*.634,r*.211,c,w,Z,edge,.87,5)
    pin(q+Y*.439,Z,r*.157,c,w,7)
    bevelPoly([q+V((x,y,.721)) for x,y in [(-1,.531),(.631,.791),(1.596,.229),(.829,-.41),(.327,-.082)]],Z,c,.459,w,edge)
def drawPurse(b,a,c):
    p=b.at(a,-1.346,3.716)
    n=b.normal(a);g=radial(a)
    e,f,_=frame(g)
    r=3.836
    rows=[(-1.026,.616),(-.919,.987),(-.669,1.169),(-.217,1.034),(.314,.783),(.611,.331),(.751,.321),(.894,.628),(1.11,.741)]
    def surface(u,t):
        amp=curve(rows,t)[0]*(1+.071*sin(u*9+t*.933))
        return p+r*(Y*t*1.29+(e*sin(u)+g*cos(u)*.683)*amp)
    grating(span(20,0,TAU),[i[0] for i in rows],surface,
        lambda u,t:patina(c,.847+.179*sin(9*u+t*.943)-.161*bell(t-.535,.217)+.189*bell(t+.7,.196)),body,True,cap=patina(c,.34),finish='hide')
    b.keeper(a,.137,.386,leather)
    q=surface(0,.696)
    rope(arc([q,b.at(a,.914,2.761),b.at(a,.618,.557)],7),.534,leather,body,6)
    for t in [.638,.721]:
        rope([surface(u,t) for u in span(14,0,TAU)],.251,b.ed,body,5,look=Y,closed=True)
    for i in [-1,1]:
        ps=arc([q,q+n*1.816+e*i*2.453+Y*2.471,q+e*i*3.271-Y+g*1.234,q],10)
        rope(ps,.263,b.ed,body,5)
        r0=surface(.681*i,-.437)+g*.639
        path=arc([q,p+e*1.24*i+g*3.477+Y*1.634,r0],6)
        rope(path,.231,b.ed,body,5)
        pin(r0,n,.531,b.ed,body,6)
def hunterBuckle(b):
    p=b.p;w=b.w;c=b.ed
    if code=='CR1':
        p=b.cab(b.c,gold,4.016,1.062)
        disk(p,Z,2.776,bronze,1.571,14,w,1.16)
        q=p+Y*.694+Z*1.779
        disk(q,Z,2.859,gold,.512,14,w,.637)
        for j in [-1,1]:
            for i in range(3):
                x=1.196*i-1.371
                a=q+V((x,.217*j,.319))
                rope([a+X*.486*j-Y*.47,a-X*.486*j+Y*.47],.131,bronze,w,4)
        rope([q+Y*1.221+X*.211,q+Y*2.473-X*.231],.322,gold,w,5)
        for i in range(4):b.studLoop(-.379-.183*i)
        b.keeper(.619,.094,.487,leather)
        drawPurse(b,.96,tone('a66025'))
    if code=='CR2':
        p=b.cab(tone('bc6f27'),bronze,5.294,.774)
        for j in range(3):
            q=p+X*(j-1)*1.776+Y*1.196
            leaf(q-Y*1.693,q+X*(j-1)*.747,q+Y*1.37,.794,leather,w,Z,n=5)
        for j in [-1,1]:
            leaf(p-Y*1.993,p+X*j*1.574-Y*1.461,p+X*j*3.711+Y*.246,.581,b.c,w,Z,n=6)
            b.keeper(j*.547,.114,.391,leather)
        tabletRoll(b,-.968,1.936,ivory,leather,gold)
        b.pouch(1.023,4.178,leather,1.183,tilt=-.163)
    if code=='CR3':
        b.keeper(.474,.083,.463,cloth)
        for j in [-1,1]:
            b.arc(-1.311,1.297,lambda t:j*(.661-.736*t),.524,cloth,.5)
            q=p+X*(2.716*j-1.139)+Z*1.077
            for i in [-1,1]:
                poly=[q+V((x,y*i,.047)) for x,y in [(-1.,0),(-3.937,3.33),(-1.286,3.33),(2.367,0)]]
                bevelPoly(poly,Z,ivory,.78,w,bronze,.119,.321)
            a=.519+.128*j
            b.drop(a,10.163+1.331*j,ivory,1.542,bronze,.063*j,swallow=True,top=-.427)
            b.link(a,-.671,.607,metal,.712)
    if code=='CR4':
        p=b.plaque(tone('230f2e'),metal,5.303,3.537,diamond=True)
        for j in [-1,1]:
            a=.991*j
            b.pouch(a,3.946,tone('422041'),1.027,tilt=.196*j,loop=False)
            b.keeper(j*.517,.086,.413,b.c)
            q=p+X*2.017*j+Y*.321+Z*.633
            n=V((j*.233,.09,1)).normalized()
            t=V((.814,j*.558,0))
            gemcut(q,n,1.647,jewel,.537,7,w,metal,up=V((-t.y,t.x,0)))
            leaf(p+Y*.171+Z*.971,q+Y*1.361,q+X*2.447*j+Y*1.916,1.012,sil,w,Z,metal,n=7)
        bevelPoly([p+V((x,y,.891)) for x,y in [(-1.071,.59),(0,.317),(1.023,.62),(0,-2.723)]],Z,sil,1.256,w,metal,.158,.471)
    if code=='CR5':
        for j in [-1,1]:
            path=[b.at(j*a,0,.189) for a in span(28,.291,1.877)]
            braid(path,1.429,leather,bronze,body,turns=5)
        broadwing(p+Z*.874,metal,bronze,7.218,w)
        b.pouch(1.099,4.231,leather,1.283,tilt=.051)
        q=b.at(.627,-.561,1.579)
        n=b.normal(.627)
        hoop(q,n,1.563,gold,.321,body,n=10)
        for i in [-1,1]:
            v=q+X*.371*i-Y*5.444+Z*1.258
            hoop(v,n,1.679,cloth if i<0 else leather,.541,body,n=16,aspect=2.537)
            rope([q-Y*.83,v+Y*3.977],.368,bronze,body,5)
    if code=='CR6':
        p=b.plaque(tone('492121'),metal,5.521,4.336,diamond=True)
        for s in [-1,1]:
            b.pouch(1.19*s,4.162,leather,1.132,tilt=.036*s)
            q=p+X*5.227*s-Y*1.213-Z*.299
            n=b.normal(.414*s)
            sweepHorn([q,q-X*.277*s-Y*2.871+Z*1.811,q-X*1.491*s-Y*5.683+Z*1.671,q-X*2.386*s-Y*6.446+Z*.77],1.336,ivory,w,n=10,sides=7,bands=2,trim=cloth)
            pin(q,n,1.813,bronze,w,7)
            rope(arc([p+Y*2.011,q+Y*4.211+Z*.131,q],10),.617,gold,w,6)
        gemcut(p+Z*.717,Z,2.904,jewel,1.313,4,w,gold)
    if code=='MR1':
        p=b.cab(tone('8c421a'),steel,4.736)
        hoop(p+Z*.249,Z,3.931,bronze,.487,w,n=16)
        for j in range(3):
            a=TAU*j/3+.76
            q=p+X*cos(a)*3.587+Y*sin(a)*3.587
            rope([p,q],.341,steel,w,5)
        q=p+X*4.379-Y*3.221+Z*1.271
        rope([p+Z*.324,q],.531,gold,w,6)
        pin(q,Z,1.141,gold,w,8)
        pin(p+Z*.623,Z,1.053,bronze,w,8)
        b.keeper(-.684,.116,.561,gold)
        b.pouch(1.033,4.294,graphite,1.027)
    if code=='MR2':
        b.keeperPair(.532,bronze,.613)
        wheelHub(p+Z*.181,Z,4.266,gold,bronze,w)
        for j in [-1,1]:b.drop(.666+.061*j,14.219+1.473*j,b.c,1.719,gold,.191*j,True)
        q=b.at(.619,0,1.443)
        wrappedKnot(q,b.normal(.619),b.c,2.296,body,gold)
    if code=='MR3':
        p=b.plaque(pearl,steel,4.644,4.213,6)
        pawRelief(p+Z*.298,Z,3.991,ink,w)
        for s in [-1,1]:
            a=.611*s
            b.keeper(a,.143,.61,steel)
            q=b.at(a,-.813,1.436);n=b.normal(a)
            hoop(q,n,1.164,sil,.316,body,aspect=1.579,n=9)
            v=q-Y*4.611+radial(a)*1.418
            snowBob(v,n,3.07,pearl,body)
            gemcut(v+Y*2.929+n*.433,n,1.218,steel,1.263,4,body,sil,simple=True)
            p1=b.at(.871*s,0,.434)
            rosette(p1,b.normal(s*.871),2.236,sil,body,4,.56)
    if code=='MR4':
        broadwing(p+Z*.611,metal,steel,6.643,w)
        for s in [-1,1]:
            a=.816*s
            b.keeper(a,.133,.376,metal)
            q=b.at(a,-.737,1.337)
            n=b.normal(a);e,f,g=frame(n)
            hoop(q,n,1.634,metal,.392,body,n=9)
            v=q-Y*5.079+radial(a)*1.741
            rope([v+f*2.617-n*.649,q],.716,base,body,6)
            disk(v,f,2.686,base,6.437,12,body)
            for i in [-1,0,1]:
                disk(v+f*2.271*i,f,2.777,metal,.957,12,body)
                rope([v+e*2.211*s+f*i*2.261+n*.917,q+f*.121+e*1.127*s],.291,leather,body,5)
            pin(v+n*2.713,n,.614,jewel,body,6)
    if code=='MR5':
        p=b.cab(tone('972025'),gold,4.341)
        for i in range(2):
            hoop(p+Z*.481,Z,1.877+1.199*i,gold,.339,w,n=17)
        pin(p+Z*.823,Z,1.436,tone('ef3c12'),w,8)
        for s in [-1,1]:
            b.arc(.219*s,1.819*s,lambda t:.413*sin(t*4*pi),.341,bronze,.387,14)
            curlingStem(b.at(.449*s,0,.437),b.normal(.449*s),1.92,gold,body,s)
            a=b.drop(.844+.11*s,14.63+1.544*s,base,1.911,gold,.019*s)
            a0=[a(t,.649-.146*abs(t),.174) for t in span(6,-1,1)]
            ribbon(a0,.623,gold,body,b.normal(.88),.371)
        wrappedKnot(b.at(.82,.11,1.674),b.normal(.82),rubine,2.641,body,gold)
    if code=='MR6':
        p=b.plaque(b.c,bronze,5.297,4.259)
        dragonRelief(p+Z*.283,Z,2.634,gold,bronze,w,1,True)
        for s in [-1,1]:
            a=.447*s
            q=b.at(a,-.344,1.146)
            n=b.normal(a)
            hoop(q,n,1.869,metal,.599,body,n=12)
            sweepHorn([q-Y*.974,q+V((s*2.277,-3.116,3.233)),q+V((s*1.126,-6.627,3.475)),q+V((-s*.826,-8.929,2.331))],1.617,ivory,body,n=11,sides=7,bands=2,trim=bronze)
            b.cord(s,.104,.614,-.196,bronze,.346,-1,5,.546,1.598,.569)
        q=b.at(0,-1.039,1.63)
        wrappedKnot(q,Z,cloth,2.719,body,gold)
        fringe(q-Y*1.199+Z*.836,Z,9.969,cloth,bronze,1.911,body,6)
    if code=='MR7':
        broadwing(p+Z*.577,metal,bronze,7.963,w)
        q=p+Z*1.427
        disk(q,Z,2.46,gold,1.171,14,w,1.333)
        gemcut(q+Z*.836,Z,2.106,jewel,1.329,8,w,gold)
        pin(q+Y*3.329+Z*.233,Z,1.709,metal,w,n=9)
        for s in [-1,1]:
            a=.746*s
            q=b.at(.884*s,.016,.417)
            n=b.normal(.884*s)
            gemcut(q,n,1.292,jewel,1,7,body,gold,simple=True)
            b.drop(a,12.361,b.c,1.776,gold,.043*s,True)
            for i in range(3):
                b.arc(.293*s,1.622*s,lambda t:.482*i-.566+.227*sin(3*pi*t),.223,metal,.464)
