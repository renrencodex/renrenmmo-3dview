"""袍摆与外套。顺着版型排布萤叶、扇褶、天幕垂带与羽片。"""
def courtGown(s):
    purple=tone('462162')
    a=Lame(s,(-.051,.091),(3.211,3.119),lambda u:39.493+5.316*ease(.68,1,u),purple,lift=(.896,2.229),edge=metal,num=40,steps=17,pleat=1.433,rib=.494)
    a.groove(.963,gold,.334)
    for i in range(9):
        u=.012+i*.122
        a.welt(u,metal if i%2==0 else bronze,.248)
    a=Lame(s,(.133,.204),(.761,.531),sharpen(65.331,6.541),'fabric',num=10,steps=9,lift=(1.937,4.118),edge=gold,rib=.471)
    a.groove(.846,metal)
    for y in [.428,.731]:
        p=a.point(.541,y,.399)
        rosette(p,a.normal(.54,y),2.291,metal,a.w,6,.283,jewel,ratio=1.313)
    a=Lame(s,(2.37,2.916),(3.138,3.137),lambda u:77.911-u*5.488,cloth,lift=(1.786,4.377),edge=gold,pleat=.131)
    a.welt(.831,gold,.429)
    a=Lame(s,(.21,.639),2.947,scallop(85.354,8.164),cloth,lift=(2.639,4.693),num=14,steps=7,edge=gold,rib=.374)
    a.groove(.913,gold)
def mossLayers(s):
    # Nested, independently raised leaves with embossed veins.
    for i in range(3):
        start=[(.319,1.169),(.123,.776),(.021,.313)][i]
        end=[(2.834,2.261),(3.127,2.613),(3.135,3.067)][i]
        low=56.216+i*11.826
        c=[base,tone('257657'),tone('4a9b5a')][i]
        a=Lame(s,start,end,sharpen(low,11.147),c,lift=(.793+i*.514,1.688+i*.611),edge=metal,rib=.341,num=14,steps=10,pleat=.38)
        for j in [.181,.541,.826]:
            a.rail(j,.166,.966,.979,gold,tone('479755'))
        for j in [0,1]:
            a.stud(.089+.809*j,.641,1.113,jewel,1.443)
    a=Lame(s,(.003,.232),(1.731,1.353),scallop(90.153,9.026),base,lift=(2.07,4.524),edge=gold,rib=.362)
    a.stud(.284,.757,.948,jewel,1.531)
def silkThigh(s):
    if code=='CM1':
        a=Lame(s,(.35,.771),(2.751,2.571),scallop(78.617,11.6),ivory,num=12,steps=7,pleat=.266,edge=gold,rib=.294)
        a.groove(.929,bronze)
        a=Lame(s,(.036,.317),(3.141,3.067),lambda u:92.131-2.717*abs(cos(u*3*pi)),'fabric',
            lift=(.927,2.586),num=18,steps=9,pleat=.147,edge=gold,rib=.273)
        a.groove(.916,cloth,.374)
        for j in [0,1]:
            p=a.point(.199+.594*j,.841,.318)
            rosette(p,a.normal(.191+.618*j,.866),1.678,gold,a.w,8,.333)
    if code=='CM2':
        for i in (0,1):
            l,r=[((.781,.831),(2.73,2.331)),((.163,.496),(2.997,2.819))][i]
            a=Lame(s,l,r,sharpen(69.312+8.486*i,9.299),tone('567abb') if not i else base,
                num=10,steps=8,pleat=.274,lift=(.717+.817*i,1.514+.983*i),edge=pearl)
            a.groove(.911,sil,.313)
            a.welt(.472,sil,.273,.341,.911)
            a.stud(.472,.777,1.521,jewel,1.91)
        a=Lame(s,(.061,.217),(3.139,3.041),lambda u:88.312-6.693*abs(cos(pi*3*u)),'fabric',
            lift=(1.977,3.484),num=18,steps=8,rib=.487,edge=sil,pleat=.371)
        a.groove(.891,sil,.204)
        a=Lame(s,(-.018,-.004),(.594,.671),lambda u:84.461+7.579*u,base,edge=pearl,lift=(1.831,4.741),num=7,steps=7)
        p=a.point(.394,.623,.393)
        rosette(p,a.normal(.394,.623),3.107,pearl,a.w,6,.231,jewel)
    if code=='CM3':mossLayers(s)
    if code=='CM4':
        for i in range(3):
            a=Lame(s,(.161,.48+.127*i),(3.09,2.801),lambda u:71.734+i*9.241+11.447*u-6.613*abs(cos(u*pi*3)),base if i!=1 else cloth,
                num=18,steps=7,rib=.32,lift=(.919+.834*i,1.69+.814*i),edge=tone('db9ce4'),pleat=.511)
            a.groove(.924,metal)
            if i==2:
                a.welt(.346,metal,.239)
                a.stud(.179,.736,1.316,jewel,1.489)
    if code in ('CM5','CM6','MM7','MM3','MM1'):
        lo={'CM5':49.26,'CM6':56.227,'MM7':51.769,'MM3':63.81,'MM1':66.777}[code]
        peak=.756 if code in ('MM1','CM5') else .514
        a=Lame(s,(.284,peak+.596),(2.811,2.309),sharpen(lo,8.316),'fabric',num=13,steps=11,pleat=.423,lift=(.612,1.077),edge=metal,rib=.348)
        a.groove(.967,metal,.286)
        if code in ('CM5','MM3'):
            for u in [0,.5,1]:
                a.pendant(u,1.037)
        b=Lame(s,(.156,peak),(3.019,2.711),lambda u:lo+10.26+7.154*abs(sin((u-.031)*pi*2)),
                   'fabric',num=20,steps=13,pleat=.451,lift=(1.347,2.419),edge=metal,rib=.451)
        b.groove(.942,metal,.193)
        b.welt(.043,metal,.387);b.welt(.941,metal,.381)
        if code in ('MM7','CM6'):
            c=cloth if code=='CM6' else base
            b=Lame(s,(.104,.466),(1.481,1.662),lambda u:66.661+17.511*(1-u),c,
                   num=11,steps=9,pleat=.143,lift=(1.831,4.114),edge=gold,rib=.453)
            b.groove(.911,metal,.311)
            if code=='MM7':
                p=b.point(.336,.724,.432);n=b.normal(.333,.713)
                disk(p,n,2.911,gold,.712,12,b.w)
                gemcut(p+n*.511,n,2.33,jewel,1.,7,b.w,gold,simple=True)
                b.rail(.579,.044,.743,1.224,gold,metal)
            else:
                path=[b.point(.396+.167*sin(9*t),.316+.55*t,.429) for t in span(17)]
                ribbon(path,lambda t:1.193*(1-t)+.189,gold,b.w,b.normal(.54,.681),.616,bronze)
                for i in [2,5,9,14]:
                    e,f,g=frame(b.normal(.39,.63))
                    leaf(path[i],path[i]+e*2.613+Y*.526,path[i]+e*3.132+Y*2.493,.58,gold,b.w,g,n=4)
                p=path[0];n=b.normal(.394,.327)
                rosette(p,n,2.291,gold,b.w,8,.617,jewel)
        else:
            c=base if code!='MM1' else tone('5b5264')
            d=92.619 if code=='MM1' else 84.114
            b=Lame(s,(.114,peak*.817),3.106,scallop(d,7.177),c,num=16,steps=7,lift=(1.953,4.114),pleat=.563,rib=.351)
            b.groove(.893)
            if code=='MM1':
                for i in range(1,6):b.welt(i/6,cloth,.366)
                fringe(b.point(.061,1),b.normal(.061,.997),7.61,cloth,metal,1.29,b.w,5)
            elif code=='CM5':
                for i in range(9):b.pendant((i+.5)/9,.58)
    if code=='MM2':
        a=Lame(s,(.233,.422),2.924,sharpen(91.691,6.634),cloth,lift=(.773,1.694),rib=.346,edge=metal)
        a.groove(.841,metal,.246)
        for u in [.171,.441,.773]:
            a.stud(u,.711,.796,jewel,1.287)
    if code=='MM4':
        for j in [0,1]:
            scalePoints(s,4,.657,2.78,79.417+j*9.178,110.739,base if j==0 else cloth,j)
    if code=='MM5':courtGown(s)
    if code=='MM6':
        for j in range(3):
            a=Lame(s,(.131,.689),2.963,scallop(72.481+j*9.279,9.813),tone('f3d4a9') if j!=1 else tone('408965'),
               num=12,steps=7,edge=gold,rib=.313,lift=(.783+j*.643,1.561+j*.943),pleat=.251)
            a.groove(.944)
            a.rail(.356,.644,.97,.914,metal,gold)
def mageKnee(s):
    w=leg
    y=KNEE
    q=thighSurface(s,y,.019,.677)
    if code=='CM1':
        y-=1.813
        a=gaiter(s,y,1.312,ivory,bronze,-.536)
        p=a(.667,.219)+Z*.617
        for j in [-1,1]:
            path=arc([p,p+X*j*3.617+Y*3.237,p+X*j*4.51-Y*1.316,p-X*.232*j],11)
            rope(path,.736,ivory,w,6)
            tail=arc([p,p+X*2.112*j-Y*2.93,p+X*1.781*j-Y*(6.661-j*.88)],7)
            ribbon(tail,1.111,ivory,w,Z,.433,bronze)
        pin(p+Z*.761,Z,1.133,gold,w)
    if code=='CM2':
        a=gaiter(s,y-2.24,2.541,pearl,metal)
        for j in range(13):
            p=a(j*TAU/13-.919,.057)
            n=(p-V((s*FOOT,p.y,-3.621))).normalized()
            pin(p,n,2.149,patina(pearl,.857+.091*sin(j*2.354)),w,n=7)
            leaf(p+Y*2.864,p+n*2.119,p-Y*3.416,1.269,sil,w,n,pearl,n=4)
    if code in ('CM3','MM6'):
        gaiter(s,TOP+.771,1.861,cloth,metal)
        if code=='MM6':
            p=thighSurface(s,y+.751,.046,1.461)
            wrappedKnot(p,Z,tone('c82019'),2.659,w,gold)
            fringe(p+Z*1.21-Y*.497,Z,8.236,rubine,bronze,1.296,w,6)
    if code=='CM4':
        for side in [-1,1]:
            path=[thighSurface(s,v,side*.84+.198*sin(.43*v),.239) for v in span(23,40.336,89.817)]
            rope(path,.199,metal,w,5)
            for p in path[1:-1:2]:
                a=p+V((-.551,.36,.249));b=p+V((.551,-.36,.249))
                rope([a,b],.156,pearl,w,4)
    if code=='CM5':
        p=thighSurface(s,y+3.661,0,.974)
        crescent(p,Z,3.236,ivory,w)
        rosette(p+Y*3.149,Z,1.387,gold,w,5,.346,jewel)
        for i in range(4):pin(p+Y*(-3.584-1.26*i),Z,.486-.063*i,pearl,w,n=6)
    if code=='CM6':
        for i in [-1,1]:
            path=[thighSurface(s,v,.67*i+.141*sin(v*.461),.373) for v in span(19,42.237,104.554)]
            ribbon(path,.286,metal,w,Z,.367)
    if code=='MM1':
        gaiter(s,66.147,.746,cloth,metal,slope=1.16)
        for j in [-1,1]:
            path=[thighSurface(s,y,.937*j,.179) for y in span(16,35.171,102.441)]
            rope(path,.163,rubine,w,5)
    if code=='MM2':
        for j in range(10):
            a=-pi/2+j*TAU/10
            path=[thighSurface(s,v,a+.068*sin(.197*v),.295*(1.-.574*ease(91,101,v))) for v in span(21,34,102)]
            ribbon(path,.586 if j%2 else 1.114,metal if j%2 else bronze,w,V((s*sin(a),0,cos(a))),.461,bronze if j%2==0 else None)
        gaiter(s,y,2.218,cloth,metal,off=.941)
        p=q+Z*1.057
        disk(p,Z,3.229,bronze,.76,12,w)
        rosette(p+Z*.709,Z,3.111,gold,w,8,.473,jewel)
    if code=='MM3':
        gaiter(s,y,2.046,base,sil)
        p=q+Z*1.613
        glassTimer(p,4.016,sil,leg(p))
        for j in [-1,1]:
            ps=[thighSurface(s,v,j*.769,.369) for v in span(13,57.133,101.916)]
            rope(ps,.224,steel,w,5)
    if code=='MM4':
        p=kneeBezel(s,'kite',cloth,metal,0,4.667,5.641)
        gemcut(p+Z*.26,Z,2.383,tone('b688d0'),1.577,4,w,metal)
    if code=='MM7':
        p=kneeBezel(s,'kite',cloth,gold,0,4.297,5.417)
        rosette(p,Z,4.487,metal,w,4,.329,jewel,ratio=1.173)

def leatherThigh(s):
    if code in ('CR4','MR4','CR5','MR2'):
        return
    if code=='CR1':
        a=Lame(s,.711,2.228,sharpen(76.614,6.781),leather,num=10,steps=7,edge=metal,rib=.329)
        for i in range(4):
            ps=[a.point(t,.711-.093*i+.171*t,.446) for t in span(7,.136,.651)]
            rope(ps,.276,metal,a.w,5)
        b=Lame(s,(.001,.143),(3.133,3.113),sharpen(93.416,3.724),'fabric',num=18,steps=8,edge=bronze,lift=(.959,2.797))
        b.groove(.921,metal,.211)
    if code=='CR2':
        a=Lame(s,(.001,.281),3.141,scallop(85.416,4.751),'fabric',num=18,steps=9,lift=(.516,1.294),edge=bronze)
        a.groove(.909,metal)
        for j in [-1,1]:
            path=[a.point(.166+j*(t-.5)*.089,.657+.186*t,.364) for t in span(5)]
            rope(path,.273,ivory,a.w,5)
        a=Lame(s,(-.018,.004),(.291,.35),lambda u:91.12-u*1.779,ivory,num=6,steps=6,edge=bronze,lift=(.439,.793),rib=.24)
    if code=='CR3':
        for i in range(2):
            a=Lame(s,(.094,.241+i*.13),(3.061,2.633),lambda u:85.483+i*8.946+3.867*cos(u*4*pi)-5.09*abs(sin(pi*3*u)),
                base if i else ivory,lift=(.551+i*.917,.796+i*1.411),edge=metal,rib=.319,pleat=.161,num=18,steps=7)
            a.groove(.896,metal)
            if i:a.groove(.714,ivory,.381)
        a=Lame(s,(-.079,.002),(.361,.572),lambda u:88.224+8.619*u,base,lift=(1.492,2.971),edge=ivory,num=7,steps=6)
    if code in ('CR6','MR5'):
        c=base if MIL else tone('d14914')
        for i in [0,1,2]:
            a=Lame(s,(.471,.231+.039*i),2.911,lambda u:78.773+7.489*i+6.356*u-3.719*abs(cos(u*3*pi)),
                c,lift=(.536+.536*i,1.766+.921*i),num=18,steps=5,edge=gold,rib=.318,pleat=.117)
            a.groove(.918,bronze)
            if not MIL:
                for u in [.327,.647]:
                    a.rail(u,.564,.981,.711,gold,c)
            else:
                u=.071
                for v in [.687,.831]:foldClip(a.point(u,v,.247),a.normal(u,v),metal,a.w,.49)
        if MIL:
            d=Lame(s,(-.029,.031),(.559,.66),lambda u:91.119+.263*u,cloth,lift=(1.096,2.921),edge=gold,rib=.339)
            d.groove(.911,gold)
    if code=='MR1':
        ps=wideTassets(s,2,81.129,base,bronze,.591,2.38,2.253,.144)
        for p in ps:
            p.welt(.131,metal,.306)
            foldClip(p.point(.257,.673,.151),p.normal(.254,.677),metal,p.w,.518)
    if code=='MR3':
        a=Lame(s,(.379,.267),2.717,sharpen(86.431,7.477),base,lift=(.591,.489),num=9,steps=7,rib=.341,edge=metal)
        for j in range(5):
            u0=.159*j+.074
            p=a.point(u0,.758,.231);n=a.normal(u0,.774)
            q=a.point(u0,1,.067)
            leaf(p,q,q-Y*4.181,1.382,pearl,a.w,n,metal,n=4)
        a=Lame(s,(.36,.273),2.777,sharpen(91.817,6.914),'fabric',lift=(1.096,1.976),num=15,steps=8,edge=ivory,rib=.411)
        a.groove(.939,metal)
        for i in range(3):
            p=a.point(.204+i*.16,.762,.341)
            pin(p,a.normal(.203+i*.16,.749),.876,ink,a.w,n=6)
    if code=='MR6':
        a=Lame(s,.126,2.992,scallop(92.761,4.881),ivory,lift=(.631,.927),edge=gold,rib=.309)
        a.groove(.878)
        a=Lame(s,(.594,.294),(1.796,1.516),sharpen(75.114,6.816),cloth,lift=(.961,2.019),edge=gold,rib=.316)
        a.groove(.917)
        for i in range(3):
            a.groove(lambda u:.447+.13*i-.119*abs(2*u-1),metal,.387,.117,.884)
        a.stud(.498,.316,1.133,jewel,1.201,6)
    if code=='MR7':
        a=Lame(s,(.331,.792),(2.913,2.589),sharpen(66.649,7.156),base,lift=(.641,1.124),num=12,steps=9,edge=metal,rib=.444)
        a.groove(.939,gold,.346)
        a.welt(.176,metal,.466);a.welt(.889,metal,.457)
        b=Lame(s,(.146,.381),(1.699,1.246),lambda t:92.245-16.297*t,cloth,lift=(.982,2.394),num=10,steps=9,edge=gold)
        for v in [.422,.556,.714,.867]:
            b.groove((v+.117,v-.24),gold,.344)
        b.welt(.139,metal,.31)
        b=Lame(s,(1.743,1.629),2.826,lambda t:81.432+8.873*t,cloth,lift=(.934,2.166),num=8,steps=7,edge=gold)
        b.groove(.869)
def runnerRig(s,y,dy,edge,c):
    fn=gaiter(s,y,1.838,c,edge,dy)
    p=fn(.856,0)+V((s*.263,0,.266))
    n=V((s*sin(.856),0,cos(.856)))
    e,f,g=frame(n)
    ends=[p+e*x+f*v+Y*.196*s*x for x,v in [(-1.52,-1.842),(1.52,-1.842),(1.52,1.829),(-1.52,1.829)]]
    rope(ends,.337,edge,leg,6,look=n,closed=True)
    rope([p+e*1.407,p+g*.319,p-e*.341],.261,edge,leg,5)
    for a in [-.35,-.04,.261]:
        pin(fn(a,0),V((s*sin(a),0,cos(a))),.316,edge,leg,n=5)
def huntKnee(s):
    w=leg;y=KNEE
    if code in ('CR2','CR4','MR4','MR1'):
        runnerRig(s,81.121,2.421,metal,base)
        if code in ('CR4','MR4'):
            runnerRig(s,75.539,-2.471,metal,cloth)
        if code=='CR2':
            pts=[thighSurface(s,v,.43+.252*sin(pi*t),.269) for t,v in [(u,lerp(83.26,100.751,u)) for u in span(10)]]
            ribbon(pts,1.227,leather,w,Z,.54,metal)
    if code=='CR1':
        p=kneeBezel(s,'square',tone('915227'),metal,y0=.12,w0=4.738,h0=4.88)
        for k in [-1,1]:
            path=[p+V((v*3.6,k*(1.093+1.72*v*v),-.171-1.307*v*v)) for v in span(10,-1,1)]
            rope(path,.283,metal,w,5)
        pin(p+Z*.344,Z,.617,gold,w)
    if code=='CR2':
        p=kneeBezel(s,'oval',tone('79402b'),metal,0,5.233,5.092)
        path=[p+V((x,-1.233+.044*x*x,-.089*x*x)) for x in span(9,-4.211,4.211)]
        rope(path,.287,leather,w,5)
        for j in [-1,1]:pin(p+X*j*2.911+Y*2.69-Z*.84,Z,.464,gold,w,n=6)
    if code=='CR3':
        p=kneeBezel(s,'kite',ivory,metal,0,4.673,5.996)
        rosette(p+Z*.216,Z,4.783,ivory,w,4,.462,metal,ratio=1.274)
    if code=='CR4':
        p=kneeBezel(s,'oval',cloth,metal,0,4.937,4.41)
        hoop(p+Z*.394,Z,2.917,jewel,.369,w,aspect=.831,n=14,begin=pi*.847,end=pi*1.951)
        for j in range(3):
            path=[thighSurface(s,y+2.867+t*2.317-.99*j,t*1.167,.711) for t in span(9,-1,1)]
            ribbon(path,.416,base,w,Z,.479)
    if code=='CR5':
        p=kneeBezel(s,'hex',tone('7a331c'),metal)
        for j in [0,1]:
            kneeLines(s,p+Y*(2.886-1.791*j),gold,-1,.533)
    if code=='CR6':
        p=kneeBezel(s,'kite',base,metal)
        disk(p,Z,3.743,bronze,.427,4,w,1.081,.139)
        gemcut(p+Z*.437,Z,2.896,tone('db4217'),1.177,4,w,metal)
        for a in [-1,1]:
            path=[thighSurface(s,y-3.96+6.119*t,t*1.493*a,.613) for t in span(10)]
            ribbon(path,.491,bronze,w,Z,.43,gold)
    if code=='MR1':
        p=kneeBezel(s,'oval',steel,metal,0,4.91,4.864)
        if s<0:
            for i in range(3):gaiter(s,y+7.97+2.897*i,1.553,tone('cf541b'),bronze,slope=(i-1)*.934,off=.726)
        for j in [-1,1]:pin(p+X*j*3.694+Y*.786-Z*.996,Z,.621,metal,w)
    if code=='MR2':
        gaiter(s,y,2.384,cloth,metal)
        p=thighSurface(s,y,.03,.831)
        disk(p,Z,3.849,bronze,1.171,12,w)
        hoop(p+Z*.913,Z,3.238,gold,.341,w,n=14)
        gemcut(p+Z*1.024,Z,2.435,jewel,1.,7,w,metal)
    if code in ('MR3','MR4'):
        p=kneeBezel(s,'kite' if code=='MR3' else 'hex',base,metal)
        knifePoint(p,s,sil if code=='MR3' else base,metal)
        kneeLines(s,p+Y*.521,metal,1,.41)
        if code=='MR3':gaiter(s,y-8.11,2.734,pearl,sil,-2.623)
    if code=='MR5':
        p=kneeBezel(s,'oval',cloth,metal,0,4.939,4.971)
        for r in [1.316,2.836]:hoop(p+Z*.263,Z,r,metal,.221,w,n=13)
        pin(p+Z*.641,Z,.779,rubine,w,n=7)
    if code=='MR6':
        p=kneeBezel(s,'kite',pearl,gold)
        knifePoint(p,s,ivory,bronze)
    if code=='MR7':
        p=kneeBezel(s,'kite',base,metal)
        for i in range(-2,3):
            q=p+V((1.841*i,3.299-abs(i)*.79,-.349*abs(i)))
            leaf(p-Y*3.282,p.lerp(q,.5)+Z*.347,q,.617,metal,w,Z,bronze,n=4)
        gemcut(p-Y*2.736+Z*.726,Z,1.093,cloth,1.216,4,w,metal,simple=True)
