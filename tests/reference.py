"""Exercise reference-answer rendering without publishing test records.

Run against a local or deployed app:
    python tests/reference.py http://127.0.0.1:8000/
"""
import os
import sys
from playwright.sync_api import expect, sync_playwright

URL = sys.argv[1].rstrip("/") + "/"
VALID = {
    "year": 2026, "question": 1, "status": "verified",
    "answer": "検証用文。ABC",
    "character_count": 8,
    "rubric": ["理解を説明する"],
    "sources": [{
        "title": "Test reference", "url": "https://example.com/reference",
        "locator": "p. 1", "supports": "Test support",
    }],
    "public_answer_comparison": [{
        "title": "Test comparison", "url": "https://example.com/answer",
        "summary": "Test summary",
    }],
    "verification": {"rounds": 3, "notes": ["Test verification"]},
}

with sync_playwright() as p:
    kw = {"executable_path": os.environ["CHROME_BIN"]} if os.environ.get("CHROME_BIN") else {}
    browser = p.chromium.launch(**kw)
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 844})
        page_errors = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))

        def serve(route):
            data = VALID
            url = route.request.url
            if url.endswith("2026-1.json"):
                pass
            elif url.endswith("2026-2.json"):
                data = {"year":2026, "question":2, "status":"pending"}
            elif url.endswith("2026-3.json"):
                data = {**VALID, "question":3, "status":"draft"}
            elif url.endswith("2026-4.json"):
                data = {**VALID, "question":4, "sources":[{**VALID["sources"][0], "url":"javascript:alert(1)"}]}
            else:
                route.fulfill(status=404)
                return
            route.fulfill(status=200, json=data)

        page.route("**/answers/*.json", serve)
        page.goto(URL)
        expect(page.locator("#referenceStatus")).to_contain_text("根拠照合済み")
        expect(page.locator(".reference-answer")).not_to_be_visible()
        page.locator("#referenceDetails > summary").click()
        expect(page.locator(".reference-answer")).to_have_text(VALID["answer"])
        expect(page.locator(".reference-count")).to_contain_text("600マス")
        page.locator("#referenceContent summary", has_text="参照した資料").click()
        expect(page.get_by_role("link", name="Test reference ↗")).to_have_attribute("href","https://example.com/reference")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#answer").fill("既存のノートはそのまま残す。")
        page.locator("#stage").select_option("answered")
        page.locator("#questions button").nth(1).click()
        expect(page.locator("#referenceStatus")).to_have_text("参考答案の準備中")
        page.locator("#questions button").nth(2).click()
        expect(page.locator("#referenceStatus")).to_contain_text("検証中")
        page.locator("#questions button").nth(3).click()
        expect(page.locator("#referenceStatus")).to_have_text("参考答案を取得できません")
        assert page.locator(".reference-answer").count()==0
        page.locator("#questions button").nth(4).click()
        expect(page.locator("#referenceStatus")).to_have_text("参考答案の準備中")
        page.locator("#questions button").nth(0).click()
        expect(page.locator("#referenceStatus")).to_contain_text("根拠照合済み")
        expect(page.locator("#answer")).to_have_value("既存のノートはそのまま残す。")
        expect(page.locator("#progress")).to_have_attribute("value", "1")
        assert not page_errors, page_errors
        page.close()
    browser.close()
print("Passed: reference status, source links, invalid URL rejection, mobile layout, private notes preserved.")
