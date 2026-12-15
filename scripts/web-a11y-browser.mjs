import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const labels = { en: { ai: "AI", settings: "Settings" }, hi: { ai: "AI", settings: "सेटिंग्स" } };
const combos = [
  { theme: "light", language: "en" }, { theme: "light", language: "hi" },
  { theme: "dark", language: "en" }, { theme: "dark", language: "hi" },
];
const results = [];
function record(name, status, error) {
  results.push({ name, status });
  process.stdout.write(`${status} ${name}${error ? `: ${error}` : ""}\n`);
}
function luminance(color) {
  const m = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(m, `Invalid computed color: ${color}`);
  const c = m.slice(1, 4).map(v => { const x = Number(v) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
  return .2126*c[0] + .7152*c[1] + .0722*c[2];
}
function ratio(fg,bg) { const a=luminance(fg), b=luminance(bg); return (Math.max(a,b)+.05)/(Math.min(a,b)+.05); }
async function openPage(browser, theme="light", language="en", width=390) {
  const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  await page.goto(baseURL,{waitUntil:"networkidle"});
  if(language==="hi") await page.locator("#language").click();
  if(theme==="dark") await page.locator("#theme").click();
  assert.equal(await page.locator("html").getAttribute("lang"),language);
  return page;
}
async function run(name, fn) {
  let page;
  try { page=await fn(); record(name,"PASS"); }
  catch(e) { record(name,"FAIL",String(e?.message??e)); }
  finally { if(page) await page.close(); }
}
const browser=await chromium.launch({headless:true});
try {
  for (const c of combos) {
    await run(`WEB-A11Y-01/02 ${c.theme}/${c.language} header action text contrast`, async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const nav=p.getByRole("navigation",{name:"Header actions"});
      await nav.waitFor({state:"visible",timeout:2000});
      for(const key of ["ai","settings"]) {
        const link=nav.getByRole("link",{name:labels[c.language][key],exact:true});
        const fg=await link.evaluate(el=>getComputedStyle(el).color);
        const bg=await link.evaluate(el=>{let n=el;while(n){const v=getComputedStyle(n).backgroundColor;if(v!=="rgba(0, 0, 0, 0)"&&v!=="transparent")return v;n=n.parentElement;}return getComputedStyle(document.body).backgroundColor;});
        assert.ok(ratio(fg,bg)>=4.5,`${key} contrast below 4.5:1`);
      }
      return p;
    });
    await run(`WEB-A11Y-03 ${c.theme}/${c.language} header action icon contrast`,async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const icons=p.locator(".header-action-icon");
      assert.equal(await icons.count(),2);
      for(let i=0;i<2;i++){
        const fg=await icons.nth(i).evaluate(el=>getComputedStyle(el).color);
        const bg=await icons.nth(i).evaluate(el=>getComputedStyle(el.parentElement).backgroundColor);
        assert.ok(ratio(fg,bg)>=3,"header icon contrast below 3:1");
      }
      return p;
    });
    await run(`WEB-A11Y-04/05 ${c.theme}/${c.language} labels complete`,async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const nav=p.getByRole("navigation",{name:"Header actions"});
      for(const key of ["ai","settings"]){
        const link=nav.getByRole("link",{name:labels[c.language][key],exact:true});
        assert.ok(await link.isVisible());
        const box=await link.evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight}));
        assert.ok(box.sw<=box.cw+1&&box.sh<=box.ch+1,"header label clipped");
      }
      return p;
    });
  }
  await run("WEB-A11Y-06 selected destination state",async()=>{
    const p=await openPage(browser);
    const nav=p.getByRole("navigation",{name:"Header actions"});
    for(const id of ["ai","settings"]){
      const link=nav.locator(`a[href="#${id}"]`);
      await link.tap();
      assert.equal(await link.getAttribute("aria-current"),"page");
      assert.equal(new URL(p.url()).hash,`#${id}`);
    }
    return p;
  });
  await run("WEB-A11Y-07 Largest font no clipping or overflow",async()=>{
    const p=await openPage(browser,"light","hi");
    await p.locator("#font-size").selectOption("largest");
    const nav=p.getByRole("navigation",{name:"Header actions"});
    const box=await nav.evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth,rect:el.getBoundingClientRect().toJSON()}));
    assert.ok(box.sw<=box.cw+1,"header actions overflow at Largest");
    for(const link of await nav.locator("a").all()){
      const b=await link.evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight}));
      assert.ok(b.sw<=b.cw+1&&b.sh<=b.ch+1,"action clipped at Largest");
    }
    return p;
  });
  await run("WEB-A11Y-08 touch and keyboard open AI and Settings",async()=>{
    const p=await openPage(browser);
    const nav=p.getByRole("navigation",{name:"Header actions"});
    for(const id of ["ai","settings"]){
      const link=nav.locator(`a[href="#${id}"]`);
      await link.focus(); await p.keyboard.press("Enter");
      assert.equal(new URL(p.url()).hash,`#${id}`);
      await link.tap();
      assert.ok(await p.locator(`#${id} h2`).isVisible());
    }
    return p;
  });
  await run("WEB-A11Y-09 brand Home and Tools content section",async()=>{
    const p=await openPage(browser);
    await p.locator(".brand").tap();
    assert.equal(new URL(p.url()).hash,"#home");
    assert.ok(await p.locator("#tools-heading").isVisible());
    const nav=p.getByRole("navigation",{name:"Header actions"});
    assert.equal(await nav.locator('a[href="#home"],a[href="#tools"]').count(),0);
    return p;
  });
  await run("WEB-A11Y-10 bottom navigation removed",async()=>{
    const p=await openPage(browser);
    assert.equal(await p.locator(".primary-bottom-nav").count(),0);
    assert.equal(await p.getByRole("navigation",{name:"Primary navigation"}).count(),0);
    const padding=await p.locator("body").evaluate(el=>Number.parseFloat(getComputedStyle(el).paddingBottom));
    assert.ok(padding<20,"old bottom navigation reserved space remains");
    return p;
  });
  await run("WEB-A11Y-11 header action touch targets >=44px",async()=>{
    const p=await openPage(browser);
    const links=p.getByRole("navigation",{name:"Header actions"}).locator("a");
    assert.equal(await links.count(),2);
    for(let i=0;i<2;i++){
      const b=await links.nth(i).boundingBox();
      assert.ok(b.width>=44&&b.height>=44,"header action touch target smaller than 44x44");
    }
    return p;
  });
  await run("WEB-A11Y-12 header usable at 320px",async()=>{
    const p=await openPage(browser,"light","en",320);
    const dims=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
    assert.ok(dims.sw<=dims.cw+1,"horizontal page overflow at 320px");
    const nav=p.getByRole("navigation",{name:"Header actions"});
    assert.ok(await nav.isVisible());
    for(const link of await nav.locator("a").all()) assert.ok(await link.isVisible());
    return p;
  });
} finally { await browser.close(); }
const failures=results.filter(x=>x.status==="FAIL");
const passes=results.filter(x=>x.status==="PASS");
process.stdout.write(`\nWEB-A11Y v1.1 results: ${passes.length} passed, ${failures.length} failed.\n`);
if(failures.length) process.exitCode=1;
