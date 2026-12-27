"""缝制腰包和皮囊。袋身、风琴褶、翻盖滚边、皮舌、搭扣使用同一安装点。"""
def satchel(p,n,r,aspect,c,edging,w,tilt=0,wide=False,loop=True):
    e,f,g=frame(n)
    a=e*cos(tilt)+f*sin(tilt);b=-e*sin(tilt)+f*cos(tilt)
    def pos(x,y,z):return p+r*(x*a+y*b*aspect+z*g)
    def row(t,v):
        u=powc(sin(t),.382);z=powc(cos(t),.477)
        mult=curve([(-1,.817),(-.863,1),(-.458,1.038),(.436,.962),(.887,.966),(1,.871)],v)[0]
        return pos(u*mult,v,(.487 if wide else .322)*mult*z-.061*u*u+.063)
    grating(span(16,0,TAU),[-1,-.937,-.863,-.783,-.356,.031,.471,.811,.947,1],row,
        lambda t,v:patina(c,.748+.069*sin(t*6+v)+.168*cos(t)-.169*bell(v+.903,.07)+.171*bell(v+.79,.093)),w,True,cap=patina(c,.281),finish='hide')
    q=.636 if wide else .486
    def cover(t,v):
        xx=t*(.918-.056*(1-v)**2)
        y=lerp(.019+.156*abs(t)**1.827,.964,v)
        return pos(xx,y,q-.09*t*t+.053*sin(v*pi)-.627*v**11)
    hue=colorMix(c,bronze,.187)
    grating(span(9,-1,1),[0,.111,.316,.72,.846,.941,1],cover,lambda t,v:patina(hue,.841+.159*sin(pi*v)+.18*bell(v-.17,.11)-.147*t*t),w,finish='hide')
    path=[cover(t,0) for t in span(12,-1,1)]
    rope(path,r*.052,edging,w,5,look=n)
    for i in [-1,1]:
        rope([cover(i,t) for t in [0,.31,.69,.86,.951,1]],r*.044,edging,w,5,look=n)
        p0=pos(i*.771,-.681,q-.106)
        pin(p0,g,r*.069,edging,w,n=5)
    path=[pos(0,t,q+.032-.107*ease(-.181,-.67,t)) for t in span(6,-.636,.311)]
    ribbon(path,r*.154,c,w,g,r*.121,edging)
    if loop:
        path=[pos(x,y,q+.137) for x,y in [(-.193,-.344),(-.239,-.297),(-.239,-.038),(-.168,.026),(.171,.026),(.237,-.04),(.237,-.29),(.179,-.344)]]
        rope(path,r*.061,edging,w,5,look=g,closed=True)
        rope([pos(0,.078,q+.204),pos(0,-.164,q+.188)],r*.049,edging,w,5)
    pin(pos(0,-.497 if loop else -.211,q+.065),g,r*(.073 if loop else .177),edging,w,n=7)
