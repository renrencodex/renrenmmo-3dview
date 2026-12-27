"""重甲的叠片顺序、垂帘和护髋。可独立穿戴的腿部侧片归腿装。"""
def coatOfMail():
    for s in [-1,1]:
        start=(.004,.013) if code in ('CW1','CW2') else (.031,.176)
        end=(pi+.019,pi-.007)
        if code=='CW3':start=(.093,.438)
        if code=='CW5':start=(.005,.021)
        if code=='CW6':start=(.123,.512)
        if code=='CW4':start=(.003,.178)
        low=hem
        if code=='CW6':low=sharpen(81.786,4.731)
        if code=='CW4':low=90.177
        c=Lame(s,start,end,low,'fabric',lift=(.798,1.881),num=22,steps=9,rib=.299,pleat=.156)
        c.groove(.916,bronze if code!='CW2' else cloth,.326)
        for a in [.456,.531]:c.welt(a,metal,.31)
        if code in ('CW1','CW2','CW4'):
            for i in range(7):
                q=(i+.5)/7
                p=c.point(q,.958,.134);n=c.normal(q,.978)
                foldClip(p,n,metal,c.w,.353)
        if code=='CW3':
            for u in [.022,.937]:c.welt(u,base,.731)
        if code=='CW5':
            for x in [.168,.855]:
                c.welt(x,metal,.369)
            for u in [.037,.347,.719,.964]:c.stud(u,.864,.738,metal,1.31,4)
def wideTassets(s,count,low,c,trim=None,lo=.44,hi=2.713,rise=2.991,opening=.134,thick=.629):
    # Each successive plate overlaps the upper rim of the plate below it.
    parts=[]
    spanY=109.81-low
    for i in range(count):
        t=i/count;b=(i+1)/count
        y=109.713-spanY*b
        y0=110.973-spanY*t
        pt=lo+opening*t-.125 if code in ('CK2','CK3','MW4','MK1') else lo+opening*t
        a0=(pt,pt+opening/count*.731)
        a1=(hi-t*.172,hi-b*.174)
        def edge(u,y=y):
            if code in ('CK3','MK1'):return y+.673*abs(2*u-1)**11
            if code in ('MK2','MW7','CK2','MW6'):return y+rise*(abs(u*2-1)**.891)-1.076*max(0,1-abs(u-.312)*9)
            if code in ('MK5','MW4'):return y+.383*sin(pi*(u*8+.36))+.867*abs(2*u-1)**5
            return y+rise*(1-sin(pi*u)**.813)
        ed=trim or metal
        col=c[i%len(c)] if isinstance(c,list) else c
        layer=.537*(1-b)*count+(1.261 if code in ("CK4","CK6","MK6") else 0)
        plate=Lame(s,a0,a1,edge,col,top=y0+(2.736 if i else 0),lift=(.56+layer,1.823+layer),
            edge=ed,rib=.379 if heavy else .287,num=10,steps=4,dot=i%2==0,depth=thick)
        plate.groove(.871,trim or metal,.207)
        if code in ('MK1','MK5','MW4','CK3','MK2','CK2','MW2'):
            for u in [.091,.903]:
                q=plate.point(u,.61,.216)
                pin(q,plate.normal(u,.61),.511,gold if code!='MW4' else sil,plate.w,6)
        if code in ('MK5','MW4'):
            for u in [.264,.741]:
                pt0=plate.point(u,.718,.326)
                n=plate.normal(u,.71)
                e,f,g=frame(n)
                rope([pt0-e*1.214,pt0-Y*.763,pt0+e*1.214],.231,metal,plate.w,5,look=n)
        parts.append(plate)
    return parts
def scalePoints(s,count,lo,hi,low,top,c,tier=0):
    for i in range(count):
        u0=lerp(lo,hi,i/count);u1=lerp(lo,hi,(i+1)/count)
        fr=(i+.5)/count
        dip=low+(1-sin(pi*fr)**.87)*3.63+(1.066 if i%2 else 0)
        a=Lame(s,(u0-.046,u0+.033),(u1+.043,u1-.023),sharpen(dip,3.82),c if i%2==0 else patina(c,.84),
               top=top,lift=(.871+1.416*tier,1.976+1.42*tier+.421*(i%2)),num=5,steps=4,rib=.283,depth=.47,dot=False)
        a.rail(.5,.433,.957,.64,bronze,gold)
        if i%2==0:foldClip(a.point(.5,.316,.31),a.normal(.5,.316),metal,a.w,.367)
def knightThigh(s):
    if code=='CK1':
        # Narrow vertical suspender between the belt and each articulated cuisse.
        for u in [.539,2.606]:
            a=Lame(s,u-.104,u+.116,sharpen(92.784,1.173),leather,lift=.716,num=4,steps=4,rib=.176,edge=bronze)
            a.stud(.5,.859,.713,sil)
    elif code=='CK2':
        plates=wideTassets(s,4,81.712,base,metal,lo=.496,hi=2.631,rise=3.903)
        for i,a in enumerate(plates):
            a.rail(.316,.414,.97,.736,gold,pearl)
    elif code=='CK3':
        plates=wideTassets(s,2,82.177,[cloth,base],metal,lo=.497,hi=2.741,opening=.08)
        p=plates[0]
        p.welt(.146,metal,.421);p.welt(.85,metal,.432)
    elif code in ('CK4','CK6','MK6'):
        low={'CK4':70.38,'CK6':76.482,'MK6':73.127}[code]
        c=cloth
        a=Lame(s,(.289,.302),(1.781,1.814),sharpen(low,8.91),'fabric',lift=(.736,1.528),rib=.346,num=12,steps=10,pleat=.187)
        a.welt(.074,metal,.371);a.welt(.922,metal,.373)
        a.groove(.931,gold,.324)
        a.stud(.489,.791,1.391,jewel,1.46,4)
        b=Lame(s,1.744,2.931,sharpen(low+.871,6.19),c,lift=(.827,1.411),rib=.32,num=8,steps=7,pleat=.297)
        b.groove(.909)
        ps=wideTassets(s,3,85.427,base,metal,lo=.516,hi=2.612,rise=3.379)
    elif code=='CK5':
        plates=wideTassets(s,3,81.321,[base,ivory,base],gold,lo=.346,hi=2.826,rise=2.188)
        ps=plates[0]
        ps.stud(.219,.731,1.576,jewel,1,6)
        a=Lame(s,(.021,.011),(.48,.916),sharpen(80.391,5.142),gold,lift=(1.611,2.736),num=8,steps=7,rib=.337,edge=ivory)
        a.rail(.461,.19,.871,.967,bronze,metal)
    elif code=='MK1':
        ps=wideTassets(s,3,80.773,base,metal,lo=.377,hi=2.919,rise=.477,opening=.241)
        for p in ps:
            p.rail(.184,.224,.924,.719,bronze,metal)
        run=Lame(s,2.417,3.146,86.12,'fabric',lift=(1.12,1.396),num=6,steps=7,rib=.221)
    elif code=='MK2':
        ps=wideTassets(s,4,76.063,base,metal,lo=.216,hi=2.959,rise=3.943,opening=.234)
        for i,p in enumerate(ps):
            p.stud(.329,.766,1.123,patina(base,1.29),.976,6)
    elif code=='MK3':
        a=Lame(s,(.316,.214),(2.859,2.811),scallop(76.366,7.82),tone('8897e1'),lift=(.727,1.686),num=19,steps=7,rib=.344,pleat=.613)
        for h in [.317,.706]:
            a.welt(h,metal,.349)
        for h in span(10,.044,.949):a.pendant(h,.827,pearl)
        a=Lame(s,(.266,.156),(2.956,2.831),scallop(91.098,6.01),base,lift=(1.271,2.72),edge=sil,rib=.441,pleat=.677,num=18,steps=6)
        for i in range(1,8):
            a.welt(i/8,metal,.197,.317,1)
        a.groove(.889,sil,.247)
    elif code=='MK4':
        for i in [2,1,0]:
            top=110.14-i*7.262
            low=90.326-7.714*i
            a=Lame(s,(.209+i*.072,.064+i*.211),2.957,lambda u:low+3.772*abs(2*u-1)-4.391*abs(cos(u*pi*3))**1.03,
                   base if i%2==0 else cloth,top=top,lift=(1.872-i*.638,3.171-i*.687),num=18,steps=6,rib=.344,dot=True)
            a.groove(.887)
            a.rail(.33,.497,.957,.777,metal,jewel)
    elif code=='MK5':
        ps=wideTassets(s,4,72.844,base,gold,lo=.182,hi=2.896,opening=.262)
        for i,p in enumerate(ps):
            p.stud(.14,.716,.826,gold)
            p.stud(.844,.716,.826,gold)
    elif code=='MK7':
        a=Lame(s,(.489,.871),(2.719,2.314),lambda u:42.619+9.614*abs(2*u-1)**.851,
               base,num=11,steps=13,lift=(.604,.367),edge=metal,depth=.723,rib=.569)
        a.welt(.077,metal,.479);a.welt(.919,gold,.478)
        a.groove(.956,gold,.388)
        for t in [False,True]:
            b=Lame(s,(.294,.43) if not t else (1.506,1.476),
                   (1.563,1.618) if not t else (2.886,2.711),
                   lambda u:75.326+9.311*(1-u if not t else u),ivory,
                   lift=(.812,1.661),num=9,steps=8,rib=.421)
            b.welt(.123,gold,.329);b.welt(.882,metal,.349)
            for i in range(3):
                for d in [-1,1]:
                    v=.431+i*.139
                    path=[b.point(.491+d*t*.159,v+.117*t,.39) for t in span(4)]
                    ribbon(path,lambda t:.073+.453*sin(pi*t),gold,b.w,b.normal(.5,v),.327)
            b.welt(.491,gold,.204,.423,.941)

def warriorThigh(s):
    golding=metal
    if not MIL:
        if seq<=2:
            a=Lame(s,(.472,.326),(2.591,2.737),sharpen(72.982 if seq==1 else 74.47,1.246),tone('c77c39') if seq==1 else base,
                lift=(.09,.265),num=13,steps=8,rib=.334,edge=leather if seq==1 else cloth,dot=True)
            a.groove(.926,metal if seq==1 else steel)
            for dir in [-1,1]:
                for j in range(-1,7):
                    t=.151*j+.076
                    lo=max(0,.518+(.041-t)/.573 if dir==1 else .518+(t-.913)/.573)
                    hi=min(1,.518+(.913-t)/.573 if dir==1 else .518+(t-.041)/.573)
                    if hi-lo<.04:continue
                    path=[a.point(u,t+dir*(u-.518)*.573,.182) for u in span(max(3,int((hi-lo)*14)),lo,hi)]
                    rope(path,.151 if seq==1 else .169,bronze if seq==1 else steel,a.w,4)
            for j in range(8):
                u=.069+.123*j
                pin(a.point(u,.966,.241),a.normal(u,.966),.293,metal,a.w,n=5)
        elif seq==4:
            a=Lame(s,(.488,.315),(2.439,2.841),sharpen(67.616,7.361),base,
                lift=(.329,.812),num=14,steps=11,rib=.377,edge=metal)
            a.groove(.927,bronze)
            a.welt(.113,metal,.286);a.welt(.877,metal,.286)
            for i in range(5):
                q=.238+i*.131
                for u in [.079,.917]:foldClip(a.point(u,q,.153),a.normal(u,q),bronze,a.w,.396)
        elif seq==5:
            a=Lame(s,(.42,.408),1.89,sharpen(72.116,6.128),cloth,lift=(.573,.479),num=10,steps=8,rib=.317)
            a.groove(.946,metal,.213)
        elif seq==6:
            a=Lame(s,.651,2.441,sharpen(74.291,3.163),cloth,lift=(.415,.577),rib=.279,num=10,steps=8)
            for i in range(2):
                b=Lame(s,(.317,.11+.234*i),2.913,lambda u:83.817+6.101*i+3.71*abs(u-.364)-2.61*(abs(cos(pi*u*4))),
                     base,lift=(1.233+i*.373,3.153+i*.719),num=24,steps=6,rib=.386)
                for u in [.246,.494,.746]:b.rail(u,.61,.939,.864,metal,bronze)
        return
    if seq==1:
        a=Lame(s,(.015,.057),3.141,lambda u:94.211+1.117*cos(pi*u*6), 'fabric',lift=(.394,.606),num=19,steps=6,rib=.241)
        a.groove(.851,steel)
        for i in range(6):
            u=(i+.42)/6
            foldClip(a.point(u,.519,.171),a.normal(u,.494),steel,a.w,.388)
    if seq==2:
        plates=wideTassets(s,4,78.44,[base,leather],metal,lo=.147,hi=2.981,rise=6.437,opening=.113)
        for p in plates:p.rail(.501,.241,.926,.939,bronze,metal)
    if seq==3:
        a=Lame(s,(.328,.461),2.718,sharpen(70.017,9.337),'fabric',lift=(.514,1.717),num=14,steps=8,edge=sil,rib=.348)
        for v in [.681,.759]:a.groove((v+.13,v-.213),cloth,.419)
        p=Lame(s,(.411,.179),2.931,lambda u:84.321+8.819*u,ivory,lift=(.748,2.759),num=11,steps=6,rib=.353)
        for j in [.526,.69,.834]:foldClip(p.point(.239,j,.173),p.normal(.239,j),bronze,p.w,.414)
    if seq==4:
        ps=wideTassets(s,4,71.146,[base,tone('522953')],metal,lo=.191,hi=2.957,rise=1.241,opening=.051)
        for k,p in enumerate(ps):
            for j in range(1,6):
                u=j/6
                p0=p.point(u,.589,.193)
                n=p.normal(u,.54)
                if j%2==0:foldClip(p0,n,metal,p.w,.54)
                elif k%2==0:rope([p0-Y*.613,p0+Y*.616],.298,cloth,p.w,5)
    if seq==5:
        scalePoints(s,7,.002,3.147,77.176,110.387,base)
        scalePoints(s,5,.217,2.911,87.37,110.9,leather,1)
    if seq==6:
        ps=wideTassets(s,3,90.116,base,gold,lo=.413,hi=2.731,opening=.17)
        for i,q in enumerate([.486,2.598]):
            a=Lame(s,q-.221,q+.221,sharpen(68.343,7.671),ivory,lift=(.741,.571),edge=gold,rib=.326,num=6,steps=8)
            a.welt(.5,gold,.332)
            a.stud(.5,.762,.987,jewel,1.67,4)
    if seq==7:
        ps=wideTassets(s,3,74.196,base,metal,lo=.421,hi=2.681,rise=4.719,opening=.122)
        for j in [0,1]:
            l,r=(.003,.336) if j==0 else (2.789,3.147)
            a=Lame(s,l,r,lambda u:66.491+8.817*(u if j==0 else 1-u),cloth,lift=(.813,1.106),num=6,steps=9,rib=.241,edge=bronze,pleat=.341)
            a.welt(.669 if j==0 else .334,base,.379)
