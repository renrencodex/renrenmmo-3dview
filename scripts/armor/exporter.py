
# Embedded glTF output is produced from the editable Blender meshes. Joint
# hierarchy and local-to-world frames follow the game, not a display skeleton.
from array import array
def emitGLB(file,rigdata,objects,paths):
    bones=rigdata['bones']
    j={'asset':{'version':'2.0','generator':'人人大陆 · Blender 成衣工坊 '+bpy.app.version_string},
       'scene':0,'scenes':[{'name':'Assembly','nodes':[],'extras':{'design':item['key'],'itemSet':item['id'],'heightHeelCM':H,'keepFace':item['showFace'],'keepHair':item['showHair']}}],
       'nodes':[],'skins':[],'accessors':[],'bufferViews':[],'meshes':[],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]}
    stream=bytearray()
    def buffer(blob,target=None):
        obj={'buffer':0,'byteOffset':len(stream),'byteLength':len(blob)}
        stream.extend(blob)
        stream.extend(b'\0'*((-len(stream))%4))
        if target:obj['target']=target
        j['bufferViews'].append(obj)
        return len(j['bufferViews'])-1
    def arraydata(v,format,n,bounds=False,indices=False,normalize=False):
        vals=array(format,v)
        assert len(vals)>0 and len(vals)%n==0
        q={'bufferView':buffer(vals.tobytes(),None if n==16 else 34963 if indices else 34962),
           'componentType':{'B':5121,'H':5123,'I':5125,'f':5126}[format],'count':len(vals)//n,'type':{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[n]}
        if bounds:
            q['min']=[min(vals[i::n]) for i in range(n)];q['max']=[max(vals[i::n]) for i in range(n)]
        if normalize:q['normalized']=True
        j['accessors'].append(q)
        return len(j['accessors'])-1
    for i,mat in enumerate(MATS):
        pbr={'baseColorFactor':[1,1,1,1],'roughnessFactor':.58 if i!=2 else .47,'metallicFactor':.25 if i==2 else .045 if heavy else 0}
        if i<len(paths):
            blob=paths[i].read_bytes()
            if i<2:assert hashlib.sha256(blob).hexdigest()==item['hash'][1-i]
            j['images'].append({'name':['Panels','Reverse','Artisan'][i],'mimeType':'image/png','bufferView':buffer(blob)})
            j['textures'].append({'sampler':0,'source':i})
            pbr['baseColorTexture']={'index':i}
        if i==2 and len(paths)==4:
            blob=paths[3].read_bytes()
            j['images'].append({'name':'Finish','mimeType':'image/png','bufferView':buffer(blob)})
            j['textures'].append({'sampler':0,'source':3})
            pbr['metallicRoughnessTexture']={'index':3}
            pbr['roughnessFactor']=pbr['metallicFactor']=1.
        j['materials'].append({'name':mat.name,'doubleSided':True,'pbrMetallicRoughness':pbr})
    indices={b['name']:i for i,b in enumerate(bones)}
    mats=[asmat(b['world']) for b in bones]
    inv=[]
    for i,b in enumerate(bones):
        world=mats[i]
        local=mats[b['up']].inverted()@world if b['up']>=0 else world
        t,q,s=local.decompose()
        q.normalize()
        data={'name':b['name'],'translation':list(t),'rotation':[q.x,q.y,q.z,q.w]}
        if any(abs(c-1)>1e-5 for c in s):data['scale']=list(s)
        children=[a['id'] for a in bones if a['up']==i]
        if children:data['children']=children
        if b['up']<0:j['scenes'][0]['nodes'].append(i)
        j['nodes'].append(data)
        inv.extend(c for r in world.inverted().transposed() for c in r)
    j['skins'].append({'name':'Human','skeleton':0,'joints':list(range(len(bones))),'inverseBindMatrices':arraydata(inv,'f',16)})
    total=0
    for ob in objects:
        me=ob.data;me.calc_loop_triangles()
        uv=me.uv_layers[0].data
        color=me.color_attributes['Inlay'].data
        joints=[];vertex=[];normals=[]
        for v in me.vertices:
            p=(v.co.x,v.co.z,-v.co.y)
            vertex.append(p)
            ws=sorted([(indices[ob.vertex_groups[g.group].name],g.weight) for g in v.groups if g.weight>0],key=lambda pair:(-pair[1],pair[0]))
            assert 0<len(ws)<=4
            wsum=sum(a[1] for a in ws)
            assert .999<wsum<1.001
            ws=[(b,w/wsum) for b,w in ws]+[(0,0.)]*(4-len(ws))
            joints.append((tuple(a[0] for a in ws),tuple(a[1] for a in ws)))
            n=v.normal
            normals.append((n.x,n.z,-n.y))
        primitives=[]
        for material in range(3):
            P=[];N=[];U=[];W=[];J=[];C=[];IX=[];unique={}
            for tri in me.loop_triangles:
                if tri.material_index!=material or tri.area<.000000000008:continue
                for l in tri.loops:
                    loop=me.loops[l];v=loop.vertex_index
                    u1,v1=uv[l].uv if material<len(paths) else (0,0)
                    col=tuple(round(255*sat(c)) for c in color[l].color)
                    nr=me.corner_normals[l].vector
                    if nr.length<.99 or nr.length>1.01:nr=tri.normal.normalized()
                    norm=(nr.x,nr.z,-nr.y)
                    k=(v,round(u1*65535),round(v1*65535),col,tuple(round(c*16384) for c in norm))
                    if k not in unique:
                        unique[k]=len(P)//3
                        P+=vertex[v];N+=norm;J+=joints[v][0];W+=joints[v][1]
                        if material<len(paths):U.extend([u1,1-v1])
                        C.extend(col)
                    IX.append(unique[k])
            if not IX:continue
            total+=len(IX)//3
            attr={'POSITION':arraydata(P,'f',3,True),'NORMAL':arraydata(N,'f',3),'JOINTS_0':arraydata(J,'B',4),'WEIGHTS_0':arraydata(W,'f',4)}
            if U:attr['TEXCOORD_0']=arraydata(U,'f',2)
            if C:attr['COLOR_0']=arraydata(C,'B',4,normalize=True)
            primitives.append({'attributes':attr,'indices':arraydata(IX,'H' if len(P)<196605 else 'I',1,False,True),'material':material,'mode':4})
        assert primitives
        j['scenes'][0]['nodes'].append(len(j['nodes']))
        j['nodes'].append({'name':ob.name,'mesh':len(j['meshes']),'skin':0,'extras':{'slot':ob['slot'],'item':ob['item']}})
        j['meshes'].append({'name':'Armor_'+ob['slot'],'primitives':primitives})
    j['buffers']=[{'byteLength':len(stream)}]
    head=json.dumps(j,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode('utf8')
    head+=b' '*((-len(head))%4)
    file.parent.mkdir(exist_ok=True,parents=True)
    file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(head)+len(stream),len(head),b'JSON')+head+struct.pack('<I4s',len(stream),b'BIN\0')+stream)
    return total
def buildRig(data,col):
    arm=bpy.data.armatures.new('Human_'+data['sex'])
    ob=bpy.data.objects.new('Human',arm)
    col.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb=[]
    for i,b in enumerate(data['bones']):
        bone=arm.edit_bones.new(b['name'])
        if b['up']>=0:bone.parent=eb[b['up']]
        m=mconv(asmat(b['world']))
        bone.head=m.translation
        bone.tail=bone.head+m.to_3x3()@V((0,.06,0))
        bone.align_roll(m.to_3x3()@V((0,0,1)))
        children=[n for n in data['bones'] if n['up']==i]
        if children:
            length=(V(children[0]['point'])-V(b['point'])).length*.01
            bone.length=sat(length,.015,.215)
        else:bone.length=.018
        eb.append(bone)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    ob.data.display_type='STICK'
    ob.show_in_front=False
    for b in data['bones']:
        t=ob.data.bones[b['name']].matrix_local
        a=mconv(asmat(b['world']))
        assert (t.translation-a.translation).length<.0001,b['name']
    return ob
def addMat(label,p=None,finish=None):
    mat=bpy.data.materials.new(name=label)
    mat.diffuse_color=(.55,.5,.42,1.)
    if not mat.node_tree:mat.use_nodes=True
    mat.use_backface_culling=False
    ns=mat.node_tree.nodes
    n=next(x for x in ns if x.type=='BSDF_PRINCIPLED')
    n.inputs['Metallic'].default_value=.25 if p is None else .045 if heavy else 0
    n.inputs['Roughness'].default_value=.47 if p is None else .58
    if p:
        tex=ns.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(p),check_existing=False)
        tex.location=(-780,570)
        tex.label='工艺纹理' if finish else '内嵌原画'
        tex.extension='EXTEND'
        tex.image.pack()
        tex.image.filepath='//'+p.name
        contact=ns.new('ShaderNodeVertexColor');contact.layer_name='Inlay';contact.location=(-720,180)
        mix=ns.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
        mix.location=(-330,410)
        mat.node_tree.links.new(tex.outputs['Color'],mix.inputs[1])
        mat.node_tree.links.new(contact.outputs['Color'],mix.inputs[2])
        tex=mix
    else:
        tex=ns.new('ShaderNodeVertexColor')
        tex.layer_name='Inlay'
        tex.location=(-410,370)
    if finish:
        n.location=(93,210)
        f=ns.new('ShaderNodeTexImage')
        f.label='粗糙度 G · 金属度 B'
        f.location=(-784,-119)
        f.image=bpy.data.images.load(str(finish),check_existing=False)
        f.extension='EXTEND'
        f.image.colorspace_settings.name='Non-Color'
        f.image.pack()
        f.image.filepath='//'+finish.name
        separate=ns.new('ShaderNodeSeparateColor')
        separate.location=(-332,-118)
        separate.mode='RGB'
        mat.node_tree.links.new(f.outputs['Color'],separate.inputs[0])
        mat.node_tree.links.new(separate.outputs[1],n.inputs['Roughness'])
        mat.node_tree.links.new(separate.outputs[2],n.inputs['Metallic'])
        bump=ns.new('ShaderNodeBump')
        bump.location=(-218,-423)
        bump.label='刻线与织纹'
        bump.inputs['Strength'].default_value=.276
        bump.inputs['Distance'].default_value=.00151
        toneImage=next(tex for tex in ns if tex.type=='TEX_IMAGE' and tex!=f)
        mat.node_tree.links.new(toneImage.outputs[0],bump.inputs['Height'])
        mat.node_tree.links.new(bump.outputs[0],n.inputs['Normal'])
    mat.node_tree.links.new(tex.outputs['Color'],n.inputs['Base Color'])
    return mat
def pose(arm):
    # An unkeyed inspection pose. Revert with Alt R on the two upper arms.
    for s in [-1,1]:
        b=arm.pose.bones['upperarm_'+choose(s)]
        basis=b.bone.matrix_local.to_quaternion()
        rot=Quaternion(V((0,-1,0)),-s*radians(77))
        b.rotation_mode='QUATERNION'
        b.rotation_quaternion=basis.inverted()@rot@basis
    bpy.context.view_layer.update()
def showroom():
    sc=bpy.context.scene
    sc.unit_settings.system='METRIC';sc.unit_settings.length_unit='CENTIMETERS'
    sc.render.fps=30
    sc.view_settings.view_transform='Standard'
    sc.view_settings.look='None'
    if sc.world is None:sc.world=bpy.data.worlds.new('Studio')
    sc.world.color=(.22,.23,.27)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active;v.shading.type='MATERIAL'
                v.shading.studio_light='studio.exr'
                v.shading.studiolight_background_alpha=0
                v.shading.studiolight_rotate_z=.34
                v.overlay.show_overlays=False
                v.region_3d.view_distance=2.95
                v.region_3d.view_location=(0,0,.99)
                v.region_3d.view_rotation=Quaternion((0,0,1),radians(12))@Quaternion((1,0,0),radians(87))
                v.region_3d.view_perspective='ORTHO'
def run(key,root,out,raw,options):
    global MATS
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.preferences.filepaths.file_preview_type="NONE" if hasattr(bpy.context.preferences.filepaths,"file_preview_type") else "NONE"
    start=time.monotonic()
    d=read(BASE/'plans'/(key+'.json'));rigdata=read(BASE/('rig'+d['sex']+'regular.json'))
    init(d,rigdata)
    folder=out/item['folder']
    paths=[root/item['atlas'],root/item['turn'],swatchImage(),_FINISH_PATH]
    caption=item['name']+' · '+('成年女版' if F else '成年男版')
    collection=bpy.data.collections.new(caption)
    bpy.context.scene.collection.children.link(collection)
    rig=buildRig(rigdata,collection)
    MATS=[addMat('RRA_Panel',paths[0]),addMat('RRA_Turn',paths[1]),addMat('RRA_Inlay',paths[2],paths[3])]
    setNormal(MATS[-1])
    shirt();trouse();shoes();waist();gauntlets();shoulders();head()
    fittings()
    for block in pieces.values():preparePaint(block)
    objects=[p.make(rig,collection) for p in pieces.values()]
    assert len(objects)==7
    for ob in objects:
        sealNormals(ob)
        finishCap(ob)
        polishRelief(ob)
        finishCap(ob)
        guardCharts(ob)
    if "--draft" not in options:
        for ob in objects:contactShadow(ob)
    pose(rig)
    if key=='MK3M':
        # Test the fine, sloped ribs of the shell in the inspection pose too.
        cap=next(o for o in objects if o["slot"]=="head")
        polishRelief(cap,posed=True)
        guardCharts(cap)
    result=raw/(key+'.glb')
    count=emitGLB(result,rigdata,objects,paths)
    if not (raw/'relief.png').exists() or _NORMAL_PATH.stat().st_size!=(raw/'relief.png').stat().st_size:(raw/'relief.png').write_bytes(_NORMAL_PATH.read_bytes())
    if '--raw-only' not in options:
        folder.mkdir(parents=True,exist_ok=True)
        sc=bpy.context.scene
        # Drop unused painting slots only after exporting the unified runtime atlas.
        for ob in objects:
            me=ob.data
            used={q.material_index for q in me.polygons}
            for j in reversed(range(len(me.materials))):
                if j not in used:me.materials.pop(index=j)
        sc['套装']=caption;sc['纹章']=item['theme'];sc['制作']=item['desc']
        sc['表面工艺']='十七个工艺区域，附切线空间法线、遮蔽、粗糙度和金属度。原画裁片单独保留。'
        sc['绑定说明']='七处网格共用 Human。姿态模式全选后按 Alt R 复位为游戏绑定姿势。'
        showroom()
        bpy.context.view_layer.objects.active=objects[1]
        objects[1].select_set(True)
        target=folder/(key+'_'+item['name']+'_'+('女' if F else '男')+'.blend')
        bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
    print('SUIT',key,len(objects),'parts',count,'faces',round(time.monotonic()-start,2),'sec',flush=True)
