"""轻甲束带、羽扣与军用号筒。前襟线沿衣面缝制，跨肩绶带接入背部。"""
def hawkPin(x,y,k,c,tip,w,flat=False):
    g=frontNormal(front(x,y))
    if flat:g=Z
    p,n=badgeBase(x,y,2.734*k,depth=1.249,tilt=g,dye=tip,diamond=True)
    p+=n*.614
    e,f,g=frame(n)
    for i in range(3):
        y0=y+.473-i*.696
        def sidePoint(t):
            return x+t*(7.551-i*.843)*k,y0+(5.061-1.319*i)*t-.473*sin(pi*t),1.517+(.619-i*.213)*cos(t*.871)
        ps=relief(sidePoint,12)
        ps[0]=p-f*(i-1)*.437
        drape(ps,lambda t:k*(.133+.817*sin(t*pi)**.861),c,tip,.761)
    ps=[p+g*.791,p+f*2.186*k-e*2.773*k+g*1.316,p-f*.617*k-e*4.626*k+g*.581]
    leaf(*ps,1.29*k,c,w,g,tip,n=8)
    pin(p-e*1.511*k+f*.347*k+g*1.631,n,.293*k,ink,w,n=6)
def rangerDay(w):
    k=1 if F else 1.188
    if seq==1:
        stitchLine(0,0,117.284 if F else 114.618,144.053,2.737*k,5 if F else 4,ivory,tone('932e14'))
        for s in [-1,1]:
            for j in range(11):
                path=relief(lambda t:(s*(4.374+.257*t+.216*sin(j*.81)),116.71+2.483*j+1.191*t,.28),3)
                rope(path,.116,metal,w,4)
    if seq==2:
        surf=engravedStrap((-10.291*k,115.461),(13.263*k,146.183),3.771*k,tone('68331c'),bronze,[],1.282 if F else 3.411)
        for t,r in [(.473 if F else .414,3.628),(.829,3.711)]:
            p=surf(t,0,1.049)
            n=(frontNormal(p)*.724+Z*.581).normalized()
            satchel(p,n,r*k,1.159,tone('a24919'),metal,chestBind(p),-.513,False)
        stitchLine(0,0,137.26 if F else 135.227,142.925,1.674,2,metal,leather)
    if seq==3:
        for j in [-1,1]:
            for y,b,dy in [(139.227,10.403,6.341),(127.926,8.913,6.864)]:
                pts=relief(lambda t:(j*(b*k)*t,y+dy*t**.663,.322),13)
                drape(pts,1.087 if y>130 else .717,ivory,metal,.43)
        stitchLine(7.431*k,10.778*k,121.171,136.237,1.533*k,4,metal,cloth)
        ps=relief(lambda t:(0,115.61+9.271*t,.307),10)
        drape(ps,lambda t:.119+2.091*sin(pi*t),tone('48ba8a'),metal)
    if seq==4:
        for s in [-1,1]:
            start=(-s*(14.687 if F else 16.893),138.163 if F else 132.729)
            end=(s*(13.172 if F else 16.157),146.61)
            surf=engravedStrap(start,end,1.271,base,tone('c998da'),[],.151)
            line=fittedBelt(lambda t:(s*lerp(-9.179,9.334,t)*k,120.763+8.031*t),1.133,patina(base,1.18),metal,16)
            for t in [.041,.945]:
                pin(line(t,0,.216),frontNormal(line(t,0)),.497,sil,w,6)
        y=143.119 if F else 140.122
        for j in [-1,1]:
            path=relief(lambda t:(j*(5.024*t),y+.636*t+1.711*t*t,2.414),9)
            drape(path,lambda t:.281+.68*sin(pi*t),sil,pearl)
        gemcut(front(0,y+.228,2.783),Z,1.663,jewel,1.57,4,w,sil)
    if seq==5:
        surface=engravedStrap((-11.326*k,119.182),(13.031*k,146.374),2.399,leather,bronze,[.329,.586],.131)
        hawkPin(2.18,137.742 if F else 137.356,k,gold,bronze,w)
        buckleFront(0,145.43,3.073,1.139,metal)
        for s in [-1,1]:
            ps=relief(lambda t:(s*k*(7.359+t*3.371),116.168+8.443*t,.379),11)
            drape(ps,.296,leather)
    if seq==6:
        ps=engravedStrap((-13.367*k,136.436 if F else 133.085),(13.493*k,146.613),1.569,tone('f58928'),gold)
        for j in range(5):
            x=(4.211+.573*j)*k;y=118.114+3.716*j
            q=front(x,y,.829)
            n=frontNormal(q);e,f,g=frame(n)
            bevelPoly([q-e*3.121,q-f*3.533-e*1.873,q+e*2.991-f*.31,q+e*2.173+f*2.177,q-e*2.281+f*1.891],g,tone('ce4217'),.917,w,gold,.141,.926,True)
        stitchLine(-1.931,-3.131,116.711,129.216,1.029,3,metal,cloth)
        for i in [0,1]:
            x=(-4.76 if F else -6.841)+(5.379 if F else 3.79)*i
            y=(139.564 if F else 137.917)-5.887*i
            line=relief(lambda t:(lerp(-6.713,x,t),146.731-(146.731-y)*t,1.966),10)
            rope(line,.544,leather,w,5)
            q=line[-1]+Z*.849
            disk(q,Y,1.549,gold,.921,10,w)
            gemcut(q+Z*1.119,Z,.911,jewel,1.,6,w,gold,simple=True)
            sweepHorn([q,q-Y*3.641+X*1.343+Z*2.71,q-Y*5.712-X*1.096+Z*1.913],1.496,ivory,w,n=11,bands=2,trim=gold,tip=bone)
def rangerBreast():
    w=chestBind
    if MIL:rangerNight(w)
    else:rangerDay(w)

def signalTube(p,n,h,r,w):
    e,f,g=frame(n)
    levels=[(-1,.729,.638),(-.958,.996,.883),(-.861,.981,1.301),(-.853,.869,.473),
        (-.633,.862,.816),(.429,.876,1.136),(.633,.919,.596),(.682,1.043,1.263),(.803,.939,.876),(.889,1.009,.441),(.954,1.023,1.14),(1,.861,1.274)]
    def pt(t,k):
        y,diam,val=levels[k]
        return p+f*y*h+r*diam*(e*sin(t)+g*cos(t))
    def dye(t,k):
        c=gold if k<3 or k>6 else tone('c56c28')
        return patina(c,levels[k][2]+.21*cos(3*t-.573)+.116*sin(4*t))
    grating(span(9,0,TAU),list(range(len(levels))),pt,dye,w,True,cap=bronze,finish='hide')
    disk(p+f*h,f,r*.766,bronze,.353,8,w)
    pin(p+f*(h+.249),f,.491,jewel,w,6)
def henryLoops(y,r,c,w,scale=1):
    for s in [-1,1]:
        path=relief(lambda t:(s*(.297+r*sin(t*pi)**.787),y+1.044*scale*sin(2*pi*t)*sin(pi*t),.433+.274*sin(pi*t)),14)
        rope(path,.281*scale,c,w,5)
        pin(path[7],frontNormal(path[7]),.431*scale,c,w,5)
    p=front(0,y,.818)
    disk(p,Z,1.281*scale,bronze,.497*scale,8,w)
    pin(p+Z*.523*scale,Z,.94*scale,c,w,n=7)
def rangerNight(w):
    k=1 if F else 1.181
    if seq==1:
        pillar(0,[115,123,131,140,145],1.494,cloth)
        for y in ([117.511,122.862,130.783,137.631,142.95] if F else [116.632,125.239,132.827,140.526]):
            p=front(0,y,1.108)
            disk(p,Z,1.534,bronze,.627,10,w)
            pin(p+Z*.596,Z,1.173,gold,w,n=8)
        y=134.296 if F else 128.643
        for j in [-1,1]:
            path=[]
            for i in range(3):
                x=j*(6.497+2.974*i)*k
                p=front(x,y,1.749)
                n=frontNormal(p)
                g=(V((n.x*.91,.027,n.z))+.73*Z).normalized()
                signalTube(p,g,5.411*k,1.417 if F else 1.576,chestBind(p))
                path.append(p+g*1.686)
            left=front(j*4.476*k,y,.314)
            right=front(j*14.202*k,y,.412)
            ps=[left,path[0]-X*j*1.692]+path+[path[-1]+X*j*1.173,right]
            ribbon(ps,1.336,cloth,w,Z,.741,metal)
            for p in [left,right]:pin(p+Z*.367,frontNormal(p),.641,gold,w,n=6)
            for p in path:pin(p+Z*.751,Z,.464,metal,w,n=5)
        y=142.621 if F else 140.563
        x=10.921*k
        p,n=badgeBase(x,y,3.319,.354,.483,dye=gold)
        e,f,g=frame(n)
        bevelPoly([p+e*i+f*v for i,v in [(-5.174,-1.531),(3.251,-1.421),(5.07,1.338),(-3.216,1.472)]],n,tone('f2780c'),.697,w,gold,.129,.164)
    if seq==2:
        pillar(0,[114,121,129,137,145],.44,tone('42302a'))
        for i,y in enumerate([115.366,120.546,125.517,130.846,136.431,140.869,145.013] if F else [116.913,123.074,129.786,136.092,142.561]):
            r=min(11.321,(7.033+.816*i)*k)
            henryLoops(y,r,metal,w,k)
    if seq==3:
        for y in ([119.296,125.933,133.591,140.614] if F else [119.756,128.013,136.933]):
            p=front(-.641,y,.623)
            q=front(4.076,y,.466)
            ps=relief(lambda t:(lerp(-.812,4.513,t),y+.071*t,.62),9)
            drape(ps,1.26,metal,sil,.684)
            pin(q+Z*.683,frontNormal(q),1.046,metal,w)
            r=p+Z*1.667
            tooth=[r+X*.514,r-X*2.91+Y*1.43+Z*.899,front(-4.041,y-.624,2.486),front(-6.216,y-2.126,1.192)]
            sweepHorn(tooth,1.389,sil,w,Z,1,metal,11,8)
        for s in [-1,1]:
            ps=relief(lambda t:(s*(8.117*k+2.296*t),116.443+14.361*t,.592),20)
            braid(ps,.523,pearl,metal,w,4)
    if seq==4:
        pillar(0,[114.211,119,126,134,144.636],.614,metal)
        for i in range(14):
            p=front(0,116.112+2.151*i,.929)
            pin(p,Z,.364,sil,w,n=5)
        y=136.997 if F else 133.531
        for s in [-1,1]:
            for j in [0,1,2]:
                radiantFork(.176*s,y-.931*j, s*k*(11.573-j*2.763),5.944-j*.761,-.366,1.009,sil,w,1.089-j*.181,metal)
            ps=relief(lambda t:(s*(3.194+7.877*t)*k,y-7.179+18.891*t, .289),15)
            drape(ps,.794,base,metal)
            for p in [ps[1],ps[13]]:
                disk(p,frontNormal(p),1.627,metal,.751,4,w,1.149)
                gemcut(p+Z*.717,frontNormal(p),1.124,cloth,1.1,4,w,sil,simple=True)
        p,n=badgeBase(0,y,2.657,1.539,1.113,diamond=True,dye=sil)
        rosette(p+n*.173,n,2.367,sil,w,4,.59,jewel,ratio=1.57)
    if seq==5:
        y=143.911 if F else 140.749
        for v in ([116.267,122.802,128.171] if F else [115.611,119.121,124.766]):
            buckleFront(0,v,3.279,.993,metal)
        wrappedKnot(front(0,y,1.674),Z,tone('e11d1d'),3.281,w,gold)
        for s in [-1,1]:
            ps=relief(lambda t:(s*(.757+1.046*sin(t*2.76)),y-3.689*t,1.394),8)
            rope(ps,.526,base,w,6)
            fringe(ps[-1]+Z*1.374,Z,9.066,base,gold,1.196,w,6)
        for j in range(3):
            path=relief(lambda t:(k*(5.317+6.114*t),y-j*2.731+2.492*t,.552),8)
            drape(path,.697,metal,bronze)
    if seq==6:
        for v in ([118.926,124.782,140.756] if F else [120.993,140.62]):
            henryLoops(v,4.269,gold,w,.98)
        heights=(126.119,144.817) if F else (124.187,144.191)
        surf=engravedStrap((-11.636*k,heights[0]),(14.673*k,heights[1]),3.214*k,cloth,metal)
        ps=[surf(t,0,.134) for t in span(15,.034,.731)]
        rope(ps,.209,metal,w,5)
        for i in range(5):
            t=.101+.119*i
            for s in [-1,1]:
                path=[surf(t+.109*u,.463*s*u,.242) for u in span(6)]
                drape(path,lambda u:.053+.347*sin(u*pi),metal)
        q=surf(.779,0,1.377)
        n=frontNormal(q)
        rosette(q,n,4.632,metal,w,12,.723)
        disk(q+n*.871,n,2.773,cloth,.41,11,w)
        gemcut(q+n*1.291,n,1.896,jewel,1.161,6,w,metal,simple=True)
    if seq==7:
        y=140.99 if F else 137.19
        for j in [-1,1]:
            for i in range(5):
                dx=([13.66,15.129,14.644,11.617,8.477] if F else [15.719,18.049,17.62,15.316,12.221])[i]
                dy=([5.041,2.811,-.814,-3.931,-7.319] if F else [7.511,4.021,0,-4.319,-8.519])[i]
                ps=relief(lambda t:(j*(2.879+dx*t*.846),y+dy*t+(.697*i-1.224)*sin(pi*t),.437),14)
                drape(ps,lambda u:.143+.396*sin(pi*u)**.481,metal,bronze)
        p,n=badgeBase(0,y,4.033,.776,.687,dye=gold)
        disk(p,n,4.152,metal,1.351,18,w,.8)
        hoop(p+n*1.204,n,3.671,gold,.341,w,.781,n=20)
        gemcut(p+n*1.141,n,3.256,jewel,.821,10,w,metal)
        pillar(0,[115,123,133,y-3.51],.551,metal)
        for v in ([118.471,123.961,130.523] if F else [116.687,121.476,126.534]):
            buckleFront(0,v,4.211,.919,metal)
