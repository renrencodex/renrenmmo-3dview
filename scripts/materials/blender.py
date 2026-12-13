"""Batch export in Blender's background process. Only save converted copies."""
import bpy
import json
from pathlib import Path
import sys
import traceback

def export(job):
    source = Path(job['file'])
    if source.suffix.lower() == '.blend':
        bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        if source.suffix.lower() == '.fbx':
            bpy.ops.import_scene.fbx(filepath=str(source), use_image_search=False)
        else:
            bpy.ops.wm.obj_import(filepath=str(source))
    # Resolve missing original author paths inside this asset pack only.
    images = job['images']
    used = []
    for image in bpy.data.images:
        if image.packed_file or image.source != 'FILE':
            continue
        name = Path(image.filepath.replace('\\', '/')).name.lower()
        if not name:
            continue
        choices = images.get(name, [])
        old = Path(bpy.path.abspath(image.filepath)).resolve()
        if str(old) in choices:
            chosen = str(old)
        elif choices:
            chosen = choices[0]
        else:
            print('IMAGE_UNRESOLVED', name, flush=True)
            continue
        image.filepath = chosen
        used.append(chosen)
    if not any(obj.type == 'MESH' for obj in bpy.data.objects):
        raise ValueError('No mesh objects')
    result = bpy.ops.export_scene.gltf(
        filepath=job['dest'], export_format='GLB', use_visible=False,
        use_renderable=False, use_selection=False, export_animations=True,
        export_yup=True, export_skins=True, export_morph=True,
        export_image_format='AUTO', export_materials='EXPORT',
        export_apply=False, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False, export_keep_originals=False)
    if 'FINISHED' not in result:
        raise ValueError(str(result))
    return sorted(set(used))

jobs = json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text())
for job in jobs:
    print('EXPORTING', job['file'], flush=True)
    try:
        result = {'used': export(job)}
    except Exception as exc:
        traceback.print_exc()
        result = {'error': str(exc)}
    Path(job['dest'] + '.json').write_text(json.dumps(result))
