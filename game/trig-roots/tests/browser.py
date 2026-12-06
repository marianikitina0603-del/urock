"""Browser checks. Run with Python Playwright and a Chromium executable."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright, expect


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *_args):
        pass


def module(page, title, index=0):
    page.get_by_role("navigation").get_by_role("button", name=title, exact=True).click()
    page.select_option("#tasks", str(index))


def correct(page):
    page.locator("#check-final").click()
    expect(page.locator("#result")).to_have_attribute("data-state", "pass")


def fail(page, text):
    page.locator("#check-final").click()
    expect(page.locator("#result")).to_have_attribute("data-state", "error")
    expect(page.locator("#result")).to_contain_text(text)


def run(browser, url):
    console_errors = []
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    page.on("pageerror", lambda error: console_errors.append(str(error)))
    page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
    response = page.goto(url)
    assert response and response.ok, url

    expect(page.locator("#module-title")).to_have_text("Углы и обороты")
    expect(page.locator("#angles")).to_be_empty()
    page.locator("#step-forward").click()
    page.locator("#step-forward").click()
    expect(page.locator("#angle-readout")).to_have_text("x = π/6")
    page.get_by_role("button", name="Отметить угол", exact=True).click()
    expect(page.locator("#angles")).to_have_value("π/6")
    page.locator("#undo").click()
    expect(page.locator("#angles")).to_be_empty()
    page.get_by_role("button", name="Отметить угол", exact=True).click()
    correct(page)
    page.locator("#turn-forward").click()
    expect(page.locator("#angle-readout")).to_have_text("x = 13π/6")
    expect(page.locator("#line-x-value")).to_have_text("x = 13π/6")
    page.locator("#range-x").press("Home")
    expect(page.locator("#angle-readout")).to_have_text("x = −π")
    expect(page.locator("#angle-companion")).to_have_text("Та же точка при π")
    expect(page.locator("#circle .angle-negative")).to_have_text(["−2π", "−3π/2", "−π", "−π/2"])
    page.locator("#range-x").evaluate("""el => {
        el.value = 20; el.dispatchEvent(new Event('input', {bubbles:true}));
    }""")
    expect(page.locator("#angle-readout")).to_have_text("x = 5π/3")
    expect(page.locator("#angle-companion")).to_have_text("Та же точка при −π/3")
    expect(page.locator("#angle-companion .fraction-numerator")).to_have_text("π")
    expect(page.locator("#angle-companion .fraction-denominator")).to_have_text("3")
    page.locator("#turn-back").click()
    expect(page.locator("#angle-readout")).to_have_text("x = −π/3")
    expect(page.locator("#angle-companion")).to_have_text("Та же точка при 5π/3")
    print("PASS 1 — Угол, числовая прямая, оборот, отметка и отмена")

    page.locator("#range-x").evaluate("""el => {
        el.value = 23; el.dispatchEvent(new Event('input', {bubbles:true}));
    }""")
    circle = page.locator("#circle")
    box = circle.bounding_box()
    assert box
    origin = (box["x"] + box["width"] * 180 / 360, box["y"] + box["height"] * 157 / 330)
    rx, ry = box["width"] * 101 / 360, box["height"] * 101 / 330
    page.mouse.move(origin[0] + rx * .966, origin[1] + ry * .259)
    page.mouse.down()
    page.mouse.move(origin[0] + rx, origin[1], steps=5)
    page.mouse.move(origin[0] + rx * .966, origin[1] - ry * .259, steps=5)
    page.mouse.up()
    expect(page.locator("#angle-readout")).to_have_text("x = 25π/12")
    print("PASS 2 — Перетаскивание через начальную точку меняет оборот")

    module(page, "Табличные значения", 5)
    expect(page.locator("#legend")).to_contain_text("не определён")
    page.get_by_text("не определён", exact=True).click()
    correct(page)
    module(page, "Табличные значения", 7)
    assert page.locator("#circle rect[fill='#15704d']").count() == 0
    page.locator("#angles").fill("π/6")
    fail(page, "не все")
    page.locator("#angles").fill("π/6; 5π/6")
    correct(page)
    page.locator("#learn-mode").click()
    expect(page.locator("#table-values")).to_be_visible()
    print("PASS 3 — Табличные значения, ОДЗ, все точки и разбор")

    module(page, "Простейшие уравнения")
    page.locator("#families").fill("0; 2π\nπ; 2π")
    correct(page)
    module(page, "Простейшие уравнения", 11)
    page.locator("#families-none").check()
    correct(page)
    print("PASS 4 — Равносильная запись серий и отсутствие корней")

    module(page, "Промежутки", 14)
    page.locator("#bound-left").fill("−5π/2")
    page.locator("#bound-right").fill("9π/4")
    page.get_by_role("button", name="Построить дугу").click()
    expect(page.locator("#legend")).to_contain_text("дорожек: 4")
    correct(page)
    page.locator("#bound-lc").check()
    fail(page, "скобку")
    print("PASS 5 — Многовитковая дуга и открытые границы")

    module(page, "Отбор корней")
    expect(page.locator("#prompt .fraction-numerator")).to_have_text(["π", "3π"])
    expect(page.locator("#prompt .fraction-denominator")).to_have_text(["2", "2"])
    expect(page.locator("#prompt p").nth(1)).to_contain_text("−π/2 + 2π·n")
    for numerator in page.locator("#prompt .fraction-numerator").all():
        top = numerator.bounding_box()
        bottom = numerator.locator("..").locator(".fraction-denominator").bounding_box()
        assert top and bottom and top["y"] + top["height"] <= bottom["y"]
        expect(numerator).to_have_css("border-bottom-width", "1px")
    expect(page.locator("#svg-x .fraction-numerator", has_text="3π").first).to_be_visible()
    print("PASS — Дроби в условии и на числовой прямой")

    module(page, "Отбор корней", 2)
    assert page.locator("#circle rect[fill='#15704d']").count() == 0
    page.locator("#angles").fill("0; π")
    fail(page, "не все")
    page.locator("#angles").fill("0; π; 2π")
    correct(page)
    expect(page.locator("#circle rect[fill='#15704d']")).to_have_count(3)
    module(page, "Отбор корней", 3)
    page.locator("#angles").fill("0; π")
    fail(page, "скобку")
    for _ in range(4):
        page.locator("#hint").click()
    expect(page.locator("#help")).to_contain_text("Начнём с угла 0")
    page.locator("#angles").fill("π")
    correct(page)
    print("PASS 6 — Совпадающие точки, лишняя граница, четыре подсказки, повтор")

    module(page, "Сложный аргумент", 6)
    expect(page.locator("#line-t")).to_be_visible()
    page.locator("#bound-left").fill("−5π/6")
    page.locator("#bound-right").fill("5π/6")
    page.locator("#bound-lc").check()
    page.locator("#check-step").click()
    expect(page.locator("#result")).to_contain_text("При k < 0")
    page.locator("#bound-lc").uncheck()
    page.locator("#bound-rc").check()
    page.get_by_role("button", name="Построить дугу").click()
    page.locator("#check-step").click()
    expect(page.locator("#result")).to_have_attribute("data-state", "pass")
    page.locator("#angles").fill("−2π/3; 0")
    correct(page)
    page.locator("#range-t").evaluate("""el => {
        el.value = 0; el.dispatchEvent(new Event('input', {bubbles:true}));
    }""")
    expect(page.locator("#line-x-value")).to_have_text("x = π/6")
    print("PASS 7 — Две прямые, перестановка концов и проверка шага")

    module(page, "Задания ЕГЭ №13", 3)
    page.locator("#families").fill("3π/2; 2π\n±2π/3; 2π")
    page.locator("#check-step").click()
    expect(page.locator("#result")).to_have_attribute("data-state", "pass")
    page.locator("#angles").fill("3π/2; 8π/3")
    correct(page)
    module(page, "Задания ЕГЭ №13", 6)
    expect(page.locator("#prompt .fraction-numerator").first).to_contain_text("cos 2x − 1")
    expect(page.locator("#prompt .fraction-denominator").first).to_have_text("sin x")
    page.locator("#families").fill("0; π")
    fail(page, "область определения")
    page.locator("#families-none").check()
    page.locator("#angles-none").check()
    correct(page)
    print("PASS 8 — Две части ЕГЭ и ОДЗ")

    module(page, "Отбор корней", 18)
    page.locator("#solution").click()
    expect(page.locator("#help")).to_contain_text("arcsin(1/3)")
    page.locator("#learn-mode").click()
    page.locator("#practice-mode").click()
    page.locator("#families").fill("arcsin(1/3); 2π\nπ - arcsin(1/3); 2π")
    page.locator("#angles").fill("arcsin(1/3); π - arcsin(1/3); 2π + arcsin(1/3); 3π - arcsin(1/3)")
    correct(page)
    assert "самостоятельно" not in page.locator("#result").inner_text()
    page.reload()
    page.locator("#progress-open").click()
    expect(page.locator("#progress-dialog")).to_be_visible()
    expect(page.locator("#progress-content")).to_contain_text("Включение границы")
    stats = page.evaluate("JSON.parse(localStorage.getItem('urock.trig-roots.progress.v1'))")
    assert stats["5.19"]["viewed"] and stats["5.19"]["assisted"] and not stats["5.19"].get("independent")
    assert stats["5.4"]["retried"] and stats["5.4"]["assisted"]
    assert stats["1.1"]["independent"]
    page.locator("#progress-dialog").get_by_role("button", name="Закрыть").click()
    print("PASS 9 — Нетабличные корни и раздельный прогресс после перезагрузки")

    page.locator("#teacher-open").click()
    page.select_option("#teacher-source", "series")
    page.locator("#teacher-series").fill("0; π\nπ; 2π")
    page.locator("#teacher-left").fill("0")
    page.locator("#teacher-right").fill("2π")
    page.locator("#teacher-lc").uncheck()
    page.locator("#show-families").check()
    page.locator("#make-link").click()
    shared = page.locator("#share-link").input_value()
    page.get_by_role("button", name="Открыть демонстрацию").click()
    for _ in range(3):
        page.get_by_role("button", name="Следующий шаг").click()
    expect(page.locator("#answer-fields")).to_contain_text("Запишите подходящие")
    expect(page.locator("#circle rect[fill='#15704d']")).to_have_count(0)
    page.get_by_role("button", name="На весь экран").click()
    page.wait_for_function("document.fullscreenElement?.id === 'training'")
    page.evaluate("document.exitFullscreen()")
    page.goto(shared)
    expect(page.locator("#module-title")).to_have_text("Пользовательское задание")
    expect(page.locator("#answer-title")).to_have_text("Ваше решение")
    page.locator("#angles").fill("π; 2π")
    correct(page)
    print("PASS 10 — Учительская демонстрация, полноэкранный режим и ссылка ученику")

    for width, height in [(390, 844), (810, 1080), (1366, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        page.goto(url)
        module(page, "Сложный аргумент", 5)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), width
        expect(page.locator("#circle")).to_be_visible()
        expect(page.locator("#range-t")).to_be_visible()
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    mobile.goto(url)
    mobile.locator("#step-forward").tap()
    mobile.locator("#step-forward").tap()
    expect(mobile.locator("#angle-readout")).to_have_text("x = π/6")
    expect(mobile.locator("#angle-companion")).to_have_text("Та же точка при −11π/6")
    assert not console_errors, console_errors
    print("PASS 11 — Компьютер, планшет и телефон, включая касание")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    args = parser.parse_args()
    server = None
    if not args.url:
        root = Path(__file__).resolve().parents[3]
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=root))
        threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=args.chromium, args=["--no-sandbox"])
            print("Chromium", browser.version)
            run(browser, args.url or f"http://127.0.0.1:{server.server_port}/game/trig-roots/")
            browser.close()
    finally:
        if server:
            server.shutdown()
