import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/build.mjs',import.meta.url));
const folder=mkdtempSync(join(tmpdir(),'zephyr-build-test-'));
for(const [name,base] of [['root','/'],['project','/recursive-web-2/']])test('player artifact has exact exclusions and recovery base: '+name,()=>{
 const out=join(folder,name),args=[script,'--out-dir='+out,'--base='+base];
 execFileSync(process.execPath,args);execFileSync(process.execPath,[...args,'--verify']);
 for(const file of ['tests','scripts','gm','RELEASE.md','.github'])assert.equal(existsSync(join(out,file)),false);
 assert.ok(existsSync(join(out,'js/story.js')));
 for(const page of ['index.html','catalog.html','finale.html']){const h=readFileSync(join(out,page),'utf8');assert.ok(h.indexOf('src="js/story.js"')<h.indexOf('src="js/engine.js"'));assert.ok(h.includes('src="js/story.js"'));}
 const html=readFileSync(join(out,'404.html'),'utf8');assert.ok(html.includes('<base href="'+base+'" />'));
 const missing=new URL('unknown/deep/file','https://example.test'+base);
 assert.equal(new URL('index.html',new URL(base,missing)).pathname,base+'index.html');
 const robots=readFileSync(join(out,'robots.txt'),'utf8');for(const file of ['1986-reel-a.wav','1986-reel-b.wav'])assert.ok(robots.includes(base+'evidence/'+file));
 const catalog=readFileSync(join(out,'catalog.html'),'utf8'),log=readFileSync(join(out,'log.html'),'utf8');
 const logLink=catalog.match(/id="catalog-comparison-link" href="([^"]+)"/)?.[1];assert.ok(logLink);
 const site=new URL(base,'https://example.test'),logUrl=new URL(logLink,new URL('catalog.html',site));
 assert.equal(logUrl.pathname,base+'log.html');assert.equal(logUrl.hash,'#external-comparison');
 assert.match(log,/id="external-comparison"/);
 const panel=log.split('<li id="external-comparison">')[1].split('</li>')[0];
 const plates=['assets/han-17-detail.svg','assets/bag-17-detail.svg'];
 const proof='evidence/2026-02-18-comparison-proof-v1.txt',clean='evidence/2026-02-18-comparison-clean-v2.txt',cardPng='assets/han-17-card.png';
 for(const resource of [...plates,proof,clean,cardPng]){
  assert.ok(panel.includes(`href="${resource}"`),resource);
  assert.equal(new URL(resource,logUrl).pathname,base+resource);assert.ok(existsSync(join(out,resource)),resource);
 }
 const png=readFileSync(join(out,cardPng));
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const pngText=png.toString('latin1');
 assert.match(pngText,/Title\x00HAN-17 \/ ZEPHYR FACSIMILE/);
 assert.match(pngText,/Source\x00https:\/\/anormalm\.com\/recursive-web-2\//);
 assert.match(pngText,/Comment\x00INGEST_ROOT: core-17\/ \| DIE: 17/);
 assert.match(pngText,/Disclaimer\x00Fictional archive material/);
 const images=plates.map(file=>readFileSync(join(out,file),'utf8'));
 const mark=image=>image.match(/<path transform="translate\(348 112\)" d="([^"]+)"/)?.[1];
 assert.ok(mark(images[0])?.includes('l4 5h5m6-5'));assert.equal(mark(images[0]),mark(images[1]));
 assert.match(images[0],/HAN-17/);assert.match(images[0],/anormalm\.com\/recursive-web-2\//);assert.match(images[1],/lang="ar" direction="rtl"/);
 for(const image of images)assert.doesNotMatch(image,/<script|<foreignObject|\b(?:href|src)\s*=|url\((?!#)/i);
 const earlier=readFileSync(join(out,proof),'utf8'),later=readFileSync(join(out,clean),'utf8');
 // A BOM keeps the bilingual text legible on static hosts that omit a charset.
 for(const note of [earlier,later]){assert.match(note,/^﻿泽风计划/);assert.match(note,/Fictional archive material/);assert.match(note,/The holder field is to be copied as found: blank\./);}
 assert.match(earlier,/Signature: ____________/);assert.match(earlier,/If you’re reading this from the clean copy, I signed it again\./);
 assert.match(later,/Signed: Lin Cheng/);assert.doesNotMatch(later,/I signed it again/);assert.notEqual(earlier,later);
 const verso='assets/repair-1986-loose-copy-verso.svg';
 const repair=log.match(/<li>[^\n]*OCR merge anomaly[^\n]*<\/li>/)?.[0];assert.ok(repair);
 assert.match(earlier,/“OCR merge anomaly,” repair log, same date\./);assert.doesNotMatch(later,/OCR merge anomaly/);
 assert.ok(repair.includes(`href="${verso}"`));assert.ok(!panel.includes(verso));
 assert.equal(new URL(verso,logUrl).pathname,base+verso);
 const slip=readFileSync(join(out,verso),'utf8');
 assert.match(slip,/ZEPHYR FACSIMILE/);assert.match(slip,/CORE-17/);assert.match(slip,/lang="zh-Hant"/);
 assert.match(slip,/別把它還我。/);assert.match(slip,/Don’t give it back to me\./);
 assert.doesNotMatch(slip,/<script|<foreignObject|\b(?:href|src)\s*=|url\((?!#)/i);
 for(const raw of [...images,slip])assert.match(raw,/<!--[^>]*core-17\/[^>]*-->/);
 const coreHtml=readFileSync(join(out,'core-17/index.html'),'utf8');
 assert.match(coreHtml,/SEGMENT ROBOT :: T1JJR0lOQUwg/);
 assert.equal((coreHtml.match(/class="i18n-zh"/g)||[]).length,(coreHtml.match(/class="i18n-en"/g)||[]).length);
 const coreUrl=new URL('core-17/',site);
 for(const item of ['die-impression.svg','blank-holder-sheet.txt']){
  assert.ok(coreHtml.includes(`href="${item}"`),item);
  assert.equal(new URL(item,coreUrl).pathname,base+'core-17/'+item);
  assert.ok(existsSync(join(out,'core-17',item)),item);
 }
 const die=readFileSync(join(out,'core-17/die-impression.svg'),'utf8');
 assert.ok(die.includes(mark(images[0])));
 assert.doesNotMatch(die,/<script|<foreignObject|\b(?:href|src)\s*=|url\((?!#)/i);
 const blankSheet=readFileSync(join(out,'core-17/blank-holder-sheet.txt'),'utf8');
 assert.match(blankSheet,/^﻿泽风计划/);assert.match(blankSheet,/Fictional archive material/);
 assert.match(blankSheet,/HOLDER: _+/);assert.match(blankSheet,/does not log downloads or read local files/);
 assert.match(blankSheet,/core-18\//);
 const core18Html=readFileSync(join(out,'core-18/index.html'),'utf8');
 assert.equal((core18Html.match(/class="i18n-zh"/g)||[]).length,(core18Html.match(/class="i18n-en"/g)||[]).length);
 const core18Url=new URL('core-18/',site);
 for(const item of ['survey-1998-revoked-card.svg','tracing-overlay.svg','1998-margin-copy.txt']){
  assert.ok(core18Html.includes(`href="${item}"`),item);
  assert.equal(new URL(item,core18Url).pathname,base+'core-18/'+item);
  assert.ok(existsSync(join(out,'core-18',item)),item);
 }
 const card=readFileSync(join(out,'core-18/survey-1998-revoked-card.svg'),'utf8');
 assert.match(card,/REVOKED/);assert.match(card,/ORIGINAL REMOVED/);assert.ok(!card.includes(mark(images[0])));
 assert.doesNotMatch(card,/<script|<foreignObject|\b(?:href|src)\s*=|url\((?!#)/i);
 const overlay=readFileSync(join(out,'core-18/tracing-overlay.svg'),'utf8');
 assert.ok(overlay.includes(mark(images[0])));for(const code of ['NIP-17','ATH-17','LAT-17'])assert.ok(overlay.includes(code),code);
 assert.doesNotMatch(overlay,/<script|<foreignObject|\b(?:href|src)\s*=|url\((?!#)/i);
 assert.match(core18Html,/class="light-table"/);for(const id of ['lt-nip','lt-ath','lt-han','lt-lat','lt-bag'])assert.ok(core18Html.includes(`id="${id}"`),id);
 const margin=readFileSync(join(out,'core-18/1998-margin-copy.txt'),'utf8');
 assert.match(margin,/^﻿泽风计划/);assert.match(margin,/Fictional archive material/);
 assert.match(margin,/CORE-18/);assert.match(margin,/does not log downloads or read local files/);
 assert.match(html,/id="err-path"/);assert.match(html,/SEGMENT ERR-PAGE :: VF BHGFVQR/);assert.match(html,/INDEX NOTE :: NOT A DIRECTORY/);
 for(const doc of [log,coreHtml,core18Html])assert.match(doc,/class="print-marginalia"/);
 assert.match(panel,/download="2026-02-18-comparison-proof-v1\.txt"/);
 assert.match(coreHtml,/download="blank-holder-sheet\.txt"/);
 assert.match(core18Html,/download="1998-margin-copy\.txt"/);
 mkdirSync(join(out,'tests'));writeFileSync(join(out,'tests','probe.txt'),'excluded fixture');
 assert.throws(()=>execFileSync(process.execPath,[...args,'--verify'],{stdio:'pipe'}));
});
test('build rejects unsafe base and source overwrite',()=>{
 for(const base of ['//example.test/','/../','/foo','/foo/?x=1'])assert.throws(()=>execFileSync(process.execPath,[script,'--base='+base,'--out-dir='+join(folder,'bad')],{stdio:'pipe'}));
 assert.throws(()=>execFileSync(process.execPath,[script,'--out-dir='+fileURLToPath(new URL('..',import.meta.url))],{stdio:'pipe'}));
});
