import os
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv('BASE_URL','http://127.0.0.1:8000').rstrip('/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None, args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':900})
    if os.getenv('LOCAL_ROUTE'):
        def serve(route):
            path=Path.cwd()/urlparse(route.request.url).path.lstrip('/')
            if path.is_file(): route.fulfill(path=path,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
            else: route.fulfill(status=404,body='Not found')
        page.route(BASE+'/**',serve)
        page.route('https://fonts.**',lambda route:route.abort())
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(BASE+'/index.html')
    modules=page.evaluate('CC.MODULES')
    assert len(modules)==20
    for m in modules:
        page.goto(BASE+'/play.html?code='+m['code']+'-GEN-2-TEST&team=BrowserTest')
        for r in range(3):
            if m['code'] in ['CUT','BUD'] or r==0:
                page.locator('.modal-backdrop.show').get_by_role('button',name='Start',exact=False).click()
                expect(page.locator('.modal-backdrop')).to_have_count(0)
            if m['code']=='CUT':
                for _ in range(5):
                    page.locator('[title="Grow one year (Right arrow)"]').click()
            elif m['code']=='BUD':
                page.get_by_role('button',name='Add a block to',exact=False).first.click()
            else:
                page.get_by_role('radio').first.click()
            page.locator('.btn-harvest').click()
            page.locator('.modal-backdrop.show').get_by_role('button',name='See the debrief' if r==2 else 'Next round',exact=False).click()
            if m['code'] not in ['CUT','BUD'] or r==2:
                expect(page.locator('.modal-backdrop')).to_have_count(0)
        expect(page.locator('.result-table')).to_be_visible()
        assert not errors, errors
        print('PASS',m['name'],flush=True)
    for name in ['about','demo','instructor-manual','feedback','lab','simulator','resources','lecturer']:
        response=page.goto(BASE+'/'+name+'.html'); assert response.ok
        assert not errors,errors
    page.goto(BASE+'/demo.html');page.select_option('#answer','yes');page.click('#check');expect(page.locator('#explanation')).to_contain_text('175.29')
    browser.close()
