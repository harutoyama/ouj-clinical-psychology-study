"""Verify the first complete lecture via the supplied real site, including MP3 download."""
from pathlib import Path
import hashlib
import json
import os
import sys
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
lesson_dir=root/"docs/lectures/psychology"
d=json.loads((lesson_dir/"01.json").read_text(encoding="utf-8"))
sha=hashlib.sha256((lesson_dir/"01.mp3").read_bytes()).hexdigest()
assert d["audio"]=="01.mp3" and 810 <= d["duration_seconds"] <= 990
base=sys.argv[1].rstrip("/")+"/"
with sync_playwright() as p, TemporaryDirectory() as directory:
    kw={"executable_path":os.environ["CHROME_BIN"]} if os.environ.get("CHROME_BIN") else {}
    browser=p.chromium.launch(**kw)
    for width in (390,1280):
        page=browser.new_page(viewport={"width":width,"height":844})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(base)
        page.locator("#lectureShelf button",has_text="心理学概論").first.click()
        page.locator("#lectureEpisode").select_option("1")
        expect(page.locator("#lectureReader h3")).to_have_text(d["title"])
        reader=page.locator("#lectureReader")
        a=reader.locator("audio")
        page.wait_for_function("document.querySelector('#lectureReader audio')?.duration>0")
        assert abs(a.evaluate("a=>a.duration")-d["duration_seconds"])<1
        # Programmatic playback verifies decodability through the browser.
        a.evaluate("a=>a.play()")
        page.wait_for_function("document.querySelector('#lectureReader audio').currentTime>0.1")
        a.evaluate("a=>a.pause()")
        dl=reader.get_by_role("link",name="MP3を保存")
        expect(dl).to_have_attribute("href",base+"lectures/psychology/01.mp3?v="+d["audio_sha256"])
        expect(a).to_have_attribute("src","./lectures/psychology/01.mp3?v="+d["audio_sha256"])
        expect(dl).to_have_attribute("download","psychology-01.mp3")
        with page.expect_download() as event: dl.click()
        path=Path(directory)/f"saved-{width}.mp3"
        event.value.save_as(path)
        assert hashlib.sha256(path.read_bytes()).hexdigest()==sha
        reader.locator("summary",has_text="講義の本文").click()
        assert reader.locator(".lecture-body p").count()==len(d["text"].split("\n\n"))
        expect(reader.locator(".lecture-body p").last).to_have_text(d["text"].split("\n\n")[-1])
        reader.locator("summary",has_text="600字の練習問題").click()
        reader.locator("summary",has_text="参考答案・自己採点").click()
        expect(reader.get_by_text(d["model"],exact=True)).to_be_visible()
        reader.locator("summary",has_text="教材の確認範囲").click()
        expect(reader.get_by_text("公式過去問と公開専門資料をもとに作成した非公式の学習教材です。",exact=True)).to_be_visible()
        expect(reader.get_by_text(d["verification"]["method"],exact=True)).to_have_count(0)
        for note in d["verification"].get("revision_notes", []):
            expect(reader.get_by_text(note,exact=True)).to_have_count(0)
        reader.get_by_role("link",name="2020年度 問5 →").click()
        expect(page.locator("#questionMeta")).to_have_text("2020年度　/　問5")
        reader.locator("input[type=checkbox]").check()
        page.reload()
        expect(reader.locator("input[type=checkbox]")).to_be_checked()
        assert not errors,errors
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(f"{width}px: audio played and saved SHA256={sha}; article, practice, review notes, original question, progress verified")
        page.close()
    browser.close()
