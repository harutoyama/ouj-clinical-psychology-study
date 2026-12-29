"""Regression of the 25 study guides, official PDF pages, and copy-first grading gate.

Run: python tests/catalog_prompt.py http://127.0.0.1:8000/
The guide checks are anchors from the 2026-12-29 audit of the official scanned
PDFs, not copies of the questions or official scoring criteria.
"""
import os
import sys
from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1].rstrip("/") + "/"
PDFS = {
    2020: "https://www.ouj.ac.jp/doc/gakuin/about/2020rinsyo.pdf",
    2023: "https://www.ouj.ac.jp/gakuin/about/past-question/2023/2023MSrinsyou.pdf",
    2024: "https://www.ouj.ac.jp/gakuin/about/past-question/2024/2024MSrinsyou.pdf",
    2025: "https://www.ouj.ac.jp/gakuin/about/past-question/2025/25_M3h.pdf",
    2026: "https://www.ouj.ac.jp/gakuin/about/past-question/2026/26_M3h.pdf",
}
ANCHORS = {
    2020: [
        ("視点", "情報をどう使う"),
        ("河合隼雄", "言葉", "面接者"),
        ("特徴", "関係", "困りごと"),
        ("背景", "目指して", "どのように"),
        ("定義", "役割", "注意事項"),
    ],
    2023: [
        ("類型論", "特性論", "特徴"),
        ("種類", "特徴", "注意点"),
        ("担任", "具体例", "理由"),
        ("事例性", "地域", "必要"),
        ("利点", "限界", "研究計画"),
    ],
    2024: [
        ("ケースフォーミュレーション", "力動的", "認知行動療法"),
        ("発見的", "創造的", "双方"),
        ("母親", "具体例", "理由"),
        ("二つ", "具体例", "課題"),
        ("バイアス", "特徴", "回避"),
    ],
    2025: [
        ("終わり方", "それぞれ", "心を配る"),
        ("事実や情報", "臨床的主観", "間主観的理解"),
        ("自傷", "スクールカウンセラー", "理由"),
        ("心理職", "大切", "協働"),
        ("インタビュー", "複数", "配慮"),
    ],
    2026: [
        ("遊戯療法", "並行面接", "対応"),
        ("ロールシャッハ", "再評価", "別の心理職", "理由"),
        ("対応", "長所", "短所"),
        ("支援者", "支援を受ける人", "二つずつ"),
        ("意味", "研究の過程", "特徴"),
    ],
}

with sync_playwright() as p:
    kw = {"executable_path": os.environ["CHROME_BIN"]} if os.environ.get("CHROME_BIN") else {}
    browser = p.chromium.launch(**kw)
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://www.ouj.ac.jp/**/*.pdf", lambda route: route.abort())
        page.goto(BASE)
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
        for year, tests in ANCHORS.items():
            page.locator("#years button", has_text=str(year)).click()
            for q, expected in enumerate(tests, 1):
                page.locator("#questions button").nth(q-1).click()
                guide = page.locator("#questionBody").text_content()
                assert all(word in guide for word in expected), (year, q, guide)
                pdf = PDFS[year] + "#page=" + ("3" if year == 2026 and q >= 4 else "2")
                expect(page.locator("#pdf")).to_have_attribute("href", pdf)
                expect(page.get_by_text("設問（要約） · 600字以内")).to_be_visible()
                assert not page.locator("#work").get_by_text("このガイドは設問原文ではありません", exact=False).count()
                assert guide.endswith(("。", "か。"))
                page.locator("#original").evaluate("(e)=>e.open=true")
                expect(page.locator("#originalView iframe")).to_have_attribute("src",pdf)
                expect(page.locator("#originalView iframe")).to_have_attribute("title", f"{year}年度 問{q} 放送大学の出題原文")
                page.locator("#original").evaluate("(e)=>e.open=false")
                expect(page.locator("#originalView iframe")).to_have_count(0)
                if year == 2026 and q == 2:
                    assert "担当交代" not in guide and "新しい担当者" not in guide
                    assert "担当交代" not in page.locator("#questionTitle").text_content()
                if year == 2026 and q == 4:
                    assert "地域での" not in page.locator("#questionTitle").text_content()
        expect(page.locator("main > section").get_by_text("VOICEVOX Nemo", exact=False)).to_have_count(0)
        expect(page.locator("footer").get_by_role("link",name="VOICEVOX Nemo")).to_be_visible()
        page.locator("#years button", has_text="2026").click()
        page.locator("#questions button").nth(1).click()
        page.locator("#answer").fill("練習用の個人答案。")
        page.locator("summary", has_text="手元の問題文").click()
        page.locator("#sourceMemo").fill("コピーに含めない非公開メモ")
        page.locator("summary", has_text="添削を頼む").click()
        page.locator("#copy").click()
        expect(page.locator("#copyFallback")).to_be_visible()
        prompt = page.locator("#copyFallback").input_value()
        for text in (
            "【年度・問】2026年度 問2",
            PDFS[2026] + "#page=2",
            "【設問の要約】",
            "再評価を治療担当者ではなく別の心理職に依頼する理由",
            "まず公式PDF",
            "要求の確認には要約よりも原本を優先",
            "設問の要求は未確認",
            "要求の充足・正誤の判定を保留",
            "原本の提示を依頼",
            "学習ガイドから要求を推測せず",
            "資料やページ，設問を創作しない",
            "600字制限（英字2字で1マス）",
            "練習用の個人答案。",
        ):
            assert text in prompt, text
        for text in ("【問題】", "コピーに含めない非公開メモ", "担当交代", "新しい担当者"):
            assert text not in prompt, text
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        page.close()
        print(f"{width}px: 25/25 guide anchors, 25/25 original page links, correction gate and private memo exclusion verified")
    browser.close()
