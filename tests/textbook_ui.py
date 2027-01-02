"""Read each real lecture option and each exam card at phone and desktop sizes."""
import os
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1].rstrip('/') + '/'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'))
    for width in (390, 1280):
        page = b.new_page(reduced_motion='reduce',viewport={'width':width,'height':844})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        # Old saved answers and a lecture progress marker still address exactly the same IDs.
        page.evaluate("""() => {localStorage.setItem('ouj-study.notes.v1',JSON.stringify({'2020-1':{answer:'前からある答案',notes:'メモ',sourceMemo:'',stage:'answered'}}));localStorage.setItem('ouj-study.lectures.v1',JSON.stringify({'clinical-19':{done:true,time:27}}));}""")
        page.reload()
        expect(page.locator('#years button')).to_have_count(6)
        expect(page.locator('#lectureShelf button')).to_have_count(4)
        for i in range(4):
            page.locator('#lectureShelf button').nth(i).click()
            options=page.locator('#lectureEpisode option').all_text_contents()
            assert len(options)==21 and all('章' in o and 'p.' in o for o in options[1:]), options
            for ep in range(1,21):
                page.locator('#lectureEpisode').select_option(str(ep))
                ref=page.locator('#lectureReader .reading-links')
                expect(ref).to_contain_text('関連する教科書')
                expect(ref).to_contain_text('章')
                expect(ref).to_contain_text('p.')
                expect(page.locator('#lectureReader audio')).to_have_count(1)
        for year in (2020,2022,2023,2024,2025,2026):
            page.locator('#years button',has_text=str(year)).click()
            cards=page.locator('#questions button')
            assert cards.count()==5
            for n in range(5):
                expect(cards.nth(n)).to_contain_text('章')
                cards.nth(n).click()
                expect(page.locator('#questionReading')).to_contain_text('p.')
                expect(page.locator('#referenceStatus')).to_have_text('根拠照合済み')
                if year==2020 and n==0:
                    expect(page.locator('#answer')).to_have_value('前からある答案')
                if year==2022:
                    expect(page.locator('#questionKind')).to_have_text('設問（原文） · 600字以内')
                    expect(page.locator('#pdf')).to_have_attribute('href','https://www.ouj.ac.jp/doc/gakuin/about/2022rinsyo.pdf#page=2')
                    assert len(page.locator('#questionBody').inner_text())>40
                    page.locator('#referenceDetails').evaluate('(e)=>e.open=true')
                    expect(page.locator('.reference-answer')).to_be_visible()
                    page.get_by_text('解説',exact=True).click()
                    assert len(page.locator('#referenceContent details[open] p').first.inner_text())>20
                    if n==0:
                        page.locator('#answer').fill('新しい下書き')
                        page.locator('summary',has_text='添削を頼む').click()
                        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
                        page.locator('#copy').click()
                        prompt=page.locator('#copyFallback').input_value()
                        assert '【設問（原文）】' in prompt and '新しい下書き' in prompt and 'undefined' not in prompt and 'まず公式PDF' not in prompt
        expect(page.locator('#progressText')).to_contain_text('1 / 30問')
        assert int(page.locator('#progress').get_attribute('max'))==30
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        page.close()
        print(f'{width}px: 80/80 option and lecture refs, 30/30 exam cards and answers; five 2022 explanations, original-question prompt and existing notes confirmed.')
    b.close()
