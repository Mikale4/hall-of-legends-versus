// the move list on the real build: which moves carry the projectile-rule tag; a screenshot of the first ones (node mlcheck.js [url] [fighters,...])
const { chromium } = require('playwright');
const OUTDIR = d => { const p = require('path').join(__dirname, '..', 'out', d); require('fs').mkdirSync(p, { recursive: true }); return p; };
const url = process.argv[2] || 'http://127.0.0.1:8810/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  for (const pt of (process.argv[3] || 'myriad,bulwark').split(',')) {
    await p.evaluate(pt => window.__game.startMatch({ mode: 'training', A: { pt, as: null }, B: { pt: 'bulwark', as: null } }), pt);
    await p.waitForFunction(() => { const B = window.__game.battle; return B && B.duel && B.duel.live; }, null, { timeout: 30000 });
    await p.waitForTimeout(800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-p="moves"]').click()); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const rows = [...document.querySelectorAll('#moves .mbody *')].filter(e => e.children.length === 0 && /One out at a time/.test(e.textContent));
      const names = [...document.querySelectorAll('#moves .mbody > *')].filter(e => /One out at a time/.test(e.textContent)).map(e => (e.querySelector('b,strong,.mn') || e).textContent.split('\n')[0].slice(0, 40));
      return { tags: rows.length, names };
    });
    console.log(pt, JSON.stringify(r));
    await p.evaluate(() => { const el = [...document.querySelectorAll('#moves .mbody *')].find(e => e.children.length === 0 && /One out at a time/.test(e.textContent)); if (el) el.scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(200);
    await p.screenshot({ path: OUTDIR('ml') + '/' + pt + '.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
