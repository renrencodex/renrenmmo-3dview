"""战士胸具的立体搭带、分段胸板、斜刃及衔环兽首。"""
def lionGate(y,r,c,w,knocker=True):
    # The lion, fangs and ring share their own bearing. The ring has an open center.
    p,n=badgeBase(0,y,r*.69,depth=.691,n=11,dye=bronze)
    e,f,g=frame(n)
    def q(x,v,z=0):return p+r*(e*x+f*v+g*z)
    darkbronze=tone('7c3119')
    for side in [-1,1]:
        def local(x,v,z=0):return q(side*x,v,z)
        for j in range(4 if not knocker else 2):
            s=local(.19,.72-.22*j,.091)
            a=local(.944+.19*j,.689-.316*j,.117)
            b=local(.849+.11*j,.643-.457*j,.047)
            leaf(s,a,b,r*.263,c,w,n,bronze,depth=.279*r,n=6)
        disk(local(.676,.289,.071),n,.271*r,bronze,.281*r,8,w)
        hoop(local(.663,.344,.204),n,.229*r,c,.081*r,w,n=11)
        pin(local(.353,.269,.217),n,r*.311,darkbronze,w,7)
        path=arc([local(.068,.11,.287),local(.269,.646,.382),local(.751,.456,.189)],7)
        ribbon(path,lambda t:r*(.044+.139*sin(pi*t)),c,w,n,.241*r)
        pin(local(.299,.133,.394),n,r*.143,pit,w,n=6)
        pin(local(.313,.144,.484),n,r*.067,jewel if not knocker else gold,w,n=5)
        pin(local(.234,-.177,.29),n,r*.267,c,w,n=8,depth=1.171)
        if not knocker:
            a=local(.289,-.329,.42)
            sweepHorn([a,local(.317,-.69,.551),local(.24,-.831,.353)],.116*r,ivory,w,n=5,sides=5)
        else:
            pin(local(.486,-.231,.193),n,r*.189,c,w,n=7)
        path=arc([local(.421,-.26,.332),local(.731,-.061,.309),local(.88,-.346,.21),local(.593,-.487,.243)],8)
        rope(path,.071*r,c,w,5)
    pin(q(0,.483,.186),g,r*.294,c,w,7)
    bevelPoly([q(-.191,.074,.483),q(.181,.074,.482),q(0,-.161,.477)],n,darkbronze,.184*r,w,c,.091,.661,True)
    if knocker:
        ctr=q(.0,-.977,.421)
        hoop(ctr,n,r*.619,c,.124*r,w,n=24)
        for s in [-1,1]:
            pin(q(.278*s,-.437,.417),n,r*.153,c,w,n=6)
    else:
        disk(q(0,-.524,.181),n,r*.316,darkbronze,r*.136,8,w,1.383)
        pin(q(0,-.753,.262),n,r*.147,rubine,w,n=7)
def embossedRows(rows,opening,width,paint,metallic,spanX,skew=0):
    for y in rows:
        def stamp(t):
            x=spanX*t
            v=y+opening*(abs(t)**.897 if abs(t)>.014 else 0)+skew*t
            return x,v,.216
        path=relief(lambda t:stamp(2*t-1),16)
        drape(path,lambda t:width*(.23+.81*sin(t*pi)**.46),paint,metallic,depth=width*.57)
def raisedLinks(points,dye,w=chestBind,thick=.262):
    qs=[front(x,y,.943) for x,y in points]
    links(qs,thick,dye,w,True)
    for q in [qs[0],qs[-1]]:
        pin(q,frontNormal(q),thick*2.461,dye,w,n=7)
def warriorBreast():
    w=chestBind;k=1 if F else 1.191
    if not MIL:
        if seq==1:
            surface=engravedStrap((-11.49*k,118.41 if F else 116.53),(14.841*k,146.631),3.67 if F else 3.991,tone('a44822'),bronze,[.887,.109],.431)
            for j in [-1,1]:
                path=[surface(t,.614*j,.139) for t in span(23,.24,.77)]
                for i in range(0,22,2):rope(path[i:i+2],.129,ivory,w,4)
        if seq==2:
            for j in [-1,1]:
                if F:
                    coatPins(lambda y:(y-120)*.053*j+4.991*j,[119.13,122.92,126.62,130.19],.679,gold)
                    coatPins(11.21*j,[134.37,138.681,142.272],.759,metal)
                else:
                    coatPins(lambda y:j*(6.811+.063*(y-124)),[123.642,127.941,132.19,135.918,139.38],.793,metal)
                q=front((11.323 if F else 14.86)*j,142.29,.327)
                disk(q,frontNormal(q),1.336,leather,.64,10,w)
                pin(q+Z*.593,frontNormal(q),1.021,gold,w,7)
            coatPins(0,[119.17,122.86,126.64,129.763,133.43,137.611] if F else [123.73,127.89,132.16,135.811,139.361],.681,metal)
        if seq==3:
            drape(relief(lambda t:(lerp(-10.86,10.81,t)*k,119.111+12.363*t+.989*cos(t*5.37),.422),14),.423,metal)
            for j in [0,1]:
                qx=4.129+(1 if F else 1.34)*j
                qy=(130.143 if F else 126.903)+8.971*j
                path=relief(lambda t:(qx+6.916*t,qy+1.231*t,.593),7)
                for p in [path[0],path[-1]]:
                    disk(p,frontNormal(p),1.217,steel,.636,8,w)
                    pin(p+Z*.619,frontNormal(p),.913,sil,w,6)
                drape(path,.458,sil,steel,.577)
        if seq==4:
            if not F:
                embossedRows([116.731,124.379,131.791],7.361,2.457,tone('ac4d26'),bronze,15.61)
                for j in [-1,1]:coatPins(j*13.36,[123.67,132.42,139.763],.741,metal,True)
            else:
                embossedRows([121.681,127.11],4.033,1.483,tone('ae4e22'),bronze,10.81)
            p=front(0,146.231,.896)
            pin(p,Z,2.141,cloth,w,8,1.013)
            for s in [-1,1]:
                drape(relief(lambda t:(s*(.474+2.39*t),147.47-10.67*t,.834),7),lambda t:1.613+.496*t,rubine,leather,.319)
        if seq==5:
            y=142.331 if F else 141.283
            p,n=badgeBase(0,y,4.267*k,.736,.871,14,w,dye=leather)
            for j in [-1,1]:
                hoop(p+X*(j*2.529*k)+Z*.44,radial(.289*j,.111),4.341*k,gold,.691,w,.771,19)
                pin(front(j*8.949*k,y,.616),radial(j*.49),1.039,metal,w,n=7)
                path=relief(lambda t:(j*(7.481+.092*(138-y)+1.173*cos(t*6.279))*k,116.819+19.339*t,.311),13)
                drape(path,.34,metal)
        if seq==6:
            ys=[120.38,124.22,128.01,132.09,136.81] if F else [119.37,123.371,127.661,132.14,136.524]
            embossedRows(ys,5.111,1.482,base,metal,7.536 if F else 12.138)
            inset(0,144.453 if F else 143.441,2.464,rubine,1.267)
            for j in [-1,1]:coatPins(lambda y:j*(5.117*k+.181*(y-120)),ys[:4],.489,metal)
    else:
        if seq==1:
            y=135.86 if F else 131.231
            dressCords(14.687*k,144.127,y+.327,2.116,tone('c14b1f'),leather,1.281)
            p=front(0,y+3.739,1.79);n=Z
            hoop(p-Y*3.773+n*1.233,V((0,.173,1)),4.519,sil,.71,w,.937,21)
            pin(p+Z*1.036,Z,1.109,steel,w,n=7)
            for y0 in [143.14,147.03]:buckleFront(0,y0,4.887,1.051,sil)
        if seq==2:
            y=144.67 if F else 143.329
            p,n=badgeBase(0,y,4.297*k,depth=.636,dye=bronze)
            disk(p,n,4.661*k,ink,.94,6,w,1.12,angle=pi*.5)
            dragonRelief(p+n*.781,n,2.997*k,gold,bronze,w,1)
            embossedRows([119.614,124.662,129.183],-3.839,1.873,bronze,gold,9.763*k)
            for j in [-1,1]:
                q=front(12.079*j*k,145.036,.82)
                pin(q,frontNormal(q),1.348,gold,w)
                fringe(q-Y*1.6,frontNormal(q),6.87,gold,bronze,1.366,w,5)
        if seq==3:
            for j in [0,1]:
                def path(t):
                    return lerp(-11.217,11.072,t)*k,117.56+9.472*j+(11.341+1.913*j)*t-.961*sin(4.716*t),.517
                drape(relief(path,15),lambda t:.19+1.02*t,base,sil,.736)
            path=relief(lambda t:(lerp(-13,10,t)*k,145.69-4.421*sin(pi*t),.711),25)
            braid(path,.663,sil,base,w,7)
            p,n=badgeBase(10.24*k,145.61,2.831,depth=.791)
            disk(p,n,3.116,base,.541,12,w)
            hoop(p+n*.41,n,2.74,sil,.271,w,n=14)
            rosette(p+n*.644,n,2.211,sil,w,4,.227)
        if seq==4:
            y=136.01 if F else 135.571
            p=front(0,y,1.14)
            for side in [-1,1]:
                for j in ([-1,1] if not F else [1]):
                    path=relief(lambda t:(side*k*(.561+6.997*sin(pi*t)),y+j*(3.021*sin(pi*t)+2.541*sin(2*pi*t)),1.183),18)
                    rope(path,1.014,pearl,w,7,look=Z)
                path=relief(lambda t:(side*(1.063+1.243*t),y-7.741*t,.721),6)
                rope(path,.413,sil,w,5)
                fringe(path[-1],frontNormal(path[-1]),4.371,pearl,metal,1.019,w,5)
            gemcut(front(0,y,2.961),Z,2.598,tone('b05f6c'),1.015,8,w,metal)
        if seq==5:
            lionGate(141.16 if F else 140.336,5.861*k,gold,w,False)
            for s in [-1,1]:
                ps=relief(lambda t:(s*lerp(1.991,13.781*k,t),117.291+(10.43 if F else 15.373)*t**.711,.217),12)
                drape(ps,.423,gold)
        if seq==6:
            y=140.326 if F else 136.276
            inset(0,y,2.496,tone('2cd8fa'),1.837,4,gold)
            for s in [-1,1]:
                for i in range(3):
                    x=13.471*k-1.37*i
                    ys=(137.514 if F else 134.97)-i*4.871
                    path=relief(lambda t:(s*lerp(.391,x,t),ys-1.791+4.874*t+.473*sin(pi*2*t),.474),12)
                    drape(path,lambda t:.442+.716*sin(t*pi),ivory,metal,.768)
            pillar(0,[115,120,123,127,131,y],.451,gold)
        if seq==7:
            y=138.683 if F else 134.21
            p,n=badgeBase(0,y,6.347*k,depth=.871,n=16,dye=bronze)
            rosette(p,n,9.147*k,gold,w,12,.518)
            disk(p+n*.99,n,6.127*k,bronze,1.141,19,w)
            disk(p+n*1.911,n,5.757*k,gold,.601,19,w)
            disk(p+n*2.367,n,3.321*k,ink,.41,14,w)
            e,f,g=frame(n)
            path=[p+g*2.871+(e*x+f*dy)*k for x,dy in [(.221,7.391),(-1.119,1.66),(.83,.643),(-.934,-1.17),(.357,-8.717)]]
            ribbon(path,[.041,.916,1.103,.957,.043],rubine,w,n,.791,tone('9c1524'))
