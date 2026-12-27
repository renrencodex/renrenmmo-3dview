"""瓷白龙缰。龙冠颈部、鬃毛、张开的吻部与面盔共用同一金色滚边。"""
def porcelainCrest(p,scale,c,trim):
    # The dragon turns slightly inward so that the open mouth can be read from the front.
    X0=V((.894,0,.448)).normalized();Z0=V((-.448,0,.894)).normalized()
    def loc(x,y,z):return p+(X0*x+Y*y+Z0*z)*scale
    def v(x,y,z):return (X0*x+Y*y+Z0*z).normalized()
    cream=tone('ffeac2');pale=tone('e69c41');shade=tone('874329')
    # Arched scale-covered neck, then the head and two freely projecting jaws.
    rings=[(-.47,0,3.713,5.344),(.64,-1.13,3.88,5.46),(2.31,-2.48,3.61,4.38),
           (4.16,-3.22,3.34,3.717),(6.61,-3.71,3.16,3.12),(8.83,-3.31,3.337,3.23),
           (10.73,-2.21,3.43,3.77),(12.41,-1.23,3.69,4.124),(14.63,-.48,2.537,3.91),
           (15.91,.0,.41,2.34)]
    def neck(a,t,h=0):
        z,r,d=curve(rings,t)
        return loc(sin(a)*(r+h),t,z+cos(a)*(d+h))
    grating(span(22,0,TAU),sorted(set([t[0] for t in rings]+span(14,0,15.77))),neck,
        lambda a,t:patina(c,.678+.16*cos(a)+.086*sin(a*6+t*.88)+.29*bell(t-9.17,3.81)),loop=True,cap=True,finish='hammer')
    for side in [-1,1]:
        # Overlapping scales on the arc of the neck.
        for j in range(5):
            for i in range(4):
                a=side*(.63+i*.493+.211*(j%2))
                y=11.39-2.21*j+(i-1.5)*.433
                def at(t,u):
                    b=a+t*.323*(.43+.57*u)
                    return neck(b,y+u*2.43+.58*t*t,.071+.377*(1-u)+.083*cos(t*pi))
                grating([-1,-.53,0,.53,1],[0,.08,.45,1],at,
                  lambda t,u:patina(trim if u<.07 else cream,.761+.24*(1-t*t)+.19*(u<.1)+.109*cos(y)))
        for j in range(2):
            a=side*(.303+.203*j)
            path=[neck(a+(side*.11*sin(t*pi)),.37+t*11.523,.262) for t in span(16)]
            ribbon(path,.286 if j else .55,trim if j else cream,HED,v(side*.437,0,1),.326)
        rope([neck(side*2.356,t,.231) for t in span(13,.63,14.76)],.394,trim,HED,6)
    # Short inlet on a turned metal seat. Separate tips at front and back.
    for j in [0,1]:
        rope([neck(a,.473+j*.881,.457) for a in span(24,0,TAU)],.468,trim,HED,8,closed=True)
    for i in range(12):
        a=i*pi/6
        pin(neck(a,.91,.79),v(sin(a),.2,cos(a)),.397,gold,n=6)
    for j in (-1,1):
        q=neck(0 if j==1 else pi,.61,.11)
        sweepHorn([q,q+Z0*j*3.31-Y*1.71,q+Z0*j*3.61+Y*2.43],.954,trim,n=9,sides=7)
    # Swaged mane: four deep curls, each breaking into a second, lighter stroke.
    for j in range(4):
        y=14.84-j*3.62;z=curve(rings,y)[0]-1.54
        for side in [-1,1]:
            def knot(x,h,d):return loc(side*x,y+h,z+d)
            long=(.93-.086*j)
            pts=[knot(1.4,.23,1.1),knot(2.33,1.344,-.41),knot(2.63,2.36,-3.11),
              knot(2.53,2.11,-5.99),knot(2.313,1.17,-8.16*long),
              knot(2.14,1.51,-10.313*long),knot(1.971,2.73,-10.56*long),
              knot(1.96,3.343,-9.763*long),knot(1.92,2.933,-9.119*long)]
            path=through(pts,3)
            def width(t):return (.39+.99*bell(t-.263,.309)+.17*bell(t-.711,.176))*(1-.61*t**5)
            rope(path,lambda t:(width(t)*scale,.921*width(t)*scale),pale,HED,8,look=X0*side)
            strand=[q+X0*side*(.88*scale*width(t)) for t,q in zip(span(len(path)-1),path)]
            rope(strand,lambda t:.133+.431*sin(pi*t),cream,HED,5,look=X0*side)
    # Tapering snout with a brow plane and a cut under the cheekbone.
    profile=[(-4.77,12.431,1.134,1.25),(-2.723,12.817,3.15,2.76),(-.5,13.074,3.284,3.236),
          (1.286,13.269,3.02,3.057),(3.61,12.621,2.67,2.456),(5.716,11.686,2.173,1.862),
          (7.371,10.934,1.96,1.476),(9.416,10.371,2.149,1.773),(10.61,10.121,1.719,1.57),
          (11.439,9.323,1.353,1.11),(11.691,8.51,.815,.649)]
    def snout(a,t,d=0):
        y,r,h=curve(profile,t)
        return loc((r+d)*powc(cos(a),.843),y+(h+d)*powc(sin(a),.842),t)
    grating(span(20,0,TAU),sorted(set([k[0] for k in profile]+span(11,-4.1,11.31))),snout,
       lambda a,t:patina(c,.95+.246*sin(a)+.13*cos(a*4+.18*t)-.162*bell(t-4,2.11)),loop=True,cap=True)
    path=[snout(pi*.5,t,.173) for t in span(14,-2.36,11.63)]
    ribbon(path,lambda t:1.036-.56*t,cream,HED,Y,.529,trim)
    jaw=[loc(0,y,z) for y,z in [(11.1,1.017),(10.412,2.18),(9.318,3.713),(7.161,5.321),
             (6.321,7.153),(6.678,8.646),(7.31,9.31)]]
    rope(through(jaw),lambda t:(.431+1.59*(1-t)**.76,.416+(.927-.69*t)),c,HED,11,look=Y)
    for side in [-1,1]:
        n=v(side,.043,.11)
        q=loc(side*2.294,11.57,1.22)
        cabochon(q,n,2.649*scale,2.16*scale,1.236*scale,c,tilt=.31*side,n=13,rows=6)
        eye=loc(side*2.733,13.17,4.03)
        cabochon(eye,n,1.378*scale,.839*scale,.506*scale,shade,.35*side,n=12,rows=5)
        pin(eye+.34*n,n,scale*.629,ink,n=6)
        pin(eye+.794*n+Y*.26,n,.163,pearl,n=5)
        path=through([loc(side*x,h,z) for x,h,z in [(1.53,11.41,7.81),(2.94,13.57,4.79),(3.614,14.07,3.059),(3.739,14.84,.816),(3.67,16.682,-1.53),(3.182,18.46,-3.17)]])
        ribbon(path,lambda t:.11+.731*sin(pi*t),trim,HED,n,.591,cream)
        for i in [0,1]:
            q=loc(side*(1.49+1.073*i),15.36-i*1.386,2.31-i*1.679)
            sweepHorn([q,q+n*(1.413+.29*i)-Z0*2.7+Y*1.91,q+n*1.79-Z0*(3.26+2.297*i)+Y*(4.81-i*.91)],1.19*scale,
                c,n=8,sides=7,tip=trim)
        q=loc(side*1.823,10.682,9.771)
        cabochon(q,v(side,.03,.51),.953*scale,.558*scale,.448*scale,bronze,.39*side,n=10,rows=5)
        pin(q+n*.311,n,.424*scale,ink,n=6)
        path=[p+n*(.972-.441*t) for t,p in zip(span(6),jaw)]
        rope(through(path),.327,trim,HED,6)
        rope([snout(pi+.39 if side<0 else -.39,z,.031) for z in span(9,3.31,11.521)],.236,trim,HED,5)
        for j in range(2):
            q=loc(side*1.134,9.831-j*.233,6.97+j*2.391)
            sweepHorn([q,q-Y*(.931 if j else .537),q-Y*(1.951 if j else 1.134)-Z0*.49],.474*scale,trim,n=6,sides=6)
