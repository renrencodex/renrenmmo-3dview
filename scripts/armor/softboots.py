"""施法者和斥候的软靴。脚背以细边、鞋眼和鞋面刺绣为主。"""
def sideDrop(l,a,y,h,c,edge,off=.814):
    p=l.shaft(a,y,off);n=l.norm(a)
    hoop(p,n,.783,edge,.217,boot,n=9,aspect=1.263)
    fringe(p-Y*.713+n*.274,n,h,c,edge,1.14,boot,5)
def waveStitch(l,z,r,c):
    path=[]
    for t in span(19,-1.417,1.417):
        q=l.upper(t,z+r*cos(4.941*t),.221)
        path.append(q)
    rope(path,.217,c,boot,4,look=Y)
def thornToe(l,c,gilt,mark=True):
    for j in [-1,1]:
        path=[]
        for t in span(17):
            a=pi*(-.141+2.33*t)
            k=1.-t*.783
            q=l.upper(j*(.533+.597*k*cos(a)),8.414+3.79*k*sin(a),.351)
            path.append(q)
        ribbon(path,lambda t:.139+.271*sin(t*pi),c,boot,Y,.414,gilt)
    l.welt(12.764,gilt,-1.027,.284,.249)
    if mark:
        p=l.upper(0,11.649,.611)
        gemcut(p,V((0,.816,.391)),1.371,jewel,1.861,4,boot,gilt,up=Z)
def cloudCuff(l,a,p):
    n=l.norm(a)
    e,f,g=frame(n)
    for i in [-1,1]:
        q=p+e*i*1.511
        curlingStem(q,n,1.634,gold,boot,i)
    rope([p+Y*.747,p-Y*1.636],.344,gold,boot,5)
    gemcut(p+Z*.526,n,1.18,jewel,1.371,6,boot,gold,simple=True)
def mageTread(l):
    p=l.shaft(0,TOP-6.119,1.167)
    s=l.s;n=Z;c=l.c;g=l.ed;w=boot
    if code=='CM1':
        a=l.strap(TOP-4.627,3.53,tone('dec8b1'),gold,lambda a:.869*abs(sin(a)),.733)
        for i in range(-2,3):
            t=.727*i
            rosette(a(t,-.341,.236),l.norm(t),1.314,gold,w,6,.34)
        l.laces(12.481,TOP-9.852,.467,gold,bronze,5)
        l.sabaton(10.661,14.741,bronze,gold,.317,1.429,flute=True)
        for i in range(8):
            y=16.787+2.37*i
            a=1.269-.217*sin(i*.542)
            pin(l.shaft(a,y,.133),l.norm(a),.233,gold,w,5)
    if code=='CM2':
        iceCuff(l)
        q=l.shaft(0,TOP-11.191,.716)
        for i in range(6):
            a=TAU*i/6
            d=V((sin(a)*s,cos(a),0))
            h=V((cos(a)*s,-sin(a),0))
            v=q+d*4.039-Z*(d.x*d.x*.97)
            rope([q,v],.244,sil,w,5)
            for j in [-1,1]:
                rope([q+d*2.143-Z*.13,v+h*j*.881-d*.669],.143,pearl,w,4)
        gemcut(q+Z*.234,Z,1.53,jewel,1.13,6,w,sil)
        for j in [-1,1]:
            path=[l.shaft(j*(1.046*t**1.493+.041),lerp(13.661,29.604,t),.574) for t in span(10)]
            ribbon(path,lambda t:.217+.631*sin(pi*t),pearl,w,l.norm(.52*j),.537,sil)
            for y in [15.711,21.666,28.328]:
                pin(l.shaft(j*.914,y,.536),l.norm(j*.914),.569,sil,w,n=6)
        l.sabaton(10.11,14.891,tone('7894c1'),sil,.361,1.11)
        waveStitch(l,10.31,.811,sil)
    if code=='CM3':
        for j in [-1,1]:
            a=l.strap(27.346+4.313*j,2.316,tone('368651'),gold,6.16*j,.567+.144*j)
            q=l.shaft(.941*j,TOP-5.692,1.171)
            r=l.shaft(-.529*j,TOP-12.676,1.316)
            leaf(q,p+Y*.711+Z*1.376,r,1.473,tone('7bb35e'),w,l.norm(.39*j),gold,.637,7)
        p=l.shaft(.516,TOP-9.133,1.716)
        pin(p,l.norm(.516),1.109,gold,w,8)
        gemcut(p-Y*3.171+Z*.433,l.norm(.622),1.119,jewel,2.214,6,w,gold)
        for j in [-1,1]:
            path=[l.upper(j*(.163+.753*t),lerp(11.438,.179,t),.273) for t in span(9)]
            rope(path,.247,gold,w,4)
            for i in [2,4,6]:
                q=path[i]
                leaf(q,q+Y*.341-X*s*j*.791,q+Z*1.661-X*s*j*.894,.427,cloth,w,Y,gold,n=4)
    if code=='CM4':
        for i in range(3):
            a=l.strap(TOP-5.77-i*7.291,2.461,base if i%2 else tone('913790'),metal,4.936*(-1)**i,.433+.077*i)
            if i%2==0:
                for x in [.074,.343,.61]:
                    path=[a(x+t*.103,t,.149) for t in [-.471,.471]]
                    rope(path,.213,ivory,w,4)
        for j in [-1,1]:
            path=[l.upper(j*t,9.59-5.246*t,.437) for t in span(9,0,1.418)]
            ribbon(path,.737,cloth,w,Y,.496,metal)
        l.welt(11.521,metal,-.671)
    if code=='CM5':
        l.ripple(TOP-8.876,ivory,7.473,0,.57,.456,1.61)
        for j in [-1,1]:
            path=[]
            for i in range(11):
                a=1.877*j*i/10.
                q=l.shaft(a,15.967+4.691*(i/10.)**1.126,.641)
                path.append(q)
                pin(q,l.norm(a),.556 if i%2 else .454,pearl,w,n=5)
            rope(path,.146,ivory,w,4)
        p=l.shaft(0,18.61,1.129)
        crescent(p,Z,2.731,ivory,w,-.431)
        rosette(l.shaft(0,29.731,.677),Z,2.529,ivory,w,8,.29,jewel,ratio=1.51)
        for a,y,r in [(-.714,34.194,1.376),(.551,26.016,.781),(.97,32.613,1.131)]:
            rosette(l.shaft(a,y,.514),l.norm(a),r,ivory,w,4,.363)
        thornToe(l,metal,pearl,False)
    if code=='CM6':
        for j in range(3):
            l.ripple(TOP-11.32-j*9.491,metal,7.76,2.676*(-1)**j,.47,.579,1.876,bronze)
        p=l.shaft(0,TOP-8.676,.874)
        disk(p,Z,2.221,bronze,.761,12,w)
        rosette(p+Z*.436,Z,3.63,gold,w,9,.467,jewel)
        for j in [-1,1]:
            a=.611*j
            path=[l.shaft(a+.236*sin(8.73*t),lerp(12.817,TOP-13.251,t),.697) for t in span(17)]
            ribbon(path,.327,gold,w,l.norm(a),.431)
            for q in path[3:-1:4]:
                leaf(q,q+Y*1.533+Z*.433,q+Y*2.839+X*1.741*j*s,.763,bronze,w,l.norm(a),metal,.53,4)
        thornToe(l,metal,bronze)
    if code=='MM1':
        a=l.trimTab(lambda a:14.341+9.381*abs(a),TOP-1.676,tone('2a2028'),bronze,.914,.367,.426,False,-1.767)
        for i in range(3):
            h=TOP-7.363-i*5.396
            q=l.shaft(.463,h,1.07)
            pin(q,l.norm(.463),.892,ivory,w,n=7)
        for j in [1,-1]:
            path=[l.shaft(t*.673,TOP-10.236-t*2.464*j,1.116+.14*j) for t in span(9,-1,1)]
            rope(path,.364,rubine,w,5)
        for i in range(5):
            a=1.117+.151*i
            p=l.shaft(a,TOP-2.143,.783)
            q=l.shaft(a,TOP-14.361+i*1.496,1.164)
            ribbon([p,p.lerp(q,.46)+X*s*.741,q],.611,bone,w,l.norm(a),.453,bronze)
        l.welt(9.631,bronze,-.741,.27)
    if code=='MM2':
        l.strap(TOP-4.263,3.181,tone('7a2f17'),gold,lambda a:-2.156*max(0,cos(a))**5,.546)
        p=l.shaft(0,TOP-5.631,1.136)
        rosette(p,Z,2.671,gold,w,8,.274,metal)
        for j in [-1,1]:
            q=l.shaft(j*.914,TOP-4.733,1.196)
            rosette(q,l.norm(.914*j),1.684,gold,w,6,.417)
            l.reed(j*.757,12.917,TOP-7.61,.164,metal,.234)
        l.strap(15.116,1.357,base,gold)
        q=l.shaft(.879,15.321,1.414);n=l.norm(.879)
        hoop(q,n,3.474,gold,.344,w,n=15)
        rosette(q,n,4.183,metal,w,8,.21,jewel)
        l.welt(10.577,gold,-1.326)
    if code=='MM3':
        l.strap(TOP-3.987,2.133,base,sil,lambda a:1.762*sin(a),.667)
        path=l.reed((.467,.577),13.241,TOP-5.159,.266,steel,.291)
        for i in range(5):
            pin(path(.137+i*.171)+l.norm(.47)*.413,l.norm(.516),.596,sil,w,7)
        l.reed(-.663,13.431,TOP-5.227,.393,sil,.233,steel)
        q=l.shaft(.436,TOP-3.896,1.344)
        curlingStem(q,l.norm(.436),1.563,sil,w,s)
        l.sabaton(8.219,14.741,base,sil,.387,1.497)
        l.welt(8.473,sil,-1.316,.337)
        p=V((l.x,3.184,-9.111))
        if F:gemcut(p-X*s*.517,radial(s*1.367),2.726,jewel,1.139,5,w,sil,simple=True)
    if code=='MM4':
        l.ripple(TOP-7.334,metal,5.712,0,.841,.743,1.461,sil)
        for i in range(3):
            p=l.shaft(.113,TOP-6.187-i*8.433,.766)
            gemcut(p,Z,2.856-.31*i,jewel if not i else metal,1.717,4,w,sil)
        for j in [-1,1]:
            path=[l.shaft(.887*j*(1.-t),14.723+t*9.136,.487) for t in span(9)]
            rope(path,.473,sil,w,5)
        for i in [-1,1]:
            path=[l.upper(i*(1-t)*1.263,8.114+4.333*t,.424) for t in span(8)]
            ribbon(path,.771,metal,w,Y,.411,sil)
    if code=='MM5':
        l.ripple(TOP-6.713,gold,4.991,0,.476,.553,1.673)
        rosette(l.shaft(.0,TOP-8.716,.84),Z,2.576,gold,w,8,.216,metal,ratio=1.274)
        p=l.shaft(0,21.581,.881)
        wrappedKnot(p,Z,rubine,2.276,w,gold)
        for j in [-1,1]:
            sideDrop(l,j*.266,20.153,7.177,rubine,gold,1.129)
            path=[l.shaft(j*.979,14.389,.386),l.upper(j*1.141,.658,.54),l.upper(j*.704,5.676,.431)]
            ribbon(arc(path,6),.516,gold,w,l.norm(.621*j),.511,bronze)
        l.sabaton(9.16,14.163,gold,bronze,.381,1.891)
    if code=='MM6':
        q=l.shaft(.574,TOP-7.139,1.036)
        cloudCuff(l,.574,q)
        sideDrop(l,.593,TOP-9.233,7.641,cloth,bronze)
        l.ripple(16.863,gold,4.551,1.943,.51,.661,1.794)
        l.ripple(28.931,gold,6.413,1.449,.383,.637,1.877)
        thornToe(l,tone('56876c'),gold,False)
    if code=='MM7':
        l.strap(TOP-4.636,2.284,base,gold,lambda a:-2.211*max(0,cos(a))**4,.487)
        p=l.shaft(0,TOP-7.026,1.386)
        gemcut(p,Z,1.812,jewel,1.653,4,w,gold)
        l.laces(13.649,TOP-10.344,.51,gold,metal,4)
        p=l.upper(.34,3.673,.716)
        gemcut(p,V((s*.35,.669,.691)),1.533,jewel,1.771,4,w,gold,up=Z)
        l.sabaton(9.716,14.618,metal,bronze,.453,1.913)
def scoutTread(l):
    c=l.c;s=l.s;w=boot;edge=l.ed
    if code in ('CR1','CR3','CR4','CR6'):
        for j in [-1,1]:
            h=24.387 if code!='CR1' else 21.718
            x=10.931 if code!='CR1' else 6.374
            color=cloth if seq==1 else base if seq in [3,4] else leather
            strap=l.strap(h,1.856 if seq!=6 else 1.636,color,edge,x*j,.62+.249*j,seq==4 and j>0,.973)
            if code=='CR6':
                a=.611
                n=l.norm(a)
                q=strap(a,0,.286)
                hoop(q,n,1.387,gold,.421,w,n=10)
                pin(q+n*.411,n,.876,jewel,w,n=6)
                sweepHorn([q,q-X*s*.743-Y*2.437+n*1.473,q+X*s*1.241-Y*5.431+Z*.671],.949,ivory,w,n=9,sides=6)
    if code=='CR1':
        a=l.strap(TOP-4.117,3.527,base,bronze,lambda a:-1.983*max(0,cos(a))**2,.571)
        path=[a(.239,t,.097) for t in span(6,-1,1)]
        rope(path,.176,ivory,w,4)
        for v in [.24,.61,.981,1.449]:
            pin(a(v,-.573,.161),l.norm(v),.391,gold,w,5)
        for i in [-1,1]:
            path=[l.upper(i*.991,z,.236) for z in span(13,-1.417,12.478)]
            rope(path,.227,bronze,w,5,look=Y)
            for j in range(11):
                rope([path[j],path[j].lerp(path[j+1],.573)],.114,ivory,w,4)
    if code=='CR2':
        a=l.strap(TOP-4.937,4.261,tone('c67b38'),bronze,lambda a:-1.791*max(0,cos(3*a))**5,.694)
        for j in [-1,0,1]:
            p=a(j*.113,-.434,.119)
            q=a(j*.474,.291,.241)
            leaf(p,p.lerp(q,.5)+Z*.287,q,.563,tone('56251b'),w,Z,n=4)
        l.laces(12.436,TOP-9.899,.36,bone,bronze,6,True,.197)
        l.welt(8.51,leather,-1.173,.412)
        for a in [-1.913,1.913]:
            l.reed(a,11.811,TOP-6.516,.267,leather,.116)
    if code=='CR3':
        l.ripple(TOP-6.181,ivory,4.477,2.,1.284,.619,1.716,bronze)
        l.ripple(TOP-8.001,pearl,4.916,-2.61,.872,.836,1.586,bronze)
        l.strap(13.561,1.277,base,bone,1.166)
        l.welt(3.091,ivory,-1.246,.473)
        l.welt(9.233,base,-1.063,.364)
    if code=='CR4':
        l.strap(TOP-4.467,2.371,base,metal,lambda a:-3.072*max(0,cos(a))**3,.387)
        for j in [-1,1]:
            path=[l.upper(a,5.771+2.773*j*a,.501+.076*j) for a in span(10,-1.316,1.316)]
            ribbon(path,.843,base,w,Y,.413,metal)
        l.reed(-1.674,12.311,TOP-.521,.347,base,.513,metal)
    if code=='CR5':
        for i in range(2):
            for j in range(7):
                a=-1.929+j*.599+i*.137
                p=l.shaft(a,TOP-2.14,.581)
                q=l.shaft(a+.467,TOP-6.881,1.731+i*.556)
                r=l.shaft(a+.269,TOP-11.691+4.216*i+.849*abs(a),1.34+.716*i)
                leaf(p,q,r,2.03,steel if not i else bone,w,l.norm(a+.27),pearl if not i else ivory,.846,6)
        l.strap(TOP-1.381,1.416,leather,metal,.634,1.217)
        p=l.shaft(.894,TOP-2.166,2.117);n=l.norm(.894)
        pin(p,n,.896,gold,w,7)
        for i in range(3):
            l.ripple(17.144+4.121*i,steel,-2.196,1.549*(-1)**i,.691,.457,1.724,base)
        l.strap(13.941,2.24,c,bronze,2.476,.411,True,1.019)
        l.sabaton(1.611,6.043,c,bronze,.361,1.679)
    if code=='CR6':
        for j in range(3):
            l.ripple(TOP-3.769-j*3.011,base,3.732,1.179*(-1)**j,1.283,.941-.276*j,1.416,metal)
        for i in range(3):l.sabaton(.531+4.061*i,5.196+4.264*i,base,bronze,.457,1.384)
        l.welt(12.311,gold,-.871,.249)
    if code=='MR1':
        l.strap(TOP-3.074,2.039,c,bronze,-.764,.43)
        for j in [-1,1]:
            for i in range(2):
                a=j*1.031
                pin(l.shaft(a,TOP-3.986+i*1.936,1.146),l.norm(a),.633,gold,w,6)
        l.reed(1.414,TOP-9.333,TOP-.629,1.31,tone('dc571b'),.939,bronze)
        l.laces(11.737,TOP-6.317,.673,gold,bronze,5,True,.431,False)
        for z in [2.184,5.146]:
            l.welt(z,tone('c2621c'),-.856,.331,.46)
        l.sabaton(9.171,14.674,graphite,bronze,.46,.894)
    if code=='MR2':
        l.strap(TOP-3.121,2.591,tone('c98337'),gold,lambda a:1.846*sin(2*a),1.141)
        l.strap(26.689,1.934,cloth,gold,5.779,.633)
        for j in [-1,1]:
            l.ripple(20.753+j*2.12,bronze,2.461,-2.378,.377,.387,1.413)
        l.strap(14.443,1.687,leather,gold,.426,.591,True,.983)
        l.spurs()
        l.welt(8.316,bronze,-.709,.427)
    if code=='MR3':
        iceCuff(l,True,pearl)
        l.laces(13.943,TOP-8.161,.837,pearl,steel,3,True,.448)
        l.strap(13.163,.934,base,sil,.274,.671)
        l.sabaton(3.436,10.891,base,steel,.271,1.071)
        waveStitch(l,10.623,1.011,ivory)
    if code=='MR4':
        a=l.trimTab(14.669,TOP-4.841,base,sil,(.457,1.013),.676,.381,True,-1.516)
        for j in [-1,1]:
            path=[a(j*(.114+.699*t),.271+.683*t,.377) for t in span(11)]
            ribbon(path,lambda t:.361+.413*sin(t*pi),metal,w,Z,.416,sil)
        for i in range(3):l.ripple(25.441+5.126*i,cloth,4.551,0,.444,.938,1.013)
        l.ripple(TOP-6.811,metal,4.793,0,.811,1.214,1.241,sil)
        l.strap(14.346,1.876,base,metal,2.17,.433)
        n=l.norm(1.389);p=l.shaft(1.389,16.414,.921)
        disk(p,n,2.314,sil,.914,13,w)
        gemcut(p+n*.483,n,1.493,jewel,1.,7,w,metal)
        for i in range(3):
            q=p-Z*(3.991-i*.571)+Y*(3.878-i*2.136)
            leaf(p,p.lerp(q,.53)+n*1.219,q,.716,sil,w,n,metal,n=5)
        for i in range(2):l.sabaton(1.327+4.117*i,6.019+4.19*i,c,edge)
    if code=='MR5':
        for i in range(3):
            l.ripple(TOP-8.174-3.534*i,base if i%2==0 else bronze,6.331,0,1.271,.954-.149*i,1.364,gold)
        l.reed(.0,15.77,TOP-5,.316,gold,.737)
        l.strap(14.376,3.141,base,gold,-.637,.657)
        l.strap(14.05,.327,base,bronze,-.611,1.139)
        l.spurs(2.091)
        l.welt(3.307,gold,.416,.49)
        for s0 in [-1,1]:
            path=[l.upper(s0*1.234*t,13.517-4.117*t,.391) for t in span(7)]
            ribbon(path,.673,gold,w,Y,.523,bronze)
    if code=='MR6':
        l.strap(TOP-3.317,2.846,bone,gold,lambda a:-3.*max(0,cos(a))**3,.54)
        l.reed(.133,12.67,TOP-3.617,.66,cloth,.366,metal)
        for i in range(3):
            h=TOP-7.43-i*6.334
            l.strap(h,.549,leather,bronze,.479,.481)
            p=l.shaft(.291,h,1.021)
            n=l.norm(.291)
            hoop(p,n,1.239,gold,.443,w,n=11)
            sweepHorn([p-Y*.497,p-X*s*2.182-Y*.124+n*1.091,p-X*s*3.527-Y*2.316+n*.913,p-X*s*4.173-Y*4.611],1.247,ivory,w,n=7,sides=6,bands=1,trim=bronze)
        l.welt(10.971,gold,-1.611,.42)
        waveStitch(l,11.86,1.026,bronze)
    if code=='MR7':
        l.strap(TOP-4.391,2.821,cloth,gold,lambda a:.697*sin(2*a),.631)
        p=l.shaft(0,TOP-8.147,.721)
        for i in range(-2,3):
            path=[l.shaft(i*.523*t,lerp(TOP-8.313,TOP-.719,t),.969) for t in span(6)]
            rope(path,.291,metal,w,4)
        disk(p,Z,2.777,bronze,.817,14,w)
        pin(p+Z*.57,Z,2.176,gold,w,8)
        for j in [-1,1]:l.strap(19.173+j*3.334,.637,c,gold,-2.16,.436)
        n=l.norm(1.419);q=l.shaft(1.419,17.769,1.284)
        for i in range(3):
            tip=q-Z*(4.99+i*.511)+Y*(7.664-i*2.557)+X*s*2.161
            leaf(q,q.lerp(tip,.61)+n*.881-Y,tip,1.443-.176*i,metal,w,n,bronze,.641,5)
        gemcut(q+n*.911,n,1.939,cloth,1.337,8,w,gold)
        for i in range(-2,3):
            a=.579*i
            path=[l.upper(a*t**.614,lerp(4.067,13.287,t),.323) for t in span(8)]
            ribbon(path,lambda t:.146+.481*t,gold,w,Y,.411,bronze)
