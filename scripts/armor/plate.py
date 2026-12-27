"""骑士胸甲。镜托、锁眼、横梁和扣环以男女两版胸甲的曲率分别定位。"""
def lookingGlass(y,w):
    r=9.254 if F else 12.163
    ratio=.718
    p,n=badgeBase(0,y,r,ratio,.881,21,w,dye=steel,tilt=V((0,.243 if F else .08,1)))
    e,f,g=frame(n)
    disk(p,n,r,base,r*.141,23,w,ratio)
    hoop(p+n*r*.131,n,r*.966,metal,.467,w,ratio,23)
    hoop(p+n*r*.161,n,r*.807,metal,.336,w,ratio,21)
    blue=tone('758fc4');pink=tone('dfb8aa');flame=tone('ffe1c5')
    def pt(a,u):
        h=.133+.242*sin(u*1.566)
        return p+n*r*h+(e*cos(a)+f*sin(a)*ratio)*r*.781*cos(u*1.554)
    def hue(a,u):
        t=sin(a*1.41+3.376*u+cos(a)*.77)
        mix=sat((.67*sin(a+1.916*u)-.35*u+.47))
        return patina(colorMix(blue,pink,mix),.747+.281*u+.271*t+.491*bell(a-1.83,.91))
    start=len(B.pts)
    grating(span(24,0,TAU),[0,.171,.291,.48,.67,.826,.97,1],pt,hue,w,True,cap=steel)
    B.glass.append((start,len(B.pts)))
    for j in range(22):
        phi=j*TAU/22
        q=p+n*(r*.146)+(e*cos(phi)+f*ratio*sin(phi))*r*.891
        pin(q,n,r*.069,flame,w,6,1.17)
    path=[pt(t,.456+.074*sin(t))+n*.129 for t in span(9,1.543,2.74)]
    ribbon(path,lambda t:.039+.184*sin(pi*t),pearl,w,n,.083)
def gateLock(y,w):
    r=5.773 if F else 7.731
    p,n=badgeBase(0,y,r*1.061,.713,.761,4,w,True)
    e,f,g=frame(n)
    diamond=[p+r*(x*e+h*f) for x,h in [(1.071,0),(0,.811),(-1.071,0),(0,-.811)]]
    bevelPoly(diamond,n,patina(base,.441),1.067,w,metal,.126,.078)
    q=p+g*1.124
    disk(q,n,r*.823,metal,.443,4,w,.783,.21,pi*.5,True)
    q+=g*.54
    disk(q+f*.118*r,n,r*.161,pit,.327,10,w)
    points=[q+r*(x*e+h*f) for x,h in [(-.065,.07),(.063,.07),(.139,-.263),(-.129,-.263)]]
    bevelPoly(points,n,pit,.273,w,None,.116)
    for x in [-1,1]:
        pin(q+e*x*.563*r,n,.396,pearl,w,n=6)
        for j in ([1] if F else [-1,1]):
            path=[(lerp(3.,14.21 if F else 17.33,t)*x,y+j*lerp(1.31,7.891,t)) for t in span(6)]
            raisedLinks(path,metal,w,.351)
    for i in range(4):buckleFront(0,(130.719 if F else 128.23)-4.541*i,3.473,.82,metal,w)
def knightBreast():
    w=chestBind;k=1 if F else 1.181
    if not MIL:
        if seq==1:
            x,y=(8.71,144.317) if F else (10.213,141.439)
            p,n=badgeBase(x,y,2.64*k,1.021,.189,7,w,dye=steel)
            e,f,g=frame(n)
            poly=[p+(a*e+b*f)*k for a,b in [(-2.241,1.73),(.15,2.114),(2.307,1.97),(1.911,-1.312),(0,-2.481),(-1.971,-1.162)]]
            bevelPoly(poly,n,ivory,.691,w,steel,.156,.69,True)
            bevelPoly([p+g*.493,p+g*.494+(e*2.241+f*1.793)*k,p+g*.51+(e+f*1.83)*k,p+g*.49+(-1.881*e+f*1.64)*k,p+g*.487+(-1.73*e-1.036*f)*k],n,base,.163,w)
            pillar(0,[122,129,135,142,147.373],.214,patina(sil,.91))
            embossedRows([115.59,119.919,124.413],2.211,.471,base,sil,12.162*k)
        if seq==2:
            surface=engravedStrap((-11.347*k,126.821 if F else 121.261),(12.339*k,145.861),3.157 if F else 3.69,tone('204aa7'),metal,bend=.919)
            for j in range(4):
                q=surface(.861,.21,.67)
                a=front(11.88*k,144.16-.69*j,2.36)
                b=front(14.246*k,147.441-1.191*j,1.47)
                leaf(q,a,b,1.114,sil,w,frontNormal(q),pearl,.837,n=5)
            pin(surface(.772,.084,.713),frontNormal(surface(.772,0)),.994,sil,w,n=7)
        if seq==3:
            pillar(0,[124,127,131,135,139,142,146],1.396,metal)
            for i in [-1,1]:
                for j in range(3):
                    x=i*(5.677+(.361 if F else .421)*j)*k;y=(116.146 if F else 116.8)+4.721*j
                    p=front(x,y,.281);n=frontNormal(p)
                    disk(p,n,1.337,metal,1.024,4,w,angle=.573,cut=True)
                pts=relief(lambda t:(i*lerp(.167,12.221*k,t),124.117+3.298*t,.249),11)
                drape(pts,.371,metal,steel,.381)
            for j in [-1,1]:
                path=relief(lambda t:(j*(3.231+8.64*t)*k,137.449+.253*sin(pi*t),.241),10)
                drape(path,.66,sil,depth=.314)
        if seq==4:
            y=141.976 if F else 139.796
            inset(0,y,2.796 if F else 3.497,tone('d52251'),1.082,4)
            for j in [-1,1]:
                path=relief(lambda t:(j*k*(.433+9.437*t),y+.346+2.714*sin(t*pi)-1.187*t,.274),11)
                drape(path,.326,gold,depth=.317)
                path=relief(lambda t:(j*k*10.337*t**2,117.781+11.841*t,.316),11)
                drape(path,.344,gold)
        if seq==5:
            y=143.19 if F else 140.251
            p,n=solarBoss(0,y,4.263*k,gold,ivory,12)
            for j in [-1,1]:
                for i in range(3):
                    path=relief(lambda t:(j*k*lerp(3.48,14.114,t),y+(i-1)*t*6.98+.831*sin(t*pi)-2.372,.286),10)
                    drape(path,lambda t:.137+.276*(1-t),gold)
            pillar(0,[119,125,130,135,y-3.],.316,gold)
        if seq==6:
            y=136.492 if F else 134.967
            inset(0,y,3.193*k,rubine,1.334,4,metal)
            for s in [-1,1]:
                p=front(8.984*k*s,143.157 if F else 140.967,1.276)
                n=frontNormal(p)
                dragonRelief(p,n,2.826*k,gold,bronze,w,-s)
                path=relief(lambda t:(s*k*(7.161+3.37*cos(t*8.74+1.41)),126.531+15.171*t,.539),18)
                drape(path,lambda t:.197+1.079*t,gold,bronze,.827)
            embossedRows([119.616,124.167,128.339],3.171,.443,gold,metal,8.751*k)
    else:
        if seq==1:
            for j in [-1,1]:
                x=(10.961 if F else 13.281)*j
                p=front(x,145.219,1.051)
                n=frontNormal(p)
                disk(p,n,4.287,ink,.69,4,w,1.201,angle=pi*.25)
                keepMark(p+n*.836,n,1.942,gold,w)
                coatPins(lambda y:j*(10.797+.116*abs(y-119))*k,[118.227,124.793],.619,gold)
        if seq==2:
            x,y=0,141.631 if F else 137.627
            p,n=badgeBase(x,y,7.931*k,.739,.666,6,w,dye=bronze)
            disk(p,n,7.881*k,bronze,.861,6,w,.781,.113,pi/2,True)
            disk(p+n*.87,n,5.996*k,base,.661,6,w,.784,angle=pi/2)
            e,f,g=frame(n)
            for j in range(3):
                a=j*TAU/3+pi/2
                q=p+n*1.69+(e*cos(a)+f*sin(a))*1.531*k
                disk(q,n,1.836*k,gold,.46,6,w)
                disk(q+n*.411,n,1.269*k,patina(base,.719),.334,6,w)
            for j in [-1,1]:
                path=relief(lambda t:(j*k*(.341+8.117*t),124.216+1.34*sin(pi*t)-.61*t,.247),9)
                drape(path,.447,metal)
        if seq==3:lookingGlass(140.77 if F else 135.181,w)
        if seq==4:gateLock(141.161 if F else 137.657,w)
        if seq==5:
            lionGate(139.462 if F else 137.329,6.944*k,gold,w,True)
            for j in [-1,1]:
                if F:coatPins(lambda y:j*(4.143+.139*(y-116.623)),[116.673,121.917,126.351],.977,gold,True)
                else:
                    for q in [5.716,10.86]:coatPins(lambda y:j*q*(1.+.011*(y-116)),[117.41,123.347,129.531],1.031,gold)
                path=relief(lambda t:(j*k*(10.956+2.007*t),118.191+23.119*t,.236),11)
                drape(path,.236,metal)
        if seq==6:
            y=139.136 if F else 131.143
            for s in [-1,1]:
                x=(4.126 if F else 7.441)*s
                p=front(x,y+.663,1.713)
                n=V((.144*s,.16,1)).normalized()
                e,f,g=frame(n)
                scale=4.036*k
                path=[p+(e*cos(a)+f*sin(a)*(.38 if F else .967))*scale+n*.293 for a in span(13,0,pi)]
                rope(path,.593,bronze,w,6)
                rope([path[0],p-f*.69+n*.53,path[-1]],.677,gold,w,6)
                ps=relief(lambda t:(x*(.276+.694*t),146.983-(146.983-y-1.66)*t,.441),10)
                drape(ps,.791,cloth,metal,.486)
                pin(path[6]+n*.592,n,.713,metal,w)
            p=front(0,y+.63,1.961);n=Z
            disk(p,n,1.771,metal,.743,9,w,.54)
        if seq==7:
            y=142.686 if F else 140.69
            pillar(0,[115.191,119,126,131,135,139,y,145.847],.68 if F else .941,gold)
            drape(relief(lambda t:((t-.5)*(14.18 if F else 19.6),y+.281*cos(t*pi*2),.337),18),lambda t:.556+.216*cos(pi*t*2),metal,bronze,.581)
            for j in [-1,1]:
                x=(6.917 if F else 9.776)*j
                p=front(x,y+.086,.574)
                disk(p,frontNormal(p),1.13,metal,.56,4,w,.837)
            inset(0,y,1.531 if F else 2.364,tone('db1726'),.973,4,metal)
            if F:inset(0,134.046,2.786,tone('b90c24'),1.207,4,gold)
            else:
                for j in [-1,1]:
                    ps=relief(lambda t:(j*lerp(4.87,18.486,t),117.327+17.914*t**.271,.299),17)
                    drape(ps,.357,gold)
