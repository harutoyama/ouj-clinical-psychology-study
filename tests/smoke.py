"""Smoke test an already running site. Run: python tests/smoke.py http://127.0.0.1:8000/."""
import json
import os
import sys
import urllib.request
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1].rstrip("/") + "/"
with urllib.request.urlopen(url) as response:
    assert response.status == 200
with sync_playwright() as p, TemporaryDirectory() as tmp:
    kw = {"executable_path": os.environ["CHROME_BIN"]} if os.environ.get("CHROME_BIN") else {}
    browser = p.chromium.launch(**kw)
    for width in (390, 1280):
        page = browser.new_page(viewport={"width":width,"height":844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        expect(page.get_by_role("heading",name="過去問を解く")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for year in (2020, 2022, 2023, 2024, 2025, 2026):
            page.locator("#years button", has_text=str(year)).click()
            assert page.locator("#questions button").count()==5
            for n in range(5):
                page.locator("#questions button").nth(n).click()
                expect(page.locator("#questionMeta")).to_have_text(f"{year}年度　/　問{n+1}")
                assert len(page.locator("#questionBody").inner_text()) >= 30
        page.locator("#answer").fill("根拠を確認する。")
        page.locator("#stage").select_option("reviewed")
        page.reload()
        expect(page.locator("#questionMeta")).to_have_text("2026年度　/　問5")
        expect(page.locator("#answer")).to_have_value("根拠を確認する。")
        expect(page.locator("#reviewText")).to_have_text("うち復習済み 1問")
        page.locator("#answer").fill("あ"*601)
        expect(page.locator("#count")).to_contain_text("601 / 600")
        page.locator("summary", has_text="添削を頼む").click()
        page.locator("#notes").fill("研究法の出典を再確認")
        # Force the fallback path, including desktop contexts that deny clipboard access.
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
        page.locator("#copy").click()
        expect(page.locator("#copyFallback")).to_be_visible()
        assert "あ"*601 in page.locator("#copyFallback").input_value()
        with page.expect_download() as d: page.locator("#export").click()
        backup = Path(tmp) / "test.json"; d.value.save_as(backup)
        assert json.loads(backup.read_text())["records"]["2026-5"]["notes"]=="研究法の出典を再確認"
        page.locator("#answer").fill("一時編集")
        page.once("dialog",lambda dialog:dialog.accept())
        page.locator("#import").set_input_files(str(backup))
        expect(page.locator("#answer")).to_have_value("あ"*601)
        expect(page.locator("#playback")).to_have_count(0)
        expect(page.get_by_text("試聴版",exact=False)).to_have_count(0)
        page.locator("#lectureShelf button",has_text="心理学概論").first.click()
        page.locator("#lectureEpisode").select_option("1")
        media=page.locator("#lectureReader audio")
        expect(page.locator("audio")).to_have_count(1)
        page.wait_for_function("document.querySelector('#lectureReader audio').duration>810")
        assert 810 < media.evaluate("a=>a.duration") < 990
        assert media.evaluate("a=>a.src").split("?")[0].endswith("/lectures/psychology/01.mp3")
        page.locator("#lectureReader").get_by_role("combobox",name="再生速度").select_option("1.5")
        assert media.evaluate("a=>a.playbackRate")==1.5
        assert not errors, errors
        page.close()
    browser.close()
print("Passed: 30 question views, mobile/desktop, notes persistence and backup roundtrip, copy fallback, audio loading and speed.")

