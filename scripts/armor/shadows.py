"""对单件的真实网格取近距离遮蔽，阴影不会在脱下其他装备后留在身上。"""
from mathutils.bvhtree import BVHTree
def contactShadow(ob):
    import numpy as np
    mesh=ob.data
    verts=mesh.vertices
    pts=[v.co.copy() for v in verts]
    mesh.calc_loop_triangles()
    tv=[tuple(p.vertices) for p in mesh.loop_triangles if p.area>1.e-12]
    bvh=BVHTree.FromPolygons(pts,tv,all_triangles=True)
    n=16
    # Stable hemisphere sampling with a cosine distribution, in centimetres.
    sample=[(cos(i*2.39996323)*sqrt((i+.46)/n),sin(i*2.39996323)*sqrt((i+.46)/n),sqrt(1-(i+.46)/n)) for i in range(n)]
    stride=.031 if ob['slot'] in ('head','hands','belt') else .044
    ao=[]
    for p,v in zip(pts,verts):
        normal=v.normal.copy()
        if normal.length_squared<.5:ao.append(.4);continue
        east=normal.orthogonal().normalized()
        north=normal.cross(east)
        origin=p+normal*.00057
        shade=0.
        for a,b,h in sample:
            ray=east*a+north*b+normal*h
            d=bvh.ray_cast(origin,ray,stride)[3]
            if d is not None:
                shade+=max(0.,1.-(d/stride)**.63)
        ao.append(shade/n)
    # Two small bilateral smoothing passes avoid banding on shallow bevels.
    a=np.array(ao,dtype=np.float64)
    edges=np.array(tv,dtype=np.int32)
    row=edges.reshape(-1);col=edges[:,(1,2,0)].reshape(-1)
    count=np.maximum(1,np.bincount(row,minlength=len(a))+np.bincount(col,minlength=len(a)))
    for j in range(2):
        mean=(np.bincount(row,weights=a[col],minlength=len(a))+np.bincount(col,weights=a[row],minlength=len(a)))/count
        a=a*.56+.44*mean
    attr=mesh.color_attributes['Inlay'].data
    li=np.empty(len(mesh.loops),dtype=np.int32);mesh.loops.foreach_get('vertex_index',li)
    col=np.empty((len(li),4),dtype=np.float32);attr.foreach_get('color',col.ravel())
    glass=list(mesh.get('facet_ranges',[]))
    for left,right in zip(glass[::2],glass[1::2]):a[left:right]*=.13
    if glass:del mesh['facet_ranges']
    contact=np.maximum(.18,1-a[li]*1.21)
    col[:,:3]*=contact[:,None]**np.array([[1.44,1.48,1.18]])
    attr.foreach_set('color',col.ravel())
