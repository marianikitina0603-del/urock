from pathlib import Path
import argparse,re
base=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description='Сборка автономного HTML из движка и тематического модуля')
p.add_argument('--content',type=Path,required=True)
p.add_argument('--output',type=Path,default=base/'worksheet.html')
a=p.parse_args(); html=(base/'index.template.html').read_text(encoding='utf-8')
for i in range(1,7): html=html.replace(f'<!-- STYLE_{i} -->','<style>\n'+(base/f'styles/style{i}.css').read_text(encoding='utf-8')+'\n</style>')
for tag,path in [('CONTENT',a.content),('ENGINE',base/'engine/core.js')]:
 code=path.read_text(encoding='utf-8')
 if re.search(r'</script',code,re.I): raise ValueError(f'Недопустимый закрывающий тег в {path}')
 html=html.replace(f'<!-- {tag} -->','<script>\n'+code+'\n</script>')
a.output.parent.mkdir(parents=True,exist_ok=True); a.output.write_text(html,encoding='utf-8');print(a.output)
