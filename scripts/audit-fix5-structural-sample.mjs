#!/usr/bin/env node
/**
 * Fix #5 structural sample probe. Read-only against src; operates on production dist.
 * Attempts are immutable separate outputs: --attempt=original|retry.
 * It observes each lesson's own DOM/ARIA structure and never asserts that a
 * lesson-specific cover, rail, exercise area, or lock control must exist.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync, execSync } from 'node:child_process';
import chromium from '@sparticuz/chromium';
import { chromium as playwright } from 'playwright-core';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const DEFAULT_OUT = join(ROOT, 'docs/fix5-structural-sample/visual-v2');
const SAMPLE_ROOT = join(ROOT, 'docs/fix5-structural-sample');
const LEGACY_OUT = join(SAMPLE_ROOT, 'visual-v2');
const arg = name => process.argv.find(x => x.startsWith(`--${name}=`))?.slice(name.length + 3);
const attempt = arg('attempt') || 'original';
if (!['original', 'retry'].includes(attempt)) throw new Error('--attempt must be original or retry');
const lessons = arg('lessons') ? arg('lessons').split(',').map(x => Number(x.trim())) : [10, 27, 30, 34, 62];
if (!lessons.length || lessons.some(n => !Number.isInteger(n) || n < 1 || n > 62 || n === 1) || new Set(lessons).size !== lessons.length) {
  throw new Error('--lessons must be a comma-separated list of unique lesson numbers 2-62 (Lesson 1 is added as reference)');
}
const OUT = resolve(ROOT, arg('out') || 'docs/fix5-structural-sample/visual-v2');
if (OUT !== SAMPLE_ROOT && !OUT.startsWith(`${SAMPLE_ROOT}/`)) throw new Error('--out must stay within docs/fix5-structural-sample/');
if (OUT === LEGACY_OUT || OUT.startsWith(`${LEGACY_OUT}/`)) throw new Error('--out cannot target the immutable visual-v2 evidence folder');
if (!existsSync(join(DIST, 'index.html'))) throw new Error('Run npm run build first');
const attemptArtifacts = [join(OUT, `attempt-${attempt}.json`), join(OUT, `comparison-${attempt}.html`), join(OUT, 'screenshots', attempt)];
if (attemptArtifacts.some(existsSync)) throw new Error(`Refusing to overwrite existing ${attempt} artifacts in ${OUT}`);
mkdirSync(OUT, { recursive: true });
const viewports = [
  { id: 'desktop-1440x900', width: 1440, height: 900 },
  { id: 'mobile-375x812', width: 375, height: 812 },
];

const libRoot = join(ROOT, 'node_modules/.runtime-audit-browser');
if (!existsSync(join(libRoot, 'lib'))) {
  mkdirSync(libRoot, { recursive: true });
  const compressed = readFileSync(join(ROOT, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br'));
  writeFileSync(join(libRoot, 'al2023.tar'), brotliDecompressSync(compressed));
  execFileSync('tar', ['-xf', join(libRoot, 'al2023.tar'), '-C', libRoot]);
}
process.env.LD_LIBRARY_PATH = `${join(libRoot, 'lib')}:${process.env.LD_LIBRARY_PATH || ''}`;

const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.json':'application/json', '.woff2':'font/woff2', '.png':'image/png' };
const server = createServer((req, res) => {
  try {
    let urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (urlPath.startsWith('/English-Course/')) urlPath = urlPath.slice('/English-Course'.length);
    const file = resolve(DIST, `.${urlPath === '/' ? '/index.html' : urlPath}`);
    if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch { res.writeHead(500); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser = null;
const report = {
  schema: 'fix5-structural-sample/v1', attempt, generatedAt: new Date().toISOString(),
  commit: execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(),
  reference: 1, sample: lessons, viewports,
  contract: {
    Shell: 'discover root/main/header/navigation/rail/site-lock when present; compare matching shared landmarks only',
    Cover: 'discover lesson-tagged or semantically named cover/hero candidates; absence is not failure',
    Content: 'measure active main/content candidate and text/scroll geometry; never compare lesson-specific content to Lesson 1',
    Exercises: 'inventory forms/test/exercise markers including hidden or gated states; only enabled user states may be exercised',
    Responsive: 'repeat observations at 1440x900 and 375x812; report bounds, overflow and overlaps',
  },
  notes: [
    'Only shared shell landmarks are compared with Lesson 1; lesson-local cover/content/exercise/identity styles are measured, not parity-gated.',
    'Absence is recorded as absent/not-applicable, never as a failed assertion.',
    'Disabled or visibly locked controls are inventoried but are not counted as exercised states.',
    'This sample performs one actual next transition and area navigation where a stable adapter exists; it does not claim a full slide or answer walkthrough.',
  ], results: [],
};
const errors = page => {
  const e = { console: [], page: [], requests: [] };
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_FAILED/.test(m.text())) e.console.push(m.text()); });
  page.on('pageerror', x => e.page.push(String(x)));
  page.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) e.requests.push({ url:r.url(), reason:r.failure()?.errorText }); });
  return e;
};
const locatorState = async (page, n) => page.evaluate(n => {
  const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const all = sel => [...document.querySelectorAll(sel)].filter(visible);
  const mains = all(`#l${n}-main, main, [role="main"]`);
  const main = mains.find(el => el.getClientRects().length) || null;
  const lessonRoot = document.querySelector(`[data-lesson="${n}"]`);
  const root = lessonRoot || main?.closest('.l34-app, .lesson30, .min-h-screen, .h-screen') || main?.parentElement || document.body;
  const header = all('header').find(el => root?.contains(el)) || all('header')[0] || null;
  const areas = n===27 ? all('header button').filter(el=>/الدرس|الاختبار|الحلول|المعلم/.test(el.innerText||'')) : n===30 ? all('nav.l30-area-tabs button') : [34,38,39].includes(n) ? all('button[data-area-tab]') : all('[role="tab"]');
  const navs = all('nav');
  const shellNav = all('[data-lesson-step-nav], [data-step-nav], .lesson-step-nav, [data-site-lock-host]');
  const railCandidates = all('aside, [role="navigation"], nav').filter(el => el.querySelector('button, a'));
  const coverSelector='[data-cover], [data-l10-cover], [data-l62-cover], [class*="cover"], [class*="hero"]';
  const coverCandidates = all(coverSelector).filter(el=>!el.parentElement?.closest(coverSelector));
  // L39's opening/step hero is explicitly exposed as data-step-header, not as a generic cover class.
  if (n === 39 && !coverCandidates.length) coverCandidates.push(...all('[data-step-header]').slice(0,1));
  const contentCandidates = all('.lesson-content-container, [data-area="student-lesson"] > div:not(:has(aside)), main > section, [data-lesson-step]') .filter(el=>main?.contains(el)).slice(0,12);
  const exerciseCandidates = [...document.querySelectorAll('form, [data-test-q], [data-test-area], [data-area*="test"], [data-area*="exercise"], [class*="exercise"], [class*="test-area"]')];
  const buttons = all('button');
  const disabled = buttons.filter(b => b.disabled || b.getAttribute('aria-disabled') === 'true').map(b => ({ text:(b.innerText||'').trim().slice(0,100), aria:b.getAttribute('aria-label'), reason:b.title||null }));
  const locked = areas.filter(b => /مقفل|locked|🔒|🔐/.test(`${b.innerText||''} ${b.getAttribute('aria-label')||''}`)).map(b => ({text:(b.innerText||'').trim().slice(0,100), disabled:b.disabled, tested:false, reason:'marked gated/locked; not treated as tested'}));
  const landmark = el => {
    if (!el) return { present:false, visible:false };
    const r=el.getBoundingClientRect(), cs=getComputedStyle(el);
    const rect={x:+r.x.toFixed(1),y:+r.y.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1),right:+r.right.toFixed(1),bottom:+r.bottom.toFixed(1)};
    const style={display:cs.display,visibility:cs.visibility,position:cs.position,direction:cs.direction,color:cs.color,backgroundColor:cs.backgroundColor,backgroundImage:cs.backgroundImage,fontFamily:cs.fontFamily,fontSize:cs.fontSize,fontWeight:cs.fontWeight,lineHeight:cs.lineHeight,gap:cs.gap,padding:cs.padding,margin:cs.margin,border:cs.border,borderRadius:cs.borderRadius,overflowX:cs.overflowX,overflowY:cs.overflowY};
    return {present:true,visible:visible(el),rect,style,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,textLength:(el.innerText||'').trim().length,tag:el.tagName,id:el.id||null,classes:typeof el.className==='string'?el.className.split(/\s+/).slice(0,16):[],area:el.getAttribute('data-area'),ariaLabel:el.getAttribute('aria-label')};
  };
  const safeRect = el => { const r=el.getBoundingClientRect(); return {left:+r.left.toFixed(1),top:+r.top.toFixed(1),right:+r.right.toFixed(1),bottom:+r.bottom.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1)}; };
  const overlap = (a,b) => { if(!a||!b)return 0; return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)); };
  const lock=all('[data-site-lock-button="true"], .site-lock-btn, button[aria-label*="قفل الموقع"]')[0]||null;
  const next=buttons.find(b=>/التالي/.test((b.innerText||'').trim()) && !/الدرس التالي/.test((b.innerText||'').trim()))||null;
  const active=all('[aria-current="step"], [aria-current="page"], [aria-pressed="true"]');
  const activeMain=main?.querySelector('[data-area]')||main;
  const pageText=(document.body.innerText||'').trim();
  const stepIndicators=all('[aria-label*="من"], [class*="counter"], header span').map(el=>(el.innerText||el.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,12);
  const shellFamily = root?.getAttribute('data-l35-shell') || root?.getAttribute('data-l34-shell') || root?.getAttribute('data-l62-shell') || (root?.classList?.contains('lesson30') ? 'lesson30-local-rail-shell' : root?.classList?.contains('l34-app') ? 'future-launchpad-custom-shell' : root?.querySelector('[data-area="student-lesson"]') ? 'lesson27-dashboard-custom-shell' : root?.querySelector('.w-72') && root?.querySelector('aside') && root?.querySelector('header') ? 'lesson1-compatible-shell-shape' : 'lesson-specific/unknown');
  const exerciseVisible=exerciseCandidates.filter(el => visible(el) && /form|test|exercise/i.test(`${el.tagName} ${typeof el.className==='string'?el.className:''} ${el.getAttribute('data-area')||''} ${el.getAttribute('data-test-area')||''}`)).slice(0,24);
  const visibleAnswerControls=el=>[...el.querySelectorAll('input,select,textarea,[role="radio"],[role="checkbox"],[data-test-q]')].filter(visible).length;
  return {
    discovery:{root:landmark(root),main:landmark(main),header:landmark(header),railCandidates:railCandidates.map(landmark),shellNavigation:shellNav.map(landmark),areaTabs:areas.map(el=>({text:(el.innerText||'').trim().slice(0,90),current:el.getAttribute('aria-current'),selected:el.getAttribute('aria-selected'),disabled:el.disabled||el.getAttribute('aria-disabled')==='true',rect:safeRect(el)})),coverCandidates:coverCandidates.slice(0,12).map(landmark),coverAssessment:coverCandidates.length?{status:'candidate-found',count:coverCandidates.length}:((/الغلاف|cover/i.test(`${main?.innerText||''} ${stepIndicators.join(' ')}`))?{status:'cover-state-inferred-from-active-step-label',measuredVia:main?landmark(main):null}:{status:'not-found'}),contentCandidates:contentCandidates.slice(0,12).map(landmark),exerciseCandidates:exerciseVisible.slice(0,12).map(el=>({...landmark(el),interactiveControls:visibleAnswerControls(el)})),exerciseAssessment:exerciseVisible.length?{status:'candidate-found',count:exerciseVisible.length,answerControls:exerciseVisible.reduce((sum,el)=>sum+visibleAnswerControls(el),0)}:{status:'not-found-in-current-state; other areas/steps may contain exercises'},shellFamily,activeState:activeMain?.getAttribute('data-area')||activeMain?.id||null,activeTextLength:(activeMain?.innerText||'').trim().length,stepIndicators,disabledControls:disabled.slice(0,30),lockedControls:locked.slice(0,20)}, 
    health:{bodyTextLength:pageText.length,mainTextLength:(main?.innerText||'').trim().length,whitePage:pageText.length<80 || !main || (main.innerText||'').trim().length<20,errorFallback:!!document.querySelector('[data-lesson-error-fallback], [data-lesson-error-fallback="true"]'),documentOverflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth,mainOverflowX:main?main.scrollWidth-main.clientWidth:null,mainOverflowY:main?main.scrollHeight-main.clientHeight:null,viewport:{width:innerWidth,height:innerHeight}},
    controls:{lock:lock?landmark(lock):{present:false,visible:false},next:next?landmark(next):{present:false,visible:false},lockNextOverlapPx:overlap(lock&&safeRect(lock),next&&safeRect(next))}
  };
}, n);

function stateSurfaces(state) {
  const d=state.discovery, h=state.health, c=state.controls;
  const measured=elements=>({status:'measured',elements});
  const absent={status:'absent',elements:[],reason:'No matching semantic/structural element in this captured state.'};
  const shellElements=[['root',d.root],['header',d.header],['main',d.main],...d.railCandidates.map((x,i)=>[`navigation-candidate-${i+1}`,x]),...d.shellNavigation.map((x,i)=>[`shell-navigation-${i+1}`,x]),['site-lock',c.lock],['next-control',c.next]].filter(([,x])=>x?.present).map(([name,x])=>({name,...x}));
  const coverStatus=d.coverAssessment.status==='candidate-found'&&d.coverAssessment.count===1?'measured':d.coverAssessment.status==='not-found'?'absent':'unsupported';
  const coverElements=d.coverCandidates.map((x,i)=>({name:`cover-candidate-${i+1}`,...x}));
  if(d.coverAssessment.measuredVia) coverElements.push({name:'inferred-cover-container',...d.coverAssessment.measuredVia});
  const contentElements=d.contentCandidates.map((x,i)=>({name:`content-candidate-${i+1}`,...x}));
  if(!contentElements.length&&d.main?.present) contentElements.push({name:'main-fallback-content-container',...d.main});
  const isGated=String(state.classification).includes('gated')||state.transitions?.some?.(x=>x.result==='gated-state-observed-not-tested');
  const exerciseStatus=isGated?'gated':d.exerciseAssessment.answerControls>0?'measured':d.exerciseCandidates.length?'unsupported':(state.id==='exercise-station'?'unsupported':'absent');
  return {
    Shell:{status:d.root?.present&&d.main?.present?'measured':'unsupported',elements:shellElements,overflow:{documentX:h.documentOverflowX,mainX:h.mainOverflowX,mainY:h.mainOverflowY},overlaps:{siteLockNextPx:c.lockNextOverlapPx}},
    Cover:{status:coverStatus,elements:coverElements,reason:d.coverAssessment.status==='cover-state-inferred-from-active-step-label'?'Step label identifies a cover state, but the visual cover component was not isolated.':d.coverAssessment.status==='not-found'?'No cover marker/candidate in this state.':null},
    Content:{status:contentElements.length?'measured':'unsupported',elements:contentElements,activeState:d.activeState,textLength:d.activeTextLength},
    Exercises:{status:exerciseStatus,elements:d.exerciseCandidates,answerControls:d.exerciseAssessment.answerControls??null,answersSubmitted:false,reason:exerciseStatus==='gated'?'Gate detected; underlying exercise/solution was not tested.':exerciseStatus==='unsupported'?'A test station was reached but an answer widget was not isolated; station arrival is not test completion.':exerciseStatus==='absent'?'No exercise surface exists in this captured state; other states may contain it.':'Surface/container measured; interactions and answer correctness were not tested.'},
    Responsive:{status:h.viewport?.width&&h.viewport?.height?'measured':'unsupported',viewport:h.viewport,elements:[{name:'document',width:h.viewport?.width,scrollWidth:h.documentOverflowX==null?null:h.viewport.width+h.documentOverflowX},{name:'main',...d.main}],overflow:{documentX:h.documentOverflowX,mainX:h.mainOverflowX,mainY:h.mainOverflowY},overlaps:{siteLockNextPx:c.lockNextOverlapPx}},
  };
}

async function captureCrop(page,n,kind,filePath){
  const handle=await page.evaluateHandle(({n,kind})=>{
    const main=document.querySelector(`#l${n}-main, main`);
    const root=document.querySelector(`[data-lesson="${n}"]`)||main?.closest('.l34-app, .lesson30, .min-h-screen, .h-screen')||main?.parentElement;
    if(kind==='header') return root?.querySelector('header')||document.querySelector('header');
    if(kind==='lock') return document.querySelector('[data-site-lock-button="true"], .site-lock-btn, button[aria-label*="قفل الموقع"]');
    if(kind==='next') return document.querySelector('[data-step-nav="next"]')||[...document.querySelectorAll('button')].find(b=>/التالي/.test((b.innerText||'').trim())&&!/الدرس التالي/.test((b.innerText||'').trim()));
    return null;
  },{n,kind});
  const el=handle.asElement();
  if(!el) return {status:'not-comparable',reason:'matching semantic landmark absent'};
  const box=await el.boundingBox().catch(()=>null);
  if(!box||box.width<1||box.height<1) return {status:'not-comparable',reason:'element absent or not visible at this viewport'};
  try{await mkdirSync(resolve(filePath,'..'),{recursive:true});await el.screenshot({path:filePath,animations:'disabled',timeout:15000});return {status:'captured',path:filePath.replace(`${OUT}/`,'')};}
  catch(e){return {status:'capture-failed',reason:String(e).slice(0,200)};}
}

async function recordState(page,entry,id,classification,snap,vp){
  await page.evaluate(n=>{const m=document.querySelector(`#l${n}-main, main`);if(m)m.scrollTop=0;window.scrollTo(0,0);},entry.lesson).catch(()=>{});
  const measured=await locatorState(page,entry.lesson);
  const rel=`screenshots/${attempt}/L${entry.lesson}/${vp.id}/${id}.png`;
  const fullPath=join(OUT,rel); mkdirSync(resolve(fullPath,'..'),{recursive:true});
  await page.screenshot({path:fullPath,animations:'disabled',caret:'hide',timeout:20000});
  const row={id,classification,...measured,surfaces:stateSurfaces({id,classification,...measured}),screenshot:rel};
  if(id==='initial'){
    row.sharedCrops={};
    for(const kind of ['header','lock','next']) row.sharedCrops[kind]=await captureCrop(page,entry.lesson,kind,join(OUT,`screenshots/${attempt}/L${entry.lesson}/${vp.id}/shared-${kind}.png`));
  }
  entry.states.push(row);
  return row;
}

const coverProbe = arg('cover-probe');
if (coverProbe) {
  const probeLessons = coverProbe.split(',').map(Number);
  if (!probeLessons.length || probeLessons.some(n => ![38,39].includes(n)) || new Set(probeLessons).size !== probeLessons.length) throw new Error('--cover-probe accepts unique lesson numbers 38 and/or 39 only');
  const probeOut = join(OUT, 'cover-probe');
  if (existsSync(probeOut)) throw new Error(`Refusing to overwrite existing cover-probe artifacts in ${OUT}`);
  mkdirSync(probeOut, {recursive:true});
  const results=[];
  try {
    for (const vp of viewports) {
      browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
      const context = await browser.newContext({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:1,reducedMotion:'reduce'});
      await context.addInitScript(() => { try { localStorage.setItem('englishwithsomer-site-unlocked','unlocked'); } catch {} });
      for (const n of probeLessons) {
        const page=await context.newPage();
        await page.goto(`${origin}/English-Course/#/lesson/${n}`,{waitUntil:'domcontentloaded'});
        await page.waitForFunction(num=>document.querySelector(`[data-lesson="${num}"]`)||document.querySelector(`#l${num}-main`),n,{timeout:12000}).catch(()=>{});
        await page.waitForTimeout(450);
        const measured=await locatorState(page,n);
        const screenshot=`cover-probe/L${n}/${vp.id}.png`, fullPath=join(OUT,screenshot);
        mkdirSync(resolve(fullPath,'..'),{recursive:true});
        await page.screenshot({path:fullPath,animations:'disabled',caret:'hide',timeout:20000});
        results.push({lesson:n,viewport:vp.id,coverAssessment:measured.discovery.coverAssessment,coverCandidates:measured.discovery.coverCandidates, screenshot});
        await page.close();
      }
      await context.close(); await browser.close(); browser=null;
    }
  } finally { if(browser) await browser.close().catch(()=>{}); }
  const probeFile=join(probeOut,'cover-probe.json');
  writeFileSync(probeFile,JSON.stringify({generatedAt:new Date().toISOString(),commit:execSync('git rev-parse HEAD',{cwd:ROOT,encoding:'utf8'}).trim(),probeLessons,viewports,results},null,2)+'\n');
  server.close();
  console.log(JSON.stringify({coverProbe:probeFile,results:results.map(r=>({lesson:r.lesson,viewport:r.viewport,status:r.coverAssessment.status,count:r.coverAssessment.count??r.coverCandidates.length}))},null,2));
  process.exit(0);
}

try {
  for (const vp of viewports) {
    // @sparticuz/chromium runs single-process; relaunch between viewports as existing browser audits do.
    browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
    const context = await browser.newContext({ viewport:{width:vp.width,height:vp.height}, deviceScaleFactor:1, reducedMotion:'reduce' });
    await context.addInitScript(() => { try { localStorage.setItem('englishwithsomer-site-unlocked','unlocked'); } catch {} });
    for (const n of [1,...lessons]) {
      const page = await context.newPage(); page.setDefaultTimeout(12000); const diag=errors(page);
      await page.route('**/fonts.googleapis.com/**',r=>r.abort()); await page.route('**/fonts.gstatic.com/**',r=>r.abort());
      const entry={lesson:n,viewport:vp.id,reference:n===1,diagnostics:diag,states:[],transitions:[],comparison:null};
      await page.goto(`${origin}/English-Course/#/lesson/${n}`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(num=>document.querySelector(`[data-lesson="${num}"]`)||document.querySelector(`#l${num}-main`)||document.querySelector('main'),n,{timeout:12000}).catch(()=>{});
      await page.waitForTimeout(450);
      let snap=await recordState(page,entry,'initial','observed',await locatorState(page,n),vp);
      // Find live shared landmarks, compare only matching semantics; no missing-landmark failure.
      if(n===1) entry.referenceSignature=snap;
      // Exercise the actual next action once, only if enabled; this is a navigation smoke,
      // not a claim that the whole lesson was traversed.
      const next=page.locator('[data-lesson-step-nav="true"] button[data-step-nav="next"]');
      const nextCount=await next.count();
      if(nextCount!==1) throw new Error(`Expected exactly one next control inside [data-lesson-step-nav] for Lesson ${n} at ${vp.id}; found ${nextCount}`);
      const nextIsClear=await next.evaluate(el=>el.tagName==='BUTTON'&&el.getAttribute('data-step-nav')==='next'&&!!el.closest('[data-lesson-step-nav="true"]')&&el.getClientRects().length>0);
      if(!nextIsClear) throw new Error(`Next control is not a visible, uniquely scoped navigation button for Lesson ${n} at ${vp.id}`);
      {
        const enabled=await next.isEnabled().catch(()=>false);
        if(!enabled) entry.transitions.push({kind:'next',result:'blocked',reason:'button disabled at initial state; not counted as tested'});
        else {
          const before=await page.evaluate(()=>({hash:location.hash,text:(document.querySelector('main')?.innerText||'').slice(0,220),active:document.querySelector('[aria-current="step"]')?.innerText||null}));
          await next.click().catch(e=>entry.transitions.push({kind:'next',result:'action-error',reason:String(e).slice(0,250)})); await page.waitForTimeout(300);
          const after=await page.evaluate(()=>({hash:location.hash,text:(document.querySelector('main')?.innerText||'').slice(0,220),active:document.querySelector('[aria-current="step"]')?.innerText||null}));
          entry.transitions.push({kind:'next',result:JSON.stringify(before)!==JSON.stringify(after)?'state-changed':'no-observable-change',before,after});
          snap=await recordState(page,entry,'after-next','observed',await locatorState(page,n),vp);
        }
      }
      // Lesson-local area navigation adapters only where source exposes a stable affordance.
      const areaSelector = n===27 ? 'header button' : n===30 ? '.l30-area-tabs button' : [34,38,39].includes(n) ? 'button[data-area-tab]' : null;
      if(areaSelector){
        const areaButtons=page.locator(areaSelector); const count=await areaButtons.count();
        for(let i=0;i<count;i++){
          const seed=areaButtons.nth(i);
          const label=(await seed.innerText().catch(()=>'' )).replace(/\s+/g,' ').trim();
          if(n===27 && !/الدرس|الاختبار|الحلول|المعلم/.test(label)) continue;
          const areaKey=await seed.getAttribute('data-area-tab').catch(()=>null);
          if([38,39].includes(n) && areaKey && !await seed.isVisible().catch(()=>false)){
            const menu=page.locator('button[aria-label="فهرس الدرس"]:visible').first();
            if(await menu.count().catch(()=>0)) await menu.click().catch(()=>{});
            await page.waitForTimeout(100);
          }
          const button=areaKey ? page.locator(`${areaSelector}[data-area-tab="${areaKey}"]:visible`).first() : seed;
          if(await button.isDisabled().catch(()=>true)){entry.transitions.push({kind:'area',label,result:'blocked',reason:'disabled or aria-disabled; not treated as tested'});continue;}
          const lockMarked=await button.evaluate(el=>!!el.querySelector('[aria-label*="مقفل"], [class*="lock"]') || /🔒|🔐/.test(el.innerText||''));
          if(lockMarked){entry.transitions.push({kind:'area',label,result:'locked-not-tested',reason:'explicit lock marker; deliberately not activated'});continue;}
          await button.click().catch(e=>entry.transitions.push({kind:'area',label,result:'action-error',reason:String(e).slice(0,180)}));
          await page.waitForTimeout(220);
          if([38,39].includes(n) && areaKey==='test') await page.waitForFunction(num=>{const el=document.querySelector(`#l${num}-main [data-area="lesson${num}-test"]`);return !!el&&el.innerText.trim().length>100;},n,{timeout:12000}).catch(()=>{});
          const areaSnap=await locatorState(page,n);
          const gated=await page.locator('main').innerText().then(t=>/مقفل|أكمل الاختبار أولًا|بعد إرسال الاختبار|unlock|locked/i.test(t)).catch(()=>false);
          entry.transitions.push({kind:'area',label,result:gated?'gated-state-observed-not-tested':'area-opened-observed',state:areaSnap.discovery.activeState,mainTextLength:areaSnap.health.mainTextLength,exerciseCandidates:areaSnap.discovery.exerciseCandidates.length,classification:gated?'gated; assessment untested':'navigation state observed; exercise answers untested'});
          await recordState(page,entry,`area-${i}`,gated?'gated-observed-not-tested':'navigation-observed',areaSnap,vp);
        }
        const lessonButton=page.locator(areaSelector).filter({hasText:/الدرس/}).first();
        if(await lessonButton.count().catch(()=>0)) await lessonButton.click().catch(()=>{});
      }
      // Representative deep navigation to a real exercise/test station for rail-driven Lessons 10 and 62.
      if(n===10 || n===62){
        let candidates=page.locator('aside nav button:visible').filter({hasText:n===62?/الاختبار النهائي المشترك/:/اختبار|تمرين|practice|test/i});
        let count=await candidates.count().catch(()=>0);
        if(!count){
          const menu=page.locator('button[aria-label="فهرس الدرس"], button:visible').filter({hasText:/☰|الفهرس/}).first();
          if(await menu.count().catch(()=>0)) await menu.click().catch(()=>{});
          await page.waitForTimeout(120);
          candidates=page.locator('aside nav button:visible').filter({hasText:/اختبار|تمرين|practice|test/i}); count=await candidates.count().catch(()=>0);
        }
        if(!count) entry.transitions.push({kind:'exercise-station',result:'not-discovered-or-not-visible',reason:'no visible rail/drawer item with a test/exercise label; not counted tested'});
        else {
          const item=candidates.first(); const label=(await item.innerText().catch(()=>'' )).replace(/\s+/g,' ').trim();
          const isLocked=await item.evaluate(el=>!!el.querySelector('[aria-label*="مقفل"], [class*="lock"]') || /🔒|🔐/.test(el.innerText||''));
          if(isLocked) entry.transitions.push({kind:'exercise-station',label,result:'locked-not-tested',reason:'explicit lock marker; not activated'});
          else { await item.click(); await page.waitForTimeout(250); const exerciseSnap=await locatorState(page,n); entry.transitions.push({kind:'exercise-station',label,result:'station-observed-not-answered',activeState:exerciseSnap.discovery.activeState,exerciseCandidates:exerciseSnap.discovery.exerciseCandidates.length,mainTextLength:exerciseSnap.health.mainTextLength,answersSubmitted:false}); await recordState(page,entry,'exercise-station','exercise-state-observed-not-answered',exerciseSnap,vp); }
        }
      }
      // Inventory disabled controls, excluding the independent site-lock control.
      const blockedControls=await page.locator('button:disabled, button[aria-disabled="true"]').count().catch(()=>0);
      if(blockedControls) entry.transitions.push({kind:'disabled-controls',result:'not-tested',count:blockedControls,reason:'disabled controls are inventoried, not clicked'});
      entry.diagnostics=diag;
      entry.success={noWhitePage:entry.states.every(s=>!s.health.whitePage),noPageErrors:diag.page.length===0,noUnexpectedConsoleErrors:diag.console.length===0,noApplicationRequestFailures:diag.requests.length===0};
      // Stable sanitized JSON only. Screenshots are deliberately omitted in stage 1; visual review follows after adapters are validated.
      report.results.push(entry);
      await page.close();
    }
    await context.close();
    await browser.close(); browser = null;
  }
} finally {
  if (browser) await browser.close().catch(()=>{});
  server.close();
}
// Derive reference comparisons after all sample routes are captured. Only shared shell candidates,
// and only when the same semantic landmark exists on both pages.
for(const r of report.results.filter(x=>x.lesson!==1)){
  const ref=report.results.find(x=>x.lesson===1&&x.viewport===r.viewport);
  if(!ref) continue;
  const a=ref.states[0].discovery, b=r.states[0].discovery;
  const keys=['root','header','main','lock','next'];
  r.comparison={referenceLesson:1,scope:'shared-landmarks-only',landmarks:{}};
  for(const key of keys){
    const left=key==='root'?a.root:key==='header'?a.header:key==='main'?a.main:key==='lock'?ref.states[0].controls.lock:ref.states[0].controls.next;
    const right=key==='root'?b.root:key==='header'?b.header:key==='main'?b.main:key==='lock'?r.states[0].controls.lock:r.states[0].controls.next;
    r.comparison.landmarks[key]=left?.present&&right?.present?{status:'measured',reference:{rect:left.rect,style:left.style},lesson:{rect:right.rect,style:right.style}}:{status:'not-comparable',referencePresent:!!left?.present,lessonPresent:!!right?.present};
  }
  r.comparison.visualPairs={};
  for(const kind of ['header','lock','next']){
    const refCrop=ref.states[0].sharedCrops?.[kind], lessonCrop=r.states[0].sharedCrops?.[kind];
    r.comparison.visualPairs[kind]=refCrop?.status==='captured'&&lessonCrop?.status==='captured'?{status:'captured-for-human-review',reference:refCrop.path,lesson:lessonCrop.path,assertion:'role-level comparison only; no automatic visual-parity verdict'}:{status:'not-comparable',reference:refCrop?.status||'missing',lesson:lessonCrop?.status||'missing'};
  }
}
const out=join(OUT,`attempt-${attempt}.json`); writeFileSync(out,JSON.stringify(report,null,2)+'\n');
const cards=[];
for(const r of report.results.filter(x=>x.lesson!==1)) for(const [kind,pair] of Object.entries(r.comparison?.visualPairs||{})){
  if(pair.status==='captured-for-human-review') cards.push(`<article><h3>Lesson ${r.lesson} · ${r.viewport} · ${kind}</h3><p>Role-level comparison only; review intent manually. No equality assertion.</p><div class="pair"><figure><figcaption>Lesson 1 reference</figcaption><img src="${pair.reference}" alt="Lesson 1 ${kind} ${r.viewport}"></figure><figure><figcaption>Lesson ${r.lesson}</figcaption><img src="${pair.lesson}" alt="Lesson ${r.lesson} ${kind} ${r.viewport}"></figure></div></article>`);
  else cards.push(`<article><h3>Lesson ${r.lesson} · ${r.viewport} · ${kind}</h3><p>Not comparable: ${pair.reference} / ${pair.lesson}</p></article>`);
}
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Fix #5 visual role comparisons — ${attempt}</title><style>body{font:16px system-ui;margin:24px;background:#f4f6fb;color:#172033}article{background:white;border:1px solid #ccd2dc;border-radius:12px;margin:18px 0;padding:16px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{max-width:100%;max-height:320px;object-fit:contain;border:1px solid #ddd;background:#fff}figcaption{font-weight:700;margin:8px 0}@media(max-width:650px){.pair{grid-template-columns:1fr}}</style><h1>Fix #5 — shared-role visual crops (${attempt})</h1><p>Actual Chromium element crops for human review. Matching by role does not imply identity equivalence or require visual parity.</p>${cards.join('')}</html>`;
const htmlPath=join(OUT,`comparison-${attempt}.html`); writeFileSync(htmlPath,html);
console.log(JSON.stringify({file:out,comparison:htmlPath,attempt,scenarios:report.results.length,states:report.results.reduce((s,r)=>s+r.states.length,0),failedHealth:report.results.filter(r=>Object.values(r.success||{}).some(x=>!x)).map(r=>({lesson:r.lesson,viewport:r.viewport,success:r.success})),transitionCounts:report.results.reduce((a,r)=>(a[r.transitions[0]?.result||'none']=(a[r.transitions[0]?.result||'none']||0)+1,a),{})},null,2));
