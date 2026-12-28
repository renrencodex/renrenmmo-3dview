
def init(d,rigdata):
    global item,guide,views,panels,bones,FOOT,ROOT,HIP,KNEE,ANK,ELBOW,WRIST,ARMY,FOREZ,ARMZ,WRISTZ,base,metal,cloth,jewel,shine,dark,mid,hem,TOP,H,helm,seq,coat,role,S,code,tags,F,heavy,tier,MIL,pieces,ankZ,thighX,legZ
    item=d;guide=d.get('guide',{});views=d['figures'];panels=d['atlasPanels']
    bones={b['name']:V(b['point']) for b in rigdata['bones']}
    FOOT,ANK,ankZ=bones['foot_l']
    ROOT,ARMY,ARMZ=bones['upperarm_l']
    ELBOW,_,FOREZ=bones['lowerarm_l'];WRIST,_,WRISTZ=bones['hand_l']
    thighX,HIP,legZ=bones['thigh_l']
    KNEE=bones['calf_l'].y
    S=d['style'];code=d['key'][:3];seq=int(code[-1]);F=d['sex']=='F'
    role=code[1];MIL=code[0]=='M'
    heavy=role in ['W','K'];tier=d['tier']
    helm=S['helm'];tags=set(S['tags']);coat=S['skirt'];hem=S['hem'];TOP=S['boot'];H=d['height']
    base,metal,cloth,jewel=[tone(S[k]) for k in ['base','trim','cloth','gem']]
    shine=tone(metal,1.28);dark=tone(base,.29);mid=tone(base,.66)
    pieces={p['slot']:Block(p['slot']) for p in item['parts']}
def trunk(y):
    if F:
        rows=[(94,20.7,-15.9,8.7),(99,20.1,-16,8.55),(103,18.6,-14.3,8.3),(106,16.3,-12.2,8.7),
              (110,13.3,-9.7,9.18),(114,11.1,-7.9,9.24),(118,10.94,-7.84,9.51),
              (122,11.44,-8.53,10.08),(126,12.45,-9.98,10.7),(130,13.83,-11.38,11.3),
              (134,15.02,-12.12,11.89),(138,15.84,-12.74,11.46),(142,16.5,-13.34,9.7),
              (146,17.2,-13.48,6.5),(149,15.6,-13.02,4.58),(151,11.2,-11.72,3.12),(153,7.4,-10.66,2.83),(156,7.5,-10.32,2.89)]
    else:
        rows=[(93,17.84,-16,8.92),(99,16.96,-14.93,8.45),(103,16.38,-13.21,8.83),
              (108,15.44,-11.7,9.26),(112,15.15,-10.1,9.48),(116,15.1,-9.6,9.73),
              (121,15.62,-9.96,10.3),(126,16.5,-11.3,10.94),(131,17.6,-13.03,11.82),
              (136,19.45,-14.57,12.05),(141,20.4,-15.13,11.45),(146,21.43,-15.42,9.09),
              (149,21.6,-14.9,6.43),(152,18.51,-13.9,4.97),(154,13.5,-12.52,4.25),(156,8.8,-11.36,3.63)]
    rx,b,f=curve(rows,y)
    off=(.6 if role=='K' else .32 if role=='W' else -.12 if role=='R' else .04)
    return rx+off,b-off,f+off
def bodypoint(y,a,boost=0):
    rx,b,f=trunk(y)
    a1=sin(a);a2=cos(a)
    p=.90 if role=='K' else .96
    x=powc(a1,p)*(rx+boost)
    z=.5*(b+f)+(.5*(f-b)+boost)*powc(a2,p)
    if F and a2>0:
        # Twin tailored volumes, transitioning into one rib cage and one waistline.
        dom=bell(y-134.8,6.6)*ease(0,.57,a2)
        z+=dom*(6.1*bell(abs(x)-6.64,5.48)-.63*bell(x,1.9))
        z+=bell(y-136,8)*ease(.01,.65,a2)*.71
    if role=='K' and a2>0:
        z+=bell(x,3.7)*.87*ease(110,125,y)
    return x,y,z
def bodyFront(y,x):
    r,_,_=trunk(y)
    p=.90 if role=='K' else .96
    return bodypoint(y,math.asin(powc(sat(x/r,-.998,.998),1./p)))[2]
def shY():
    return guide.get('shoulder',views[0]['shoulder'])
def level(y):
    top=shY()
    floorY=sum(v['box'][1]+v['box'][3]-1 for v in views)/3
    belt=guide.get('waistY',lerp(top,floorY,.24))
    return curve([(0,floorY-5),(54,lerp(top,floorY,.615)),(88,lerp(top,floorY,.41)),(111,belt),(147,top),(156,top-46),(186,top-180)],y)[0]
def panelY(y):
    # A fitted coat occupies a different fraction of the atlas from a short cuirass.
    lineY=guide.get('chestEnd',{'mail':.68,'slit':.72,'tails':.67 if role=='M' else .89,'split':.845,'gown':.72,'tassels':.90,'plain':.91,'scales':.88,'tabard':.93}.get(coat,.79))
    if code=='MM4':return curve([(98,.96),(108,.763),(117,.671),(125,.589),(141,.359),(149,.31),(154,.211)],y)[0]
    return curve([(98,.965),(106,lineY+.065),(113,lineY),(125,lineY*.73),(138,lineY*.43),(148,lineY*.19),(154,.058)],y)[0]
def chestUV(u,v):
    x,y,w,h=panels['chest']['box']
    r=panels['chest']['rows'];i=int(sat(v)*95)
    a,b=r[i]
    # Keep the sleeves outside the torso's UV shell.
    cap=guide.get('chestWidth',{'CW1':.48,'CW2':.54,'CW3':.58,'CW4':.69,'CW5':.59,'CW6':.59,'MW1':.59,'CM1':.54,'CM2':.55,'CR1':.58,'CR2':.57,'MM4':.61,'MR1':.62}.get(code,.90))
    center=x+.50*w
    wid=lerp(cap,.94,ease(.57,.78,v))*w*.5
    if F and code in ("CW1","CW2","CM1","CM2","CM3","CR1"):wid*=1-.25*bell(v-.51,.14)
    left=max(a,center-wid);right=min(b,center+wid)
    if left+12>right:return sheet('chest',u,v)
    return worldUV(lerp(left,right,linmap(u,.05,.95)),y+h*v)
def chestBind(p):
    x,y,z=p
    return weave(body(p),'clavicle_'+choose(x),ease(ROOT*.55,ROOT*.96,abs(x))*ease(139,149,y)*.478)
def front(x,y,d=0):
    return V((x,y,bodyFront(y,x)+d))
def frontNormal(p):
    x,y=p.x,p.y
    return V((bodyFront(y,x-.13)-bodyFront(y,x+.13),bodyFront(y-.13,x)-bodyFront(y+.13,x),.26)).normalized()
def relief(point,n=12):
    return [front(*point(t)) for t in span(n)]
def dorsal(x,y,d=0):
    r,_,_=trunk(y)
    p=.90 if role=='K' else .96
    a=math.asin(powc(sat(x/r,-.997,.997),1./p))
    return V((x,y,bodypoint(y,pi-a)[2]-d))
def drape(path,r,dye,edge=None,depth=.39,w=chestBind,reverse=False):
    # The ridge follows the fitted surface instead of spanning between the peaks.
    ns=[frontNormal(p) if not reverse else -Z for p in path]
    ribbon(path,r,dye,w,lambda v:ns[round(v*(len(ns)-1))],depth,edge)
def contour(a,y,d=0):
    return V(bodypoint(y,a,d))
def shirt():
    use('chest')
    ys=[106.99,107.3,108,110,112,114,116,118,120,122,124,126,127.5,129,130.5,132,
        133.5,135,136.5,138,140,142,144,146,148,149,150,151,152,153.5,154.17 if F else 155.47]
    def profile(a,y,i,j):
        x,t,z=bodypoint(y,a)
        if role=='K':t-=1.42*abs(cos(a))**8*bell(y-108,6.)
        if not heavy:
            t+=.16*sin(a*12+.316*y)*bell(y-123,5.)
        return x,t,z
    def paint(a,t,k,uvs):
        if abs(cos(a))<.142 or t>(147.249 if F else 149.617):
            return [patina(cloth if not heavy else base,.397+.128*cos(8*q+y*.231)) for q,y in uvs]
        if cos(a)>=0:return 0,[chestUV(.50+.5*sin(q),panelY(y)) for q,y in uvs]
        def reverse(q,y):
            span=curve([(94,90,94),(102,82,87),(111,51,76),(119,43,74),(124,46,75),(131,53,80),(139,62,90),(146,64,91),(152,55,73),(156,39,45)],y)[0 if F else 1]
            return turn(2,.50-.5*sin(q),level(y),limit=span*views[2]['box'][3]/980)
        return 1,[reverse(q,y) for q,y in uvs]
    tube(ys,44,profile,chestBind,paint)
    for s in [-1,1]:
        sideSeam(s)
    neckline()
    overskirt()
    chestMark()
    filletChest()
