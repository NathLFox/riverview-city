import fs from 'node:fs'; let t = fs.readFileSync('parts/trace.txt', 'utf8'); const r = (x, y) => { if (t.split(x).length !== 2) throw Error(x); t = t.replace(x, () => y); };
r("if(W.driver||W.col===t.col)made++;", "if(W.driver)made++;");
r("if(Math.hypot(c.x-was[j][0],c.z-was[j][1])>30)moved++;", "if(Math.hypot(c.x-was[j][0],c.z-was[j][1])>30&&Math.hypot(was[j][0]-m.x,was[j][1]-m.z)<60)moved++;");
r("if(made>1||d)dup++;", "extra+=Math.max(0,made-moved);total+=made;if(made>moved)dup++;if(made>1&&made===moved)ghost++;");
r("worst=0,ghost=0;", "worst=0,ghost=0,extra=0,total=0;"); r("mostWrecksInOneCrash:worst}", "trafficWrecks:total,ofWhichCopies:extra,realPileUps:ghost}");
fs.writeFileSync('parts/trace.txt', t);
