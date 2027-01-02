# Run against a production preview: python tests/career_profile.py http://127.0.0.1:4173/
import sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/') + '/'
organizations = ['Dr. D. Y. Patil Online, Pune', 'TeslaLab AI', 'AnytimeLLM',
                 'Independent freelancing', 'GitHub', 'Rocket.Chat', 'Oppia']
with sync_playwright() as pw:
    option = sys.argv[2] if len(sys.argv) > 2 else 'chrome'
    browser = pw.chromium.launch(**({'executable_path': option} if option.startswith('/') else {'channel': option}))
    for width, height in [(1280, 800), (390, 844)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        assert page.goto(base + 'review/#r-experience').ok
        careers = page.locator('.career')
        careers.wait_for()
        for name in organizations:
            assert careers.get_by_role('heading', name=name, exact=True).count() == 1, name
        assert 'Around 1.5 years of hands-on development' in careers.inner_text()
        assert 'Current · 3-month internship' in careers.inner_text()
        assert careers.get_by_role('link', name='Merged pull request').get_attribute('href') == 'https://github.com/TeslaLab-AI/website/pull/3'
        assert 'BHASHINI' not in careers.inner_text()
        assert 'BHASHINI' in page.locator('#r-path').locator('..').inner_text()
        href = page.get_by_role('link', name='Résumé (text)').get_attribute('href')
        assert href.startswith('data:text/plain;charset=utf-8,')
        resume = unquote(href.split(',', 1)[1])
        for name in organizations + ['BHASHINI', 'Zariya', 'JanConnect']:
            assert name in resume, name
        assert 'PROFESSIONAL & INDEPENDENT EXPERIENCE' in resume
        assert 'GITHUB & OPEN-SOURCE ACTIVITY' in resume
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert not errors, errors
        print(f'{width}×{height}: experience, résumé, recognition and layout passed')
        page.close()
    browser.close()
