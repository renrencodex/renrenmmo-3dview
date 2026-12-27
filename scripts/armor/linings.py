"""头部内侧的贴颊皮革、缎面包边、垂绦和发带。保留游戏人物的眉弓和视线。"""
def liningEdges():
    # Keep the temples shaded even when the character's full hairstyle is hidden.
    battle=role in ('W','K')
    covered=code in ('CR2','CR3','CR4','CR6','CM4','MM7','MR1','MR2')
    band=code in ('MM1','MM2','MM3','MM5','MM7','MR5','MR6','MR2','CR2')
    dusk=tone('211725')
    plum=colorMix(dusk,base,.091)
    if battle:plum=tone('462127') if code not in ('MW3','CW2','MK1') else tone('22243b')
    goldEdge=patina(metal,.82)
    if code=='MK1':hatLining(plum,-6.22,False,metal)
    for s in (-1,1):
        n=radial(s*.921)
        def cheek(u,t):
            low=-11.61 if not covered else -6.36
            h=lerp(5.34,low+.639*u,t)
            x,r,z=curve([(-14,5.86,6.17,-.79),(-11,6.87,6.52,-1.29),(-8,7.68,6.91,-1.16),
              (-5,8.21,7.49,-1.31),(-1,8.71,7.84,-1.06),(2,8.96,8.07,-1.01),(7,8.48,7.42,-1.32)],h)
            a=lerp(.84-.083*bell(h-5,1.63),1.19 if band else 1.69,u)
            inset=(.57+u*1.21) if battle else .22
            return hp(s*(x*1.17+.31*sin(u*pi)-inset)*sin(a),h,z+(r*1.59+.31*sin(u*pi)-inset)*cos(a))
        if not band:
            grating(7,12,cheek,lambda u,t:patina(plum,.71+.3*sin(7*u)+.32*sin(pi*t)),rev=s>0)
            rope([cheek(.013,t) for t in span(12)],.22,patina(plum,1.06),HED,5)
        if battle:
            # Padded side guard; the inner roll follows the curve of the jaw.
            fn=lambda t:cheek(.087,t)+n*.35
            ribbon([fn(t) for t in span(15)],lambda t:1.22-.36*t,plum,HED,n,.49,patina(goldEdge,.82))
            for t in [.24,.733]:
                p=fn(t)+n*.49
                disk(p,n,.711,goldEdge,.234,7)
                pin(p+n*.16,n,.418,metal,n=6)
            if code in ('CW3','MW3','MW6','MK1'):
                for i in range(3):
                    p=cheek(.24,.48+i*.153)+n*.41
                    leaf(p+Y*.91,p+n*.27,p-Y*1.58,.91,base,HED,n,goldEdge,n=4)
            continue
        # Folded, subtly striated layers. The lining is dyed with the headdress, independent of hair colour.
        length=(9.27 if F else 4.36) if not covered else (4.68 if F else 3.42)
        helmetTie=code in ('MM3','MR6','MM1','MM2','MR5','MM5','CM1','CM5')
        if helmetTie:length+=.92
        longSide=1.41 if F and s==1 and not covered else .5
        for i in range(3 if band else 2):
            y=length+longSide-i*(1.51 if F else .86)
            def at(t):
                a,b,c,d=[hp(s*x,h,z) for x,h,z in [
                  (5.64+i*1.21,6.12,8.83-i*1.81),(8.51+.619*i,3.44,6.64-i*1.83),
                  (7.24+i*.96,-.79*y,6.12-i*2.41),(5.39+i*1.21,-y,4.87-i*2.64)]]
                p=bez([a,b,c,d],t)
                if F:
                    p+=V((s*(-.49*sin(pi*t*2.242)+.148*t),0,.41*sin(pi*t)))
                return p
            def width(t):return (1.232-.161*i)*(.071+(.89+.29*sin(pi*t))*(1-t**1.63)**.64)
            dye=patina(plum,.778+.103*i)
            ribbon([at(t) for t in span(13)],width,dye,HED,radial(s*(.653+.265*i)),lambda t:.572*width(t),shade=-.246)
            path=[at(t)+radial(s*(.613+.284*i))*width(t)*.573 for t in span(10,.071,.89)]
            rope(path,.085,patina(plum,1.021),HED,4,metallic=False)
        if helmetTie and not covered:
            t=.591 if F else .66
            p=at(t)+n*.29
            disk(p,Y,1.13,metal,.84,9)
            disk(p-Y*.66,Y,1.06,patina(metal,.81),.3,9)
            pin(p+n*1.02,n,.36,jewel,n=6)
    if band and code not in ('MM5','MM7','MR5','MR2','CR2'):
        napeBinding(plum,metal)
def napeBinding(c,edge):
    # Keep the back of an open hat finished. Narrow flutes at the side turn into a velvet ribbon at centre back.
    d={'MR6':-6.27,'MM2':-4.17,'MM3':-5.07,'MM1':-3.73}[code]
    for s in [-1,1]:
        def drape(t,u=0):
            a=s*(1.92+1.19*t+u*.224)
            return ringp(a,d+1.27*t+.37*sin(t*4.7)+1.34*(1-t)**2+u*1.22,9.72-.26*t,11.68-.11*t,-1.87)
        path=[drape(t) for t in span(12)]
        ribbon(path,lambda t:1.56-t*.78,cloth,HED,lambda t:radial(s*(1.92+1.19*t)),.671,edge)
    p=hp(0,d+1.,-13.67)
    disk(p,-Z,1.89,edge,.71,10)
    gemcut(p-Z*.43,-Z,1.41,jewel,1.27,4,seat=metal,simple=True)
    for s in [-1,1]:
        v=[p,p+V((s*3.91,-2.22,-1.77)),hp(s*3.53,-8.84,-11.64),hp(s*(3.39 if F else 3.12),-11.62 if F else -10.41,-12.61 if F else -12.04)]
        ribbon(arc(v,11),lambda t:1.39+.27*t,cloth,HED,-Z,.43,metal)
        pin(v[-1]+V((.0,.87,-.47)),-Z,.39,metal,n=6)
