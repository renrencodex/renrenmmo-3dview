"""Physical fittings for small ornaments. World-space distances below are metres."""
from mathutils.bvhtree import BVHTree
from collections import defaultdict
def facets(block):
    tmp=bpy.data.meshes.new('AssemblyProbe')
    try:
        tmp.from_pydata(block.pts,[],block.faces)
        tmp.update()
        tmp.calc_loop_triangles()
        return [tuple(t.vertices) for t in tmp.loop_triangles]
    finally:bpy.data.meshes.remove(tmp)
def openingEdges(pts,ts,eps=.000028):
    # Separate coincident outward-facing plates. Move a whole local patch together so
    # that a small relief doesn't turn into a row of spikes on a polished surface.
    tree=BVHTree.FromPolygons(pts,ts,all_triangles=True,epsilon=eps)
    fields=defaultdict(list)
    for j,k in tree.overlap(tree):
        if k<=j:continue
        tj=ts[j];tk=ts[k]
        if any(i in tj for i in tk):continue
        a,b,c=(pts[i] for i in tj);u,v,w=(pts[i] for i in tk)
        n=(b-a).cross(c-a);m=(v-u).cross(w-u)
        if n.length_squared<1.e-20 or m.length_squared<1.e-20:continue
        n.normalize();m.normalize()
        if n.dot(m)<.9987:continue
        dist=[(p-u).dot(m) for p in (a,b,c)]
        if min(dist)>eps or max(dist)<-eps:continue
        if not overlaps2d(a,b,c,u,v,w,n,m,eps):continue
        sign=1 if sum(dist)<=0 else -1
        fields[tk].append(m*sign)
    adj=defaultdict(list)
    for tri,planes in fields.items():
        for i in tri:adj[i].extend(planes)
    for i,vv in adj.items():
        delta=sum(vv,V((0,0,0)))
        if delta.length<.05:delta=vv[0]
        pts[i]+=delta.normalized()*.000087
    return len(fields)
def overlaps2d(a,b,c,u,v,w,n,m,eps):
    def overlap(a,b,c,u,v,w,n):
        e=(b-a).cross(n);f=(c-b).cross(n);g=(a-c).cross(n)
        return min((p-a).dot(e) for p in (u,v,w))<0 and min((p-b).dot(f) for p in (u,v,w))<0 and min((p-c).dot(g) for p in (u,v,w))<0
    return overlap(a,b,c,u,v,w,n) and overlap(u,v,w,a,b,c,m)

def bracketHead(block,ts):
    trim=tone(item["style"]["trim"])
    pts=block.pts
    parent=list(range(len(pts)))
    def top(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    def join(i,j):
        i,j=top(i),top(j)
        if i!=j:parent[max(i,j)]=min(i,j)
    for a,b,c in ts:
        join(a,b);join(a,c)
    islands=[top(i) for i in range(len(pts))]
    tr=BVHTree.FromPolygons(pts,ts,all_triangles=True)
    for j,k in tr.overlap(tr):
        if j<k and islands[ts[j][0]]!=islands[ts[k][0]]:join(ts[j][0],ts[k][0])
    for i,pt in enumerate(pts):
        for loc,_,k,gap in tr.find_nearest_range(pt,.00043):
            if k is not None and islands[ts[k][0]]!=islands[i]:join(i,ts[k][0])
    # Build a short pin or bezel for each free ornament, going from the nearest
    # already soldered surface to the next ornament. A chain needs only one pin.
    groups=defaultdict(list)
    for i in range(len(parent)):groups[top(i)].append(i)
    if len(groups)<2:return []
    master=max(groups,key=lambda k:len(groups[k]))
    done=set([master]);new=[]
    while len(done)<len(groups):
        anch=[t for t in ts if top(t[0]) in done]
        sub=BVHTree.FromPolygons(pts,anch,all_triangles=True)
        candidates=[]
        for other,vs in groups.items():
            if other in done:continue
            best=None
            for i in vs:
                loc,n,j,d=sub.find_nearest(pts[i])
                if d!=None and (best==None or d<best[0]):best=(d,other,loc,pts[i],i,anch[j][0])
            if best:candidates.append(best)
        if not candidates:break
        candidates.sort(key=lambda q:q[0])
        for d,other,loc,end,i,j in candidates:
            if d>candidates[0][0]+.0003 and d>.0012:break
            done.add(other)
            if d<.00018:continue
            # Sink both ends in each part. Pins are slender, closed, and visibly formed.
            u,v=invcoords(loc),invcoords(end)
            direction=(v-u).normalized()
            length=(v-u).length
            gauge=sat(.068+.056*length,.071,.164)
            w=weave(block.w[i],block.w[j],.38)
            if length<.59:
                cord([u-direction*.119,v+direction*.082],[gauge*1.32,gauge],w,patina(trim,.82),7)
            else:
                p,q=u-direction*.108,v+direction*.074
                cord([p,p.lerp(q,.19),p.lerp(q,.82),q],[gauge*1.36,gauge*.92,gauge*.92,gauge*1.14],w,patina(trim,.91),8)
            new.append((round(10*length,2),[round(x,2) for x in v]))
    return new
def fittings():
    measurements={}
    for name,block in pieces.items():
        if not block.faces:continue
        ts=facets(block)
        adj=[]
        for _ in range(4):
            count=openingEdges(block.pts,ts)
            if not count:break
            adj.append(count)
        if name=='head':
            use('head')
            assert not block.localToBind
            pins=bracketHead(block,ts)
            print('MOUNTS',code,'pins',len(pins),'longest',max((p[0] for p in pins),default=0.),'mm',str(pins)[:385],flush=True)
        measurements[name]=adj
    print('RELIEF',code,measurements,flush=True)

def polishRelief(ob,loops=13,posed=False):
    """Inspect coplanarity a second time after bending and beauty triangulation."""
    import bmesh
    me=ob.data
    if ob['slot']!='head':return
    fixes=[]
    for turn in range(loops):
        bm=bmesh.new()
        if posed:
            bpy.context.view_layer.update()
            bm.from_object(ob,bpy.context.evaluated_depsgraph_get())
            bm.transform(ob.matrix_world)
        else:bm.from_mesh(me)
        bmesh.ops.triangulate(bm,faces=bm.faces[:])
        if not posed:bm.normal_update()
        bm.verts.index_update()
        pts=[v.co.copy() for v in bm.verts]
        tris=[tuple(v.index for v in f.verts) for f in bm.faces]
        normals=[f.normal.copy() for f in bm.faces]
        bm.free()
        bvh=BVHTree.FromPolygons(pts,tris,all_triangles=True)
        seen=set()
        nudge=defaultdict(list)
        for idx,tri in enumerate(tris):
            a,b,c=[pts[k] for k in tri]
            n=normals[idx]
            center=(a+b+c)/3
            for p in (center,center.lerp(a,.6),center.lerp(b,.6),center.lerp(c,.6)):
                for q,_,t,d in bvh.find_nearest_range(p,.000017):
                    if t is None or idx==t or n.dot(normals[t])<.99895:continue
                    pair=(min(t,idx),max(t,idx))
                    target=tris[t]
                    if pair in seen or any(k in tri for k in target):continue
                    seen.add(pair)
                    u,v,w=(pts[k] for k in target)
                    # Keep higher-index embossed islands in front of their substrate.
                    signed=(center-(u+v+w)/3).dot(n)
                    if max(target)>max(tri):chosen=target;direction=-1 if signed>0 else 1
                    else:chosen=tri;direction=1 if signed>=0 else -1
                    for i in chosen:nudge[i].append(n*direction)
        if not nudge:break
        fixes.append(len(seen))
        for i,vecs in nudge.items():
            delta=sum(vecs,V((0,0,0)))
            if delta.length<.01:delta=vecs[0]
            me.vertices[i].co+=delta.normalized()*(.000058+.000016*turn)
        me.update()
    if fixes:print("FINISH",code,fixes,flush=True)

def finishCap(ob):
    # Tiny collinear edges on a turned loop (typically on a closed rivet cap) can
    # create a paper-thin triangle when the ngon is tessellated by the renderer.
    me=ob.data
    for turn in range(3):
        me.calc_loop_triangles()
        tiny=[(list(t.vertices),t.polygon_index) for t in me.loop_triangles if t.area<8e-12]
        if not tiny:return
        for tri,poly in tiny:
            a,b,c=[me.vertices[i] for i in tri]
            u,v,w=max([(a,b,c),(b,c,a),(c,a,b)],key=lambda ids:(ids[1].co-ids[0].co).length)
            normal=me.polygons[poly].normal
            move=(v.co-u.co).cross(normal)
            if move.length<1e-11:move=(v.co-u.co).orthogonal()
            if move.length<1e-10:move=Y
            w.co+=move.normalized()*(.0000028+.0000016*turn)
        me.update()

def sealNormals(ob):
    import bmesh
    me=ob.data
    bm=bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    changed=False
    for e in bm.edges:
        if e.calc_length()>=1.5e-7:continue
        target=e.verts[1]
        spokes=[edge.other_vert(target).co-target.co for edge in target.link_edges if edge!=e and edge.calc_length()>4e-6]
        direction=max(spokes,key=lambda v:v.length).normalized() if spokes else X
        target.co+=direction*.0000033
        changed=True
    mark=[0]*len(bm.verts)
    groups=[]
    for v in bm.verts:
        if mark[v.index]:continue
        members=[];stack=[v]
        closed=True
        while stack:
            a=stack.pop()
            if mark[a.index]:continue
            members.append(a.index)
            mark[a.index]=len(groups)+1
            for e in a.link_edges:
                if not e.is_manifold:closed=False
                link=e.other_vert(a)
                if not mark[link.index]:stack.append(link)
        groups.append((members,closed))
    neg=set()
    bt=bm.copy()
    bmesh.ops.triangulate(bt,faces=bt.faces[:])
    bt.verts.index_update()
    vol=[0.]*len(groups)
    for f in bt.faces:
        j=mark[f.verts[0].index]-1
        if not groups[j][1]:continue
        origin=bm.verts[groups[j][0][0]].co
        a,b,c=[v.co-origin for v in f.verts]
        vol[j]+=a.dot(b.cross(c))/6
    bt.free()
    neg={i+1 for i,v in enumerate(vol) if v< -1.e-12}
    if neg:
        bad=[f for f in bm.faces if mark[f.verts[0].index] in neg]
        bmesh.ops.reverse_faces(bm,faces=bad)
        changed=True
    if changed:
        bm.normal_update()
        bm.to_mesh(me)
        me.update()
    bm.free()
