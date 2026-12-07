"""Browser acceptance checks. Requires Playwright and a Chromium build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import re
from pathlib import Path
import tempfile
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ("x1", "y1", "x2", "y2")


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def visit_teacher(page):
    current = urlsplit(page.url)
    page.goto(current._replace(query="mode=teacher").geturl())
    expect(page.locator("#teacher")).to_be_visible()


def put(page, fields, values):
    for name, value in zip(fields, values):
        page.locator("#" + name).fill(value)


def test_student(page, origin, output):
    page.goto(origin)
    expect(page.locator("#counter")).to_have_text("0 / 4")
    expect(page.locator("#task option")).to_have_count(6)
    expect(page.locator("#task")).not_to_contain_text("Ромб")
    expect(page.locator("#board .drawing line")).to_have_count(0)
    assert page.locator("#board").bounding_box()["width"] > 750
    page.screenshot(path=output / "desktop.png", full_page=True)

    page.locator("#check-answer").click()
    expect(page.locator("#feedback")).to_contain_text("Заполни")
    row = page.locator("#functions li").nth(2)
    row.get_by_role("button").click()
    expect(page.locator("#active-number")).to_have_text("№ 3")
    put(page, FIELDS, ["3/0", "0", "0", "-3"])
    page.locator("#check-answer").click()
    expect(page.locator("#feedback")).to_contain_text("запись числа")
    expect(page.locator("#x1")).to_have_attribute("aria-invalid", "true")
    expect(page.locator("#y2")).to_have_value("-3")
    put(page, FIELDS, ["1", "-2", "2", "-1"])
    page.locator("#check-answer").click()
    expect(page.locator("#feedback")).to_contain_text("лежат на прямой")
    expect(page.locator("#board .drawing line")).to_have_count(0)
    put(page, FIELDS, ["3", "1", "0", "-3"])
    page.locator("#check-answer").click()
    expect(page.locator("#feedback")).to_contain_text("ординату первой")
    expect(page.locator("#y2")).to_have_value("-3")
    page.locator("#y1").fill("0,0")
    page.locator("#check-answer").click()
    expect(page.locator("#board .drawing line")).to_have_count(1)
    expect(page.locator("#counter")).to_have_text("1 / 4")
    expect(row.get_by_role("button")).to_have_attribute("aria-current", "true")

    first = page.locator("#functions li").first.get_by_role("button")
    first.click()
    for _ in range(3):
        page.locator("#hint").click()
    expect(page.locator("#hint-text")).to_contain_text("Выполни вычисления.")
    expect(page.locator("#hint-text")).not_to_contain_text("Концы отрезка")
    page.locator("#hint").click()
    expect(page.locator("#hint-text")).to_contain_text("Концы отрезка (−3; 0) и (0; 3)")
    put(page, FIELDS, ["0.0", "6/2", "-6/2", "-0"])
    page.locator("#check-answer").click()
    expect(page.locator("#counter")).to_have_text("2 / 4")

    page.locator("#functions li").nth(3).get_by_role("button").click()
    page.locator("#hint").click()
    put(page, FIELDS, ["-3", "0", "0", ""])
    page.reload()
    expect(page.locator("#counter")).to_have_text("2 / 4")
    expect(page.locator("#active-number")).to_have_text("№ 4")
    expect(page.locator("#x1")).to_have_value("-3")
    expect(page.locator("#hint-text")).to_contain_text("Возьми левую и правую")
    page.locator("#y2").fill("-3")
    page.locator("#check-answer").click()
    page.locator("#functions li").nth(1).get_by_role("button").click()
    put(page, FIELDS, ["0", "3", "3", "0"])
    page.locator("#y2").press("Enter")
    expect(page.locator("#picture-title")).to_have_text("Ромб")
    expect(page.locator("#completion-stats")).to_contain_text(
        "Самостоятельно — 2. С подсказками — 1. После разбора координат — 1. Ошибки — 3. Подсказки — 5."
    )
    expect(page.locator("#board .drawing line")).to_have_count(4)

    segment = page.locator("#board .drawing line").first
    initial = float(segment.get_attribute("x1"))
    page.locator("#zoom-in").click()
    assert abs(float(segment.get_attribute("x1")) - initial) > 2
    page.locator("#board").focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Home")
    assert abs(float(segment.get_attribute("x1")) - initial) < .02
    box = page.locator("#board").bounding_box()
    page.mouse.move(box["x"] + 100, box["y"] + 100)
    page.mouse.down()
    page.mouse.move(box["x"] + 140, box["y"] + 110)
    page.mouse.up()
    assert abs(float(segment.get_attribute("x1")) - initial - 40) < 1
    page.locator("#zoom-reset").click()
    page.locator("#labels").uncheck()
    expect(page.locator("#board text")).to_have_count(2)
    page.locator("#grid").uncheck()
    expect(page.locator("#board text")).to_have_count(0)
    expect(page.locator("#board .drawing line")).to_have_count(4)
    for fmt in ("svg", "png"):
        with page.expect_download() as downloaded:
            page.locator("#save-" + fmt).click()
        item = downloaded.value
        assert item.suggested_filename == "rhombus." + fmt
        item.save_as(output / item.suggested_filename)
    assert (output / "rhombus.png").read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
    svg = (output / "rhombus.svg").read_text()
    assert svg.count("data-segment=") == 4 and "Ромб" in svg

    page.reload()
    expect(page.locator("#task")).to_contain_text("Ромб")
    expect(page.locator("#counter")).to_have_text("4 / 4")
    page.locator("#next-task").click()
    expect(page.locator("#task")).to_have_value("r02")
    page.locator("#task").select_option("r01")
    page.locator("#reset-task").click()
    page.locator('#reset-dialog button[value=cancel]').click()
    expect(page.locator("#counter")).to_have_text("4 / 4")
    page.locator("#reset-task").click()
    page.locator('#reset-dialog button[value=reset]').click()
    expect(page.locator("#counter")).to_have_text("0 / 4")
    expect(page.locator("#task")).not_to_contain_text("Ромб")
    expect(page.locator("#board .drawing line")).to_have_count(0)


def test_teacher(page, origin, output):
    page.goto(origin)
    visit_teacher(page)
    teacher_choice = page.locator("#teacher-task")
    expect(teacher_choice.locator("option")).to_have_count(30)
    page.locator("#teacher-reveal").click()
    expect(page.locator("#teacher-answer .drawing line")).to_have_count(4)
    expect(page.locator("#teacher-answer tbody tr")).to_have_count(4)
    page.evaluate("() => { window.printCalls = 0; window.print = () => { window.printCalls++; }; }")
    page.locator("#print-student").click()
    expect(page.locator("#print-sheet .drawing line")).to_have_count(0)
    expect(page.locator("#print-sheet tbody tr")).to_have_count(4)
    assert "Ромб" not in page.locator("#print-sheet").text_content()
    assert "_______" in page.locator("#print-sheet").text_content()
    assert page.evaluate("window.printCalls") == 1
    page.pdf(path=output / "student-print.pdf", print_background=True, prefer_css_page_size=True)
    before = page.evaluate("window.printCalls")
    page.locator("#print-teacher").click()
    expect(page.locator("#print-sheet .drawing line")).to_have_count(4)
    assert "Ромб" in page.locator("#print-sheet").text_content()
    assert "(−3; 0)" in page.locator("#print-sheet").text_content()
    assert page.evaluate("window.printCalls") == before + 1
    page.pdf(path=output / "teacher-print.pdf", print_background=True, prefer_css_page_size=True)
    page.locator("#share").click()
    assert page.locator("#share-link").input_value().endswith("#task=r01")

    teacher_choice.select_option("train")
    page.locator("#print-student").click()
    expect(page.locator("#print-sheet tbody tr")).to_have_count(40)
    expect(page.locator("#print-sheet .drawing line")).to_have_count(0)
    page.pdf(path=output / "student-print-long.pdf", print_background=True, prefer_css_page_size=True)
    page.locator("#print-teacher").click()
    expect(page.locator("#print-sheet .drawing line")).to_have_count(40)
    page.pdf(path=output / "teacher-print-long.pdf", print_background=True, prefer_css_page_size=True)

    # Build contact sheets from the exact previews rendered by the teacher UI.
    catalog = teacher_choice.locator("option").evaluate_all(
        "(options) => options.map(o => ({id: o.value, title: o.textContent, level: o.parentElement.label}))"
    )
    sheets = {}
    for entry in catalog:
        teacher_choice.select_option(entry["id"])
        expect(page.locator("#teacher-answer")).to_be_hidden()
        page.locator("#teacher-reveal").click()
        art = page.locator("#teacher-answer svg")
        rows = page.locator("#teacher-answer tbody tr").count()
        expect(art.locator(".drawing line")).to_have_count(rows)
        assert art.locator("title").text_content() == entry["title"]
        sheets.setdefault(entry["level"], []).append(
            (entry["title"], art.evaluate("svg => svg.outerHTML"))
        )
    for index, (level, previews) in enumerate(sheets.items(), start=1):
        contact = page.context.browser.new_page()
        contact.set_viewport_size({"width": 1180, "height": 765})
        contact.set_content(
            '<style>body{background:#f5f2e9;font:16px system-ui;margin:16px}'
            'h1{font-size:21px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}'
            'article{background:#fffefa;border:1px solid #d5dad3;padding:6px;border-radius:6px}'
            'svg{display:block;width:100%;height:280px}h2{font-size:17px;margin:6px 8px}</style>'
            f'<h1>Уровень {index} · {level}</h1><main>' +
            "".join(f"<article>{svg}<h2>{title}</h2></article>" for title, svg in previews) + "</main>"
        )
        contact.screenshot(path=output / f"bank-{index}.png")
        contact.close()
    page.locator("#close-teacher").click()
    expect(page.locator("#counter")).to_have_text("0 / 4")
    expect(page.locator("#board .drawing line")).to_have_count(0)


def test_constructor(page, origin, output):
    page.goto(origin)
    visit_teacher(page)
    page.locator("#constructor-tab").click()
    custom_fields = [f"custom-{i}" for i in range(1, 5)]
    page.locator("#custom-title").fill("Мой маяк")
    put(page, custom_fields, ["0,5", "1/2", "-1", "3"])
    page.locator("#custom-color").fill("#a14032")
    page.locator("#segment-submit").click()
    expect(page.locator("#builder-graph .drawing line")).to_have_count(1)
    expect(page.locator("#builder-list strong")).to_contain_text("y = 0,5x + 0,5")
    page.locator("#constructor-mode").select_option("points")
    put(page, custom_fields, ["1/2", "-1", "0,5", "2"])
    page.locator("#segment-submit").click()
    expect(page.locator("#builder-status")).to_contain_text("Вертикальный")
    put(page, custom_fields, ["1/2", "-1", "0,5", "-1"])
    page.locator("#segment-submit").click()
    expect(page.locator("#builder-status")).to_contain_text("совпадают")
    put(page, custom_fields, ["4", "0", "0.0", "0"])
    page.locator("#custom-color").fill("#2061a0")
    page.locator("#segment-submit").click()
    expect(page.locator("#builder-graph .drawing line")).to_have_count(2)
    page.get_by_role("button", name="Изменить отрезок №2").click()
    put(page, custom_fields, ["0", "1", "4", "1"])
    page.locator("#segment-submit").click()
    expect(page.locator("#builder-list strong").nth(1)).to_contain_text("y = 1")
    page.locator("#undo").click()
    expect(page.locator("#builder-list strong").nth(1)).to_contain_text("y = 0")
    page.get_by_role("button", name="Удалить отрезок №2").click()
    expect(page.locator("#builder-graph .drawing line")).to_have_count(1)
    page.locator("#undo").click()
    expect(page.locator("#builder-graph .drawing line")).to_have_count(2)
    page.screenshot(path=output / "constructor.png", full_page=True)

    with page.expect_download() as exported:
        page.locator("#export-custom").click()
    target = output / "linear-art-task.json"
    exported.value.save_as(target)
    page.locator("#new-custom").click()
    expect(page.locator("#builder-graph .drawing line")).to_have_count(0)
    page.locator("#json-file").set_input_files({
        "name": "broken.json", "mimeType": "application/json", "buffer": b'{"version":1,"lines":[]}',
    })
    expect(page.locator("#builder-status")).to_contain_text("Импорт не выполнен")
    page.locator("#json-file").set_input_files(target)
    expect(page.locator("#custom-title")).to_have_value("Мой маяк")
    expect(page.locator("#builder-graph .drawing line")).to_have_count(2)

    page.locator("#save-custom").click()
    expect(page.locator("#builder-status")).to_contain_text("Задание сохранено")
    page.locator("#teacher-catalog-tab").click()
    expect(page.locator("#teacher-task")).to_have_value(re.compile(r"^custom-"))
    page.locator("#share").click()
    link = page.locator("#share-link").input_value()
    assert "#custom=" in link and "mode=teacher" not in link
    page.locator("#teacher-play").click()
    expect(page.locator("#counter")).to_have_text("0 / 2")
    expect(page.locator("#task")).not_to_contain_text("Мой маяк")

    fresh = page.context.browser.new_page()
    fresh.goto(link)
    expect(fresh.locator("#counter")).to_have_text("0 / 2")
    expect(fresh.locator("#active-formula")).to_have_text("y = 0,5x + 0,5")
    put(fresh, FIELDS, ["3", "2", "-1", "0"])
    fresh.locator("#check-answer").click()
    fresh.locator("#functions li").nth(1).get_by_role("button").click()
    put(fresh, FIELDS, ["0", "0", "4", "0"])
    fresh.locator("#check-answer").click()
    expect(fresh.locator("#picture-title")).to_have_text("Мой маяк")
    fresh.locator("#color").check()
    lines = fresh.locator("#board .drawing line")
    expect(lines.nth(0)).to_have_attribute("stroke", "#a14032")
    expect(lines.nth(1)).to_have_attribute("stroke", "#2061a0")
    fresh.close()

    page.reload()
    expect(page.locator("#counter")).to_have_text("0 / 2")
    visit_teacher(page)
    page.locator("#constructor-tab").click()
    page.locator("#new-custom").click()
    page.locator("#load-custom").click()
    expect(page.locator("#custom-title")).to_have_value("Мой маяк")


def test_routes_and_progress(page, origin, output):
    page.goto(origin)
    expect(page.locator("#open-teacher")).to_be_hidden()
    page.locator("#levels button").filter(has_text="Художник").click()
    page.locator("#task").select_option("r09")
    assert page.url.endswith("#task=r09")
    expect(page.locator("#task")).not_to_contain_text("Ракета")
    expect(page.locator("#teacher-answer")).to_be_empty()
    page.goto(origin + "#task=rocket")
    expect(page).to_have_url(origin + "#task=r09")
    expect(page.locator("#task")).to_have_value("r09")
    visit_teacher(page)
    page.locator("#teacher-reveal").click()
    expect(page.locator("#teacher-answer h2")).to_have_text("Ракета")
    page.locator("#share").click()
    assert page.locator("#share-link").input_value() == origin + "#task=r09"
    page.locator("#teacher-play").click()
    expect(page.locator("#open-teacher")).to_be_hidden()
    expect(page.locator("#task")).to_have_value("r09")

    key = "urock.linear-art.v1.task.rhombus"
    page.evaluate("""key => localStorage.setItem(key, JSON.stringify({
        active: 0, entries: [{state:"independent", hints:0, errors:0, draft:["-3","0","0","3"]}]
    }))""", key)
    page.goto(origin + "#task=r01")
    expect(page.locator("#counter")).to_have_text("1 / 4")

    stale = page.context.new_page()
    stale.add_init_script("window.addEventListener('storage', event => event.stopImmediatePropagation())")
    stale.goto(origin + "#task=r01")
    expect(stale.locator("#counter")).to_have_text("1 / 4")

    page.locator("#functions li").nth(1).get_by_role("button").click()
    put(page, FIELDS, ["0", "3", "3", "0"])
    page.locator("#check-answer").click()
    expect(page.locator("#counter")).to_have_text("2 / 4")

    stale.locator("#functions li").nth(2).get_by_role("button").click()
    stale.locator("#x1").fill("0")
    stale.wait_for_function("key => JSON.parse(localStorage.getItem(key)).entries[2].draft[0] === '0'", arg=key)
    page.reload()
    expect(page.locator("#counter")).to_have_text("2 / 4")
    expect(page.locator("#x1")).to_have_value("0")
    stale.close()

    peer = page.context.new_page()
    peer.goto(origin + "#task=r01")
    page.locator("#functions li").nth(2).get_by_role("button").click()
    peer.locator("#functions li").nth(3).get_by_role("button").click()
    put(page, FIELDS, ["0", "-3", "3", "0"])
    put(peer, FIELDS, ["-3", "0", "0", "-3"])
    page.evaluate("""key => { navigator.locks.request(key,
        () => new Promise(resolve => {window.releaseProgressLock = resolve;})); }""", key)
    page.wait_for_function("typeof window.releaseProgressLock === 'function'")
    page.locator("#answer").evaluate("form => form.requestSubmit()")
    peer.locator("#answer").evaluate("form => form.requestSubmit()")
    page.evaluate("window.releaseProgressLock()")
    for tab in [page, peer]:
        expect(tab.locator("#counter")).to_have_text("4 / 4")
        expect(tab.locator("#board .drawing line")).to_have_count(4)
        expect(tab.locator("#completion-stats")).to_contain_text("Самостоятельно — 4.")
    peer.reload()
    expect(peer.locator("#counter")).to_have_text("4 / 4")
    page.locator("#reset-task").click()
    page.locator('#reset-dialog button[value=reset]').click()
    expect(peer.locator("#counter")).to_have_text("0 / 4")
    expect(peer.locator("#x1")).to_have_value("")
    peer.close()


def test_custom_geometry(page, origin, output):
    page.goto(origin)
    fields = [f"custom-{i}" for i in range(1, 5)]

    def solve(label, parameters, answer):
        visit_teacher(page)
        page.locator("#constructor-tab").click()
        page.locator("#new-custom").click()
        page.locator("#custom-title").fill(label)
        put(page, fields, parameters)
        page.locator("#custom-color").fill("#cc0000")
        page.locator("#segment-submit").click()
        expect(page.locator("#builder-graph .drawing line")).to_have_count(1)
        page.locator("#save-custom").click()
        page.locator("#teacher-catalog-tab").click()
        page.locator("#teacher-play").click()
        expect(page.locator("#counter")).to_have_text("0 / 1")
        put(page, FIELDS, answer)
        page.locator("#check-answer").click()
        expect(page.locator("#picture-title")).to_have_text(label)
        return page.locator("#board .drawing line")

    def width(line):
        return float(line.get_attribute("x2")) - float(line.get_attribute("x1"))

    far = solve("Далеко от нуля", ["0", "10000", "9999", "10000"], ["9999", "10000", "10000", "10000"])
    assert width(far) > 400
    expect(page.locator("#color-option")).to_be_visible()
    expect(page.locator("#color")).to_be_checked()
    expect(far).to_have_attribute("stroke", "#cc0000")
    with page.expect_download() as downloaded:
        page.locator("#save-svg").click()
    colored = output / "single-color.svg"
    downloaded.value.save_as(colored)
    assert 'stroke="#cc0000"' in colored.read_text()
    page.locator("#color").uncheck()
    expect(far).to_have_attribute("stroke", "#176b66")

    thirds = solve("Трети", ["0", "1/3", "-1/3", "2/3"], ["-1/3", "1/3", "2/3", "1/3"])
    expect(page.locator("#board")).to_contain_text("1/3")
    for attr, other in [("x1", "x2"), ("x2", "x1"), ("y1", "y2")]:
        coordinate = float(thirds.get_attribute(attr))
        match = page.locator("#board").evaluate("""(svg, [attr, other, value]) => {
          return [...svg.querySelector("g").querySelectorAll("line")].some(line => {
            const a = Number(line.getAttribute(attr)), b = Number(line.getAttribute(other));
            return a === b && Math.abs(a - value) < 0.01;
          });
        }""", [attr, other, coordinate])
        assert match, (attr, coordinate)

    a, c = "9999999989999/999999999", "9999999999999/1000000000"
    tiny = solve("Близкие точки", ["0", "10000", a, c], [a, "10000", c, "10000"])
    initial = width(tiny)
    assert initial > 400
    page.locator("#zoom-out").click()
    assert abs(width(tiny) / initial - 0.8) < .02
    page.locator("#zoom-reset").click()
    assert abs(width(tiny) - initial) < .02


def test_layout(browser, origin, output):
    for width, height in [(320, 740), (390, 844), (768, 1024), (1024, 768)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True, is_mobile=True)
        page.goto(origin + "#task=r25")
        expect(page.locator("#counter")).to_have_text("0 / 36")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert page.locator("#board").bounding_box()["width"] <= width
        assert page.locator("#check-answer").bounding_box()["width"] > 100
        assert page.locator("#x1").bounding_box()["height"] >= 40
        page.locator("#functions li").nth(2).get_by_role("button").tap()
        expect(page.locator("#active-number")).to_have_text("№ 3")
        if width == 390:
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=output / "phone.png", full_page=True)
        if width == 768:
            page.evaluate("window.scrollTo(0, 0)")
            page.screenshot(path=output / "tablet.png", full_page=True)
        visit_teacher(page)
        page.locator("#constructor-tab").click()
        assert page.locator("#teacher").evaluate("el => el.scrollWidth <= el.clientWidth + 1"), width
        page.close()


def main():
    report_dir = os.environ.get("LINEAR_ART_REVIEW_DIR")
    output = Path(report_dir) if report_dir else Path(tempfile.mkdtemp(prefix="linear-art-review-"))
    output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as api:
            chromium = os.environ.get("LINEAR_ART_CHROMIUM")
            browser = api.chromium.launch(executable_path=chromium)
            errors = []
            for name, scenario in [("Ученик", test_student), ("Преподаватель и банк", test_teacher),
                                   ("Конструктор и перенос задания", test_constructor),
                                   ("Секретные ссылки и прогресс между вкладками", test_routes_and_progress),
                                   ("Масштаб, сетка третей и один цвет", test_custom_geometry)]:
                context = browser.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
                page = context.new_page()
                page.on("pageerror", lambda error: errors.append(str(error)))
                scenario(page, origin, output)
                context.close()
                print(f"OK · {name}", flush=True)
            test_layout(browser, origin, output)
            print("OK · Раскладка 320, 390, 768, 1024 и 1440 px", flush=True)
            assert not errors, errors
            print(f"Chromium {browser.version} · {output}", flush=True)
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
