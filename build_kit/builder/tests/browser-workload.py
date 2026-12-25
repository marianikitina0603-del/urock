from playwright.sync_api import sync_playwright
from pathlib import Path
import json, tempfile
root=Path(__file__).resolve().parents[2]; results=[]; errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 ctx=browser.new_context(accept_downloads=True)
 ctx.route('**/*',lambda route:route.abort() if 'cdn.jsdelivr.net' in route.request.url else route.continue_())
 page=ctx.new_page();page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.set_content((root/'builder/constructor.html').read_text(),wait_until='domcontentloaded',timeout=15000)
 page.locator('#validate').click();assert 'Структура корректна' in page.locator('#status').inner_text(),page.locator('#status').inner_text();results.append('Конструктор: запуск и проверка нового эталонного проекта')
 page.locator('#file').set_input_files(str(root/'builder/example.json'));page.wait_for_function("document.getElementById('status').textContent.includes('Проект открыт')",timeout=5000);results.append('Конструктор: импорт JSON')
 page.locator('#validate').click();assert 'Структура корректна' in page.locator('#status').inner_text();results.append('Конструктор: повторная валидация импортированного проекта')
 with page.expect_download(timeout=10000) as dl: page.locator('#export').click()
 p=Path('/tmp/worksheet331-export.html');dl.value.save_as(str(p));assert 'v3.3.1' in p.read_text();results.append('Конструктор: экспорт HTML')
 page.set_content(p.read_text(),wait_until='domcontentloaded',timeout=15000)
 assert 'v3.3.1' in page.title();page.locator('[data-lesson="0"]').click();
 t=page.locator('#stage').inner_text();assert 'Разминка (6 мин)' in t and 'Конспект (9 мин)' in t and 'Базовая практика (12 мин)' in t,t[:1000];results.append('HTML: открытие экспортированного урока и согласованные минуты этапов')
 page.locator('#mode').select_option('teacher');page.locator('.tabs button[data-p="1"]').click();
 before=page.locator('.question-card').count();page.locator('#reserveTask').click();assert page.locator('.question-card').count()==before+1;results.append('Пульт: добавление резервной задачи')
 def reserve_ids(): return page.locator('.question-card').evaluate_all('(xs)=>xs.map(x=>x.dataset.question).filter(Boolean).filter(x=>x.includes("reserve-example"))')
 first=reserve_ids();assert len(first)==1,first
 page.locator('#reserveTask').click();second=reserve_ids();assert len(second)==2 and len(set(second))==2,second;results.append('Пульт: две различные резервные задачи в одном этапе')
 page.locator('.tabs button[data-p="2"]').click();page.locator('#reserveTask').click();third=reserve_ids();assert len(third)==1 and not any(x.split('reserve-example')[-1]==third[0].split('reserve-example')[-1] for x in second);results.append('Пульт: резерв не повторяется между этапами')
 page.locator('.tabs button[data-p="1"]').click();assert reserve_ids()==second;results.append('Пульт: резерв сохраняет ID после смены этапа')
 # exhaustion: 3 of 6 remain
 for _ in range(3): page.locator('#reserveTask').click()
 n=page.locator('.question-card').count();page.locator('#reserveTask').click();assert page.locator('.question-card').count()==n;results.append('Пульт: исчерпание резерва не дублирует задачи')
 assert not errors,errors;browser.close()
print(json.dumps({'passed':len(results),'checks':results,'pageErrors':errors,'limits':'Chromium, set_content; внешние CDN отключены. Не проверены реальный планшет, стилус, печать, сохранение после перезапуска браузера.'},ensure_ascii=False,indent=2))
