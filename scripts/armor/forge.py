# CLI entry point, avoid changing a running Blender session.
from pathlib import Path
import sys
if not __import__('bpy').app.background:
    raise SystemExit("请使用独立的 Blender 后台进程")
here=Path(__file__).resolve().parent
for f in ['core.py','shadows.py','jewelwork.py','torso.py','leg.py','arms.py','pauldrons.py','head.py','chasing.py','knights.py','warrior.py','officers.py','sentinel.py','cowls.py','diadem.py','hats.py','magehats.py','scouts.py','crests.py','anvil.py','military.py','epaulettes.py','lightarms.py','gauntlet.py','collars.py','peitoral.py','ornament.py','plate.py','robes.py','packs.py','hunt.py','skirt.py','tassets.py','knees.py','riding.py','sashes.py','last.py','sabaton.py','softboots.py','linings.py','gilding.py','porcelain.py','dragon.py','embroidery.py','legions.py','surfacing.py','cuisses.py','nape.py','hardware.py','exporter.py','brilliance.py','regalia.py','atelier.py','detail.py','jointing.py','insignia.py']:
    exec(compile((here/f).read_text(encoding='utf8'),str(here/f),'exec'),globals())
args=sys.argv[sys.argv.index('--')+1:]
if len(args)<4:raise SystemExit("forge.py <art> <blends> <glb> CW1M ...")
root,out,raw=[Path(p).resolve() for p in args[:3]]
for key in [k for k in args[3:] if not k.startswith('--')]:
    if not re.fullmatch(r'[CM][WKMR][1-7][MF]',key):raise SystemExit(key)
    if '--head-probe' in args:
        data=read(BASE/'plans'/(key+'.json'))
        init(data,read(BASE/('rig'+data['sex']+'regular.json')))
        try:
            head()
            print('TEST',key,len(B.pts),len(B.faces),flush=True)
        except Exception:
            import traceback
            print('ERR',key,traceback.format_exc(),flush=True)
    else:run(key,root,out,raw,args)
