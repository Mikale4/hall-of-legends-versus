  const names = Object.keys(S).filter(n => !only || new RegExp(only).test(n));
  let pass = 0;
  for (const n of names) {
    const r = await p.evaluate(`(${S[n].toString()})()`).catch(e => ({ ok: false, info: 'THROW ' + e.message.split('\n')[0] }));
    await p.evaluate(() => new Promise(r => setTimeout(r, 0)));
    // floaters arrive via the observer after the task; re-run the check with them
    const r2 = await p.evaluate(() => window.__fl.join('|'));
    if (r.ok) pass++;
    console.log((r.ok ? 'PASS ' : 'FAIL ') + n + ' :: ' + r.info + (r.ok ? '' : ' || fl: ' + r2));
  }
  console.log(`${pass}/${names.length} passed`);
  console.log(errs.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
