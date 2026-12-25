from pathlib import Path
import argparse,json,subprocess,tempfile
base=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--project',required=True,type=Path);p.add_argument('--output',required=True,type=Path);p.add_argument('--module',type=Path);p.add_argument('--normalized-project',type=Path,help='Сохранить JSON с пересчитанными timePlan');a=p.parse_args()
d=json.loads(a.project.read_text(encoding='utf-8-sig'))
subprocess.run(['node',str(base/'tools/validate_cli.js'),str(a.project)],check=True)
d=json.loads(subprocess.check_output(['node',str(base/'tools/refresh_plans.js'),str(a.project)],text=True)); data=json.dumps(d,ensure_ascii=False).replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
if a.normalized_project:
 a.normalized_project.parent.mkdir(parents=True,exist_ok=True);a.normalized_project.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
code=(base/'tools/factory.js').read_text().replace('DATA_PLACEHOLDER',data)
with tempfile.TemporaryDirectory() as td:
 m=a.module or Path(td)/'module.js';m.parent.mkdir(parents=True,exist_ok=True);m.write_text(code,encoding='utf-8');subprocess.run(['node','--check',str(m)],check=True);subprocess.run(['python',str(base/'tools/build.py'),'--content',str(m),'--output',str(a.output)],check=True)
