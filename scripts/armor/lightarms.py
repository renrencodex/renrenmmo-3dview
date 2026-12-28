"""游侠的肩披。薄片沿握弓方向倾斜，预留后拉弓弦的前臂空间。"""
def falconMantle(a,upper,lower,wire,kind):
    # The front slot is shorter and each row shifts by half of a feather.
    s=a.s;w=a.w
    for i in [1,0]:
        count=8 if i==1 else 7
        dye=lower if i==1 else upper
        for j in range(count):
            phi=-.194+.422*j+.216*(1-i)
            outward=a.n(phi)
            start=a.at(phi,.418+.231*(1-i),.686 if i else 1.353)
            l=6.42+i*3.156+4.81*sin(phi)+1.211*cos(9*phi)
            control=a.at(phi+.176,.116,4.776-.462*i)+a.sideAxis*1.326
            tip=a.at(phi+.491,.024,3.63-.614*i)-Y*l+a.sideAxis*(3.076 if kind in ('wing','gold') else 1.247)
            c=patina(dye,.981+.093*sin(j*2.143))
            if kind=='wing' and not i and j<3:
                quill([start,control,tip],2.833,c,wire,w,outward,6,False,wire)
            else:
                leaf(start,control,tip,3.016,c,w,outward,wire if kind in ('gold','scale') else None,1.209,7)
                if not i or j%2==0:
                    rope(arc([start+outward*.413,control+outward*2.411,tip],6),lambda t:.041+.184*sin(t*pi),wire if kind!='owl' else patina(c,1.21),w,4)
def oakShoulder(a):
    s=a.s;w=a.w
    for j in range(9):
        t=-.194+.394*j
        p=a.at(t,.286,.176)
        n=a.n(t)
        for i in [1,0]:
            b=a.at(t,.001,3.417+.41*(1-i))-Y*.119
            end=p-Y*(9.292+3.486*i+1.79*sin(t))+n*(3.849-1.756*i)+a.sideAxis*1.33
            leaf(p,b,end,2.923,cloth if i==0 else patina(cloth,.763),w,n,patina(cloth,1.123),1.22,5)
        q=a.at(t,.836,.711)
        tip=a.at(t+.166,.044,2.833)-Y*(2.16+.886*cos(9*t))
        leaf(q,p+n*3.09,tip,3.84,base,w,n,metal,1.14,6)
        rope(arc([q,p+n*5.372,tip],7),lambda u:.051+.141*sin(u*pi),metal,w,4)
def sailWing(a,p,n):
    w=a.w;s=a.s
    e,f,g=frame(n);e*=s
    # Four fingers, a scalloped skin, and joined strips of riveted leather.
    rays=[(18.994,2.66),(17.348,-3.331),(13.634,-9.173),(6.289,-14.661)]
    def fn(i,u):
        x,y=rays[i]
        return p+(e*x+f*y)*u+g*(1.943*sin(pi*u)-3.826*u*u+.587)
    for k in range(3):
        def sail(t,u):
            b=(1.-.146*sin(t*pi)*u**1.59)*u
            return fn(k,b).lerp(fn(k+1,b),t)+g*(1.061*sin(t*pi)*sin(u*pi))
        grating(7,[.06,.21,.4,.62,.81,.93,1],sail,lambda t,u:patina(base,.526+.54*sin(t*pi)+.147*u),w,rev=s<0,finish='weave')
        rope([sail(t,1) for t in span(7)],.231,metal,w,4)
    for k in range(4):
        path=[fn(k,t)+g*.13 for t in span(9)]
        ribbon(path,lambda t:.673-.427*t,metal,w,g,.41,sil)
        for t in [.563,.81]:
            pin(fn(k,t)+g*.539,n,.269,cloth,w,5)
    gemcut(p+n*1.53,n,2.667,jewel,1.,9,w,metal)
def arrowTarget(q,n,r,w):
    e,f,g=frame(n)
    for d in [0,1]:rope([q-g*.26-(f if d else e)*r*1.43,q-g*.26+(f if d else e)*r*1.43],r*.081,metal,w,6)
    hoop(q,n,r,metal,r*.154,w,n=16)
    pin(q+g*.26,n,r*.29,jewel,w,7)
def lightArms(a):
    s=a.s;w=a.w;out=a.sideAxis
    p=a.at(.203,.439,.781);n=a.n(.203,.347)
    g=metal;e,f,d=frame(n)
    if not MIL:
        if seq==1:
            oakShoulder(a)
            pin(p+n*2.891,n,1.19,g,w,8)
        if seq==2:
            hemBells([a.at(t,.056,.741) for t in span(14,-.136,3.11)],lambda t:a.n(3.271*t-.136),7.336,metal,bronze,w)
            q=a.at(-.179,.513,.61)
            path=[a.at(.71,t,.393) for t in span(9,.06,1)]
            ribbon(path,2.17,leather,w,a.n(.71,.441),.971,metal)
            for t in [.289,.612]:
                pin(a.at(.71,t,1.381),a.n(.71,t),.64,g,w,6)
            quill([q,q+Z*2.187-Y*6.184,q+Z*2.44-out*1.471-Y*14.063],2.244,rubine,bronze,w,n,8)
            hoop(q,n,1.286,g,.314,w,n=12)
        if seq==3:
            for i,c in enumerate([bone,cloth,base]):
                u=.19+.239*i
                q=a.at(-.273,u,1.117+i*.137)
                control=a.at(.971,u,5.417-i*.657)+Y*(1.661+i*1.117)
                tip=a.point(16.771+i,6.77*i-9.847,2.041-i*2.613)
                leaf(q,control,tip,3.717,c,w,a.n(.511,.379),metal,1.57,9)
                pin(q,n,.941,g,w,n=7)
        if seq==4:
            falconMantle(a,base,cloth,tone('87558b'),'owl')
            # The shoulder emblem tapers to a point under the wrapped rim.
            crescent(p+d*2.936+Y*1.884,n,3.587,tone('cea1f8'),w,.09,tip_floor=0.)
            pin(a.at(1.467,.21,1.841),a.n(1.467),.873,g,w)
        if seq==5:
            falconMantle(a,bone,base,sil,'wing')
            for j in range(2):
                path=[a.at(t,.697-j*.471,.278) for t in span(16,-.771,2.239)]
                ribbon(path,1.169,ivory,w,lambda t:a.n(-.771+3.01*t,.39),.737,gold)
            gemcut(p+d*1.931,n,1.719,gold,1.06,7,w,metal,simple=True)
        if seq==6:
            falconMantle(a,base,leather,g,'scale')
            for t in [.062,.624]:
                q=a.at(t,.02,3.669)-Y*1.53
                sweepHorn([q,q+Y*(-5.39)+Z*2.981,q-Y*10.511+out*2.47-Z*.117],1.89,ivory,w,bands=3,trim=jewel,n=10,sides=7)
                pin(q+Z*.93,a.n(t),.887,metal,w,n=6)
    else:
        if seq==1:
            # A broad orange recognition band on two articulated plates.
            for i,t in enumerate([.61,.366]):
                path=[a.at(v,t,.28) for v in span(21,-.663,3.514)]
                ribbon(path,1.09,tone('db6633') if i==0 else base,w,lambda u:a.n(4.177*u-.663,.423),.776,g)
            t=.39
            p=a.at(t,.054,1.663)-Y*3.887
            n=a.n(t)
            disk(p,n,4.339,patina(base,.581),.914,8,w,.86)
            arrowTarget(p+n*.931,n,1.966,w)
        if seq==2:
            capelet(a,[cloth,patina(cloth,.736)],gold,2,14,1.017,high=-2.711)
            disk(p+n*1.327,n,4.431,patina(cloth,.773),3.446,12,w)
            wheelHub(p+n*2.932,n,5.165,gold,bronze,w,5)
        if seq==3:
            tufts(a,pearl,spot=True,num=18)
            for j in range(3):
                q=a.at(.159+j*.279,.884,.211)
                tip=a.at(.411+j*.317,.106,1.673)
                leaf(q,q+out*2.467+Z*2.1,tip,1.194,sil,w,a.n(.447,.421),steel,.917)
            for j in range(2):
                path=arc([a.at(.247,.141,1.43),a.at(.961,.03,5.74)-Y*(10.31-4.94*j),a.at(1.891,.236,.861)],16)
                braid(path,.571,ivory,metal,w,4)
            q=a.at(.251,.173,2.21)
            gemcut(q,n,1.93,sky,1.18,4,w,g)
            fringe(q-Y*1.718,n,7.767,cloth,sil,1.641,w,6)
        if seq==4:sailWing(a,p,n)
        if seq==5:
            q=p+n*1.936
            e,f,d=frame(n)
            pts=[q+(x*e+y*f) for x,y in [(-6.162,5.141),(0,7.663),(6.161,5.141),(2.777,-3.921),(0,-6.116),(-2.777,-3.921)]]
            bevelPoly(pts,n,cloth,1.223,w,g,.121,.11)
            for i in range(3):
                p0=q+f*(4.316-.976*i)+n*.89
                ribbon([p0-e*2.297,p0+e*2.297],.321,g,w,n,.361)
            for i,c in enumerate([g,rubine,g]):
                disk(q-f*2.47+n*(1.116+.352*i),n,3.11-.773*i,c,.547,12,w)
            pin(q-f*2.47+n*2.43,n,.716,jewel,w,8)
            hemBells([a.at(t,.081,.981)-Y*7.914 for t in span(11,.113,3.211)],lambda t:a.n(.113+t*3.091),5.91,g,bronze,w)
        if seq==6:
            tufts(a,ivory,num=16)
            for t in span(5,.013,2.81):
                q=a.at(t,.036,1.013)-Y*3.271
                n0=a.n(t)
                sweepHorn([q,q+n0*3.296-Y*4.13,q+n0*.23-Y*(9.17+3.311*sin(t))],2.111,ivory,w,bands=2,trim=g,n=9,sides=7)
            p0=p+n*1.411
            disk(p0,n,5.427,cloth,.787,13,w,.89)
            pawRelief(p0+n*.937,n,4.429,g,w)
        if seq==7:
            falconMantle(a,gold,tone('e18912'),ivory,'gold')
            p0=p+n*2.939+Y*1.249
            disk(p0,n,4.17,cloth,.966,16,w)
            rosette(p0+n*.817,n,3.98,gold,w,12,.713,tone('fea217'))
            for t in span(6,-.114,2.78):
                q=a.at(t,.149,4.789)
                gemcut(q,a.n(t),1.196,tone('1ca4b0'),1.671,5,w,g,simple=True)
