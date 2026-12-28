# 예순 곳 들어가기 시험: 체험판으로 마을에 들어가 장소마다 열어 보고 오류를 모은다.
# 쓰는 법: (이 kids 폴더에서) python3 -m http.server 8766 & 를 띄운 뒤 python3 tools/smoke_test.py [포트]
# 마지막 줄 'errors []'이면 통과다. (2026-12-15 tools/SUGGESTIONS.md 예약 작업용으로 옮김)
import asyncio, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else '8766'
PLACES = ['job_sb_new', 'job_cf2', 'co_wood', 'mill', 'bakery', 'bread_stand', 'bird_tree', 'car_lot', 'light_yard', 'pattern_road', 'boat_dock', 'balloon_field', 'surf_go', 'surf_shop', 'surf_board', 'snow_go', 'snow_sled', 'snow_shop', 'snow_board', 'co_car', 'co_build', 'co_ship', 'econ_board', 'job_rd4', 'job_cf1', 'job_sb_boat', 'co_wood', 'sea', 'skip', 'ark', 'race', 'hs_tree', 'dungeon', 'carousel', 'nb_board', 'bank', 'pool', 'harbor', 'harbor_market', 'harbor_orders', 'shop', 'nanum', 'offering', 'field_office', 'field_tools', 'fp_3', 'fp_20', 'getbol', 'cafe', 'sing', 'photo', 'swimbeach', 'ladder', 'step_beat', 'gym_run', 'gym_bar', 'gym_dumb', 'gym_hang', 'gym_box', 'pray', 'sand_0', 'co_oil', 'job_oi1', 'gas', 'mk_office', 'mk_ware', 'st_1', 'st_3', 'home']


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1000, 'height': 700})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://localhost:{PORT}/index.html?demo=1', wait_until='domcontentloaded')
        await pg.click('#demoGo')
        await pg.wait_for_function('window.kvVillage', timeout=60000)
        await pg.wait_for_timeout(1500)
        await pg.fill('input[placeholder="예: 새싹이"]', '시험')
        await pg.get_by_role('button', name='이 모습으로 마을에 가기').click()
        await pg.wait_for_function('window.kvVillage.player', timeout=60000)
        await pg.wait_for_timeout(3000)
        for _ in range(4):
            if await pg.is_visible('#modal'): await pg.keyboard.press('Escape')
            await pg.wait_for_timeout(300)
        # 놀이 열기 (체험판: 오늘 묵상을 한 것처럼)
        await pg.evaluate("() => { const d = window.kvDemo; d.db = d.load(); d.villageConf().free_until = '2099-12-31'; d.save(); }")
        for pid in PLACES:
            await pg.evaluate(f"() => window.kvEnter('{pid}')")
            await pg.wait_for_timeout(1500)
            vis = await pg.is_visible('#modal')
            print(pid, 'modal' if vis else '', errs[-1] if errs else '')
            for _ in range(3):
                if await pg.is_visible('#modal'): await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            stop = pg.get_by_role('button', name='그만하기')
            if await stop.count() and await stop.first.is_visible(): await stop.first.click(); await pg.wait_for_timeout(500)
        print('errors', errs)
        await b.close()

asyncio.run(main())
