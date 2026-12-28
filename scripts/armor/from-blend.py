"""读取防具单款工程的网格、权重、UV 和内嵌原画。仅在独立 Blender 后台进程中使用。"""
import bpy
import json
import sys
from pathlib import Path

if not bpy.app.background:
    raise SystemExit("请使用防具大师版的单款导出工具，以免关闭当前工作文件")

HERE = Path(__file__).resolve().parent
for library in ("core.py", "exporter.py"):
    path = HERE / library
    exec(compile(path.read_text(encoding="utf8"), str(path), "exec"), globals())

def embedded(mat,kind):
    def match(n):
        if n.type!="TEX_IMAGE" or not n.image:return False
        if kind=="base":return n.image.colorspace_settings.name!="Non-Color"
        node="NORMAL_MAP" if kind=="relief" else "SEPARATE_COLOR"
        return any(link.to_node.type==node for link in n.outputs["Color"].links)
    texture,=[n for n in mat.node_tree.nodes if match(n)]
    if not texture.image.packed_file:
        raise RuntimeError("必须先打包图像 "+texture.image.name)
    return bytes(texture.image.packed_file.data)
class Packed:
    def __init__(self, material, kind="base"):
        self.snapshot=embedded(material,kind)
    def read_bytes(self):return self.snapshot
def near(a, b, tolerance=0.00001):
    return all(abs(x-y) < tolerance for x, y in zip(a, b))

# 用制作工具的同一套旋转轴和 roll 规则重建一次 Blender 参考骨架。
# 只留数字，打开单款工程之后不再持有前一场景的引用。
rest = {}
def reference(rig):
    if rig["sex"] in rest:
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    arm = buildRig(rig, bpy.context.scene.collection)
    rest[rig["sex"]] = {b.name: [tuple(row) for row in b.matrix_local] for b in arm.data.bones}

def validate_rig(arm, rig):
    assert arm and arm.type == "ARMATURE", "缺少 Human 骨架"
    assert arm.matrix_world.is_identity and len(arm.data.bones) == len(rig["bones"]) == 65
    for spec in rig["bones"]:
        bone = arm.data.bones[spec["name"]]
        if spec["up"] == -1:
            assert not bone.parent
        else:
            assert bone.parent.name == rig["bones"][spec["up"]]["name"]
        original = rest[rig["sex"]][bone.name]
        assert all(near(v, w) for v, w in zip(bone.matrix_local, original)), "绑定骨发生变化 " + bone.name

def validate_piece(arm, part):
    ob = bpy.data.objects["Outfit_" + part["slot"]]
    assert ob.type == "MESH" and ob.parent == arm
    assert ob["slot"] == part["slot"] and ob["item"] == part["id"] and ob["set_id"] == item["id"]
    if ob["slot"] == "feet":
        assert ob["heel_cm"] == H
    assert ob.matrix_local.is_identity and not ob.constraints, "请在编辑模式调整 " + ob.name
    assert len(ob.modifiers) == 1 and ob.modifiers[0].type == "ARMATURE" and ob.modifiers[0].object == arm
    assert ob.modifiers[0].use_vertex_groups and not ob.modifiers[0].use_deform_preserve_volume
    me = ob.data
    assert not me.shape_keys and len(me.vertices) and len(me.polygons)
    # 单件保存时会移除未用的材质槽。恢复为打包器使用的统一顺序，只操作后台加载的副本。
    assert all(m in MATS for m in me.materials) and len(me.materials)>0
    slot_map=[MATS.index(m) for m in me.materials]
    if slot_map!=[0,1,2]:
        mapping=[slot_map[p.material_index] for p in me.polygons]
        me.materials.clear()
        for m in MATS:me.materials.append(m)
        me.polygons.foreach_set("material_index",mapping)
    assert all(0<=z<=1 for v in me.uv_layers[0].data for z in v.uv), "UV 必须处于图集范围内"
    
    assert len(me.uv_layers) in (1,2) and me.uv_layers[0].name == "Handpaint"
    assert me.color_attributes["Inlay"].domain == "CORNER"
    assert all(g.name in arm.data.bones for g in ob.vertex_groups)
    assert all(abs(c) < 5 for v in me.vertices for c in v.co), "模型尺寸异常 " + ob.name
    return ob

def export(key, source, output):
    global item, heavy, H, MATS
    assert re.fullmatch(r"[CM][WKMR][1-7][MF]", key)
    assert source.is_file() and source.suffix.lower() == ".blend"
    assert not output.exists()
    item = read(HERE / "plans" / (key + ".json"))
    spec,=[s for s in catalog["sets"] if s["code"]==key[:3]]
    assert spec["id"]==item["id"] and key==item["key"]
    item.update(showFace=spec["face"], showHair=spec["hair"])
    rig = read(HERE / ("rig" + key[-1] + "regular.json"))
    reference(rig)
    heavy = key[1] in "WK"
    H = item["height"]
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    assert not bpy.data.libraries and len(bpy.data.scenes) == 1, "请打开 Blender 目录内的单款工程"
    assert len(bpy.context.scene.objects) == 8, "单款工程应为一副骨架和七件防具"
    arm = bpy.data.objects.get("Human")
    validate_rig(arm, rig)
    MATS = [bpy.data.materials[k] for k in ("RRA_Panel", "RRA_Turn", "RRA_Inlay")]
    original=[Packed(mat) for mat in MATS]+[Packed(MATS[2],"orm")]
    relief=embedded(MATS[2],"relief")
    objects=[validate_piece(arm,part) for part in item["parts"]]
    assert len(objects)==7
    triangles=emitGLB(output,rig,objects,original)
    height=output.parent/"relief.png"
    if height.is_file():
        assert height.read_bytes()==relief,"不同套装使用了不同的法线图，请分批导出"
    else:height.write_bytes(relief)
    print("FIT", key, triangles, flush=True)
catalog=read(HERE.parents[1]/"generated"/"armor-v1.json")
request=Path(sys.argv[sys.argv.index("--")+1]).resolve(strict=True)
for key,src in read(request).items():
    export(key,Path(src),request.parent/(key+".glb"))
