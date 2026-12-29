"""Test lecture features with an original study fixture, not deployed material."""
import json
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import expect, sync_playwright

url = sys.argv[1].rstrip("/") + "/"
lesson = {
    "book_id": "psychology", "episode": 1, "title": "最初の講義",
    "chapter": "第1章", "text":"身近な例を使う。\n\n説明する。", "practice":"説明する",
    "model":"学習のための回答例。", "rubric":["正しい説明"], "sources":[],
    "key_points": ["短い要点"], "glossary":[{"term":"用語","meaning":"平易な説明"}],
    "audio":"01.mp3", "credit":"VOICEVOX Nemo",
    "verification":{"method":"内部レビューのテスト文", "revision_notes":["内部の修正履歴"], "audio":"声種と技術のテスト文"}
}
manifest = {
    "books":[{"id":"psychology","title":"心理学概論","edition":2024,
              "episodes":[{"episode":1,"title":"最初の講義","chapter":"第1章","priority_rank":1,"priority_tier":"A","exam_refs":["2020-05"]},
                          {"episode":2,"title":"準備中の講義","chapter":"第2章","priority_rank":2,"priority_tier":"B"}]},
             {"id":"clinical","title":"臨床心理学概論","edition":2020,"episodes":[]}]
}
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p, TemporaryDirectory() as directory:
    kw={"executable_path":os.environ["CHROME_BIN"]} if os.environ.get("CHROME_BIN") else {}
    browser=p.chromium.launch(**kw)
    for width in (390,1280):
        page=browser.new_page(viewport={"width":width,"height":844})
        errors=[]
        active={"sha":"a"*64,"mismatched": False}
        page.on("pageerror",lambda error:errors.append(str(error)))
        def route_request(route):
            requested=urlsplit(route.request.url)
            rev=parse_qs(requested.query).get("v",[])
            if requested.path.endswith("manifest.json"):
                manifest["books"][0]["episodes"][0]["audio_sha256"]=active["sha"]
                route.fulfill(status=200,json=manifest)
            elif requested.path.endswith("/01.json"):
                assert rev==[active["sha"]],rev
                lesson["audio_sha256"]="a"*64 if active["mismatched"] else active["sha"]
                route.fulfill(status=200,json=lesson)
            elif requested.path.endswith("/01.mp3"):
                assert rev==[active["sha"]],rev
                route.fulfill(status=200,path=str(root/"docs/ouj-observation-preview.mp3"),content_type="audio/mpeg")
            else: route.fulfill(status=404)
        page.route("**/lectures/**",route_request)
        page.goto(url)
        expect(page.locator("#lectureShelf button")).to_have_count(2)
        page.locator("#lectureNext button").click()
        expect(page.locator("#lectureReader h3")).to_have_text(lesson["title"])
        page.locator("#lectureReader").get_by_role("link",name="2020年度 問5 →").click()
        expect(page.locator("#questionMeta")).to_have_text("2020年度　/　問5")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator("#lectureReader summary",has_text="講義の本文").click()
        expect(page.get_by_text("身近な例を使う。")).to_be_visible()
        page.locator("#lectureReader summary",has_text="今日の要点").click()
        expect(page.get_by_text("短い要点")).to_be_visible()
        page.locator("#lectureReader summary",has_text="入試に必要な用語").click()
        expect(page.get_by_text("平易な説明")).to_be_visible()
        page.locator("#lectureReader summary",has_text="600字の練習問題").click()
        page.locator("#lectureReader summary",has_text="参考答案・自己採点").click()
        expect(page.get_by_text("学習のための回答例。")).to_be_visible()
        page.locator("#lectureReader summary",has_text="教材の確認範囲").click()
        expect(page.get_by_text("公式過去問と公開専門資料をもとに作成した非公式の学習教材です。",exact=True)).to_be_visible()
        for internal in ("内部レビューのテスト文","内部の修正履歴","声種と技術のテスト文"):
            expect(page.locator("#lectureReader").get_by_text(internal,exact=True)).to_have_count(0)
        audio=page.locator("#lectureReader audio")
        page.wait_for_function("document.querySelector('#lectureReader audio').duration>90")
        download=page.locator("#lectureReader").get_by_role("link", name="MP3を保存")
        expect(download).to_have_attribute("download","psychology-01.mp3")
        expect(download).to_have_attribute("href", url+"lectures/psychology/01.mp3?v="+active["sha"])
        expect(audio).to_have_attribute("src", "./lectures/psychology/01.mp3?v="+active["sha"])
        audio.evaluate("a=>a.currentTime=30")
        page.get_by_role("button",name="15秒戻る").first.click()
        assert audio.evaluate("a=>a.currentTime") < 16
        page.locator("#lectureReader input[type=checkbox]").check()
        expect(page.locator("#lectureProgress")).to_contain_text("1 / 2回")
        expect(page.locator("#lectureNext button")).to_contain_text("優先順位 2")
        with page.expect_download() as event: page.locator("#export").click()
        backup=Path(directory)/"lecture.json"
        event.value.save_as(backup)
        assert json.loads(backup.read_text())["lectures"]["psychology-01"]["done"]
        page.locator("#lectureEpisode").select_option("2")
        expect(page.locator("#lectureReader")).to_contain_text("準備中")
        page.locator("#lectureEpisode").select_option("1")
        expect(page.locator("#lectureReader input[type=checkbox]")).to_be_checked()
        active["sha"]="b"*64
        page.reload()
        expect(page.locator("#lectureReader input[type=checkbox]")).to_be_checked()
        expect(page.locator("#lectureReader audio")).to_have_attribute("src","./lectures/psychology/01.mp3?v="+active["sha"])
        expect(page.locator("#lectureReader").get_by_role("link",name="MP3を保存")).to_have_attribute("href",url+"lectures/psychology/01.mp3?v="+active["sha"])
        # Reject stale JSON from a mismatched release rather than pairing it with new audio.
        active["mismatched"]=True
        page.reload()
        expect(page.locator("#lectureReader")).to_contain_text("講義を取得できません")
        expect(page.locator("#lectureReader audio")).to_have_count(0)
        active["mismatched"]=False
        page.reload()
        expect(page.locator("#lectureReader input[type=checkbox]")).to_be_checked()
        page.locator("#lectureReader input[type=checkbox]").uncheck()
        page.once("dialog",lambda d:d.accept())
        page.locator("#import").set_input_files(str(backup))
        expect(page.locator("#lectureReader input[type=checkbox]")).to_be_checked()
        page.locator("#lectureShelf button").nth(1).click()
        expect(page.locator("#lectureEpisode")).to_be_disabled()
        assert not errors,errors
        page.close()
    browser.close()
print("Passed: lecture catalogue, playable audio, beginner explanations, resume, backups, desktop/mobile and empty courses.")
