"""Smoke test: every page loads at desktop and phone size with no page errors and no failed requests.

Run from the repo root:  python tests/smoke.py
Needs: pip install playwright (drives the installed Microsoft Edge; no browser download).
Passing prints "smoke: all N checks passed" and exits 0.
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

PAGES = ["index.html"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {"desktop": dict(viewport={"width": 1280, "height": 720}),
         "phone": dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def phone_checks(browser, base, failures):
    """A touch device with no mouse gets the phone card over the stage drift and nothing else; a computer never sees it."""
    n = 0
    def check(ok, what):
        nonlocal n
        n += 1
        if not ok:
            failures.append("phone screen: " + what)
    errs = []
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errs.append(f"page error: {e}"))
    page.on("console", lambda m: errs.append(f"console error: {m.text} {m.location.get('url')}") if m.type == "error" else None)
    page.goto(base + "index.html", wait_until="load")
    page.keyboard.press("KeyF")
    page.wait_for_timeout(2500)
    check(page.is_visible("#phoneCard") and "needs a keyboard" in page.inner_text("#phoneCard"), "card not visible on a touch device")
    check(page.is_visible("#phoneShare"), "share button missing")
    check(page.evaluate("game.screen") == "phone", "game screen is not 'phone' (menu or fight state reached)")
    check(page.evaluate("game.fighters.length") == 0 and page.evaluate("game.sel.every(s => !s.ready)"), "a fighter was picked or created")
    ticks = page.evaluate("game.t")
    check(ticks > 0, "attract mode is not animating the stage")
    # the fixed-step game loop never ran: it would have put the menu on the canvas and counted ticks as whole numbers from select
    check(page.evaluate("typeof phone === 'object' && phone.running") is True, "attract loop not running")
    check(not errs, "console errors: " + "; ".join(errs[:3]))
    # every stage draws in the attract loop without errors
    for i in range(page.evaluate("STAGES.length")):
        page.evaluate(f"phoneStage({i})")
        page.wait_for_timeout(250)
    check(not errs, "a stage failed in the attract loop: " + "; ".join(errs[:3]))
    ctx.close()
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    page.on("pageerror", lambda e: errs.append(f"page error: {e}"))
    page.goto(base + "index.html", wait_until="load")
    page.wait_for_timeout(800)
    check(not page.is_visible("#phoneCard"), "card shown on a computer")
    check(page.evaluate("game.screen") == "select", "desktop did not start on the select screen")
    page.goto(base + "index.html?phone", wait_until="load")
    page.wait_for_timeout(800)
    check(page.is_visible("#phoneCard"), "?phone does not show the card on a computer")
    page.goto(base + "index.html#phone", wait_until="load")
    page.wait_for_timeout(800)
    check(page.is_visible("#phoneCard"), "#phone does not show the card on a computer")
    ctx.close()
    return n


def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/"
    failures, checks = [], 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for page_name in PAGES:
            for size, opts in SIZES.items():
                checks += 1
                ctx = browser.new_context(**opts)
                page = ctx.new_page()
                problems = []
                page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
                page.on("requestfailed", lambda r: problems.append(f"failed request: {r.url}"))
                page.on("response", lambda r: problems.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
                page.goto(base + page_name, wait_until="load")
                page.wait_for_timeout(2500)
                if not page.title():
                    problems.append("page has no title")
                for msg in problems:
                    failures.append(f"{page_name} ({size}): {msg}")
                ctx.close()
        checks += phone_checks(browser, base, failures)
        browser.close()
    srv.shutdown()
    if failures:
        print("\n".join(failures))
        print(f"smoke: {len(failures)} problem(s) in {checks} checks")
        sys.exit(1)
    print(f"smoke: all {checks} checks passed")


if __name__ == "__main__":
    main()
