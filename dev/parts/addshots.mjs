import fs from 'node:fs'; let s=fs.readFileSync('shootrv.mjs','utf8');
const blk=`  if (want.includes('third')) {
    console.log(await ev(fs.readFileSync('parts/third.txt', 'utf8')));
    const T3 = async (n, px, py, dz, yaw, p, h, keys, k, y = 0, extra = '') => { await at(px, py, dz, yaw, p, h, y); await ev('riverview.person(true);' + extra + keys.map(q => "riverview.keys." + q + "=true").join(';') + ';1'); await frames(k); await snap(n); await ev('for(const k in riverview.keys)riverview.keys[k]=false'); };
    await T3('t1-walk', 590, 428, 8, 1.5, -.08, 13, ['KeyW'], 70); await T3('t2-run', 752, 427, 8, -1.5, -.05, 15.4, ['KeyW', 'ShiftLeft'], 50); await T3('t3-front', 985, 500, 0, 3.1, -.05, 10, ['KeyS'], 60); await T3('t4-side', 265, 460, 4, 1.2, -.1, 15, ['KeyD'], 50); await T3('t5-fly', 700, 440, 0, .8, -.25, 14, ['KeyW'], 80, 90, 'riverview.me.fly=true;'); await T3('t6-night', 520, 428, 8, -1.5, -.05, 20.5, [], 40); await T3('t7-tower', 422, 533, -6, -1.1, -.15, 16, [], 40, 68);
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await T3('t8-phone', 752, 427, 8, -1.5, -.05, 15.4, [], 40); await cmd('Emulation.clearDeviceMetricsOverride'); await ev("dispatchEvent(new Event('resize'))");
  }
`; const a="  console.log(errs ?"; if(!s.includes("includes('third')"))s=s.replace(a,()=>blk+a); fs.writeFileSync('shootrv.mjs',s);
