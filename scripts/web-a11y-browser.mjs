import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.env.WEB_A11Y_BASE_URL ?? "http://127.0.0.1:4173";
const settingsLabels = { en: "Settings", hi: "सेटिंग्स" };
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
  const openSettings = async () => {
    if (await page.locator("#settings-toggle").getAttribute("aria-expanded") !== "true") {
      await page.locator("#settings-toggle").click();
    }
  };
  if(language==="hi") {
    await openSettings();
    await page.locator("#language").click();
  }
  if(theme==="dark") {
    await openSettings();
    await page.locator("#theme").click();
  }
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
    await run(`WEB-A11Y-01/02 ${c.theme}/${c.language} Settings button text contrast`,async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const button=p.getByRole("button",{name:settingsLabels[c.language]});
      const fg=await button.evaluate(el=>getComputedStyle(el).color);
      const bg=await button.evaluate(el=>getComputedStyle(el).backgroundColor);
      assert.ok(ratio(fg,bg)>=4.5,"Settings button contrast below 4.5:1");
      return p;
    });
    await run(`WEB-A11Y-03 ${c.theme}/${c.language} Settings icon contrast`,async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const icon=p.locator(".settings-toggle-icon");
      const fg=await icon.evaluate(el=>getComputedStyle(el).color);
      const bg=await icon.evaluate(el=>getComputedStyle(el.parentElement).backgroundColor);
      assert.ok(ratio(fg,bg)>=3,"Settings icon contrast below 3:1");
      return p;
    });
    await run(`WEB-A11Y-04/05 ${c.theme}/${c.language} Settings label readable`,async()=>{
      const p=await openPage(browser,c.theme,c.language);
      const button=p.getByRole("button",{name:settingsLabels[c.language]});
      assert.ok(await button.isVisible());
      const b=await button.evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight}));
      assert.ok(b.sw<=b.cw+1&&b.sh<=b.ch+1,"Settings label clipped");
      return p;
    });
  }
  await run("WEB-A11Y-06 Settings panel opens, closes, and supports Escape",async()=>{
    const p=await openPage(browser);
    const toggle=p.locator("#settings-toggle"), panel=p.locator("#settings-controls");
    assert.equal(await toggle.getAttribute("aria-expanded"),"false");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"),"true");
    assert.equal(await panel.isVisible(),true);
    await p.keyboard.press("Escape");
    assert.equal(await toggle.getAttribute("aria-expanded"),"false");
    assert.equal(await panel.isVisible(),false);
    return p;
  });
  await run("WEB-A11Y-07 Largest font Settings panel no clipping or overflow",async()=>{
    const p=await openPage(browser,"light","hi");
    if (await p.locator("#settings-toggle").getAttribute("aria-expanded") !== "true") {
      await p.locator("#settings-toggle").click();
    }
    await p.locator("#font-size").selectOption("largest");
    const dims=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
    assert.ok(dims.sw<=dims.cw+1,"page horizontal overflow at Largest");
    for(const selector of ["#settings-toggle","#settings-controls","#language","#theme","#font-size"]){
      const el=p.locator(selector);
      assert.ok(await el.isVisible(),`${selector} not visible at Largest`);
      const b=await el.evaluate(node=>({sw:node.scrollWidth,cw:node.clientWidth,sh:node.scrollHeight,ch:node.clientHeight}));
      assert.ok(b.sw<=b.cw+1&&b.sh<=b.ch+1,`${selector} clipped at Largest`);
    }
    return p;
  });
  await run("WEB-A11Y-08 language, theme, and font controls work in header panel",async()=>{
    const p=await openPage(browser);
    await p.locator("#settings-toggle").click();
    await p.locator("#language").click();
    assert.equal(await p.locator("html").getAttribute("lang"),"hi");
    await p.locator("#theme").click();
    assert.equal(await p.locator("html").getAttribute("data-theme"),"dark");
    await p.locator("#font-size").selectOption("large");
    assert.equal(await p.locator("html").getAttribute("data-font-size"),"large");
    assert.equal(await p.locator("#settings-controls").isVisible(),true);
    return p;
  });
  await run("WEB-A11Y-09 AI Assistant is before Tools and retains command/voice controls",async()=>{
    const p=await openPage(browser);
    const order=await p.evaluate(()=>{
      const hero=document.querySelector(".hero").compareDocumentPosition(document.getElementById("ai"));
      const tools=document.getElementById("ai").compareDocumentPosition(document.getElementById("tools"));
      return {heroBeforeAI:Boolean(hero&Node.DOCUMENT_POSITION_FOLLOWING),aiBeforeTools:Boolean(tools&Node.DOCUMENT_POSITION_FOLLOWING)};
    });
    assert.deepEqual(order,{heroBeforeAI:true,aiBeforeTools:true});
    for(const id of ["ai-heading","command-input","command-button","command-mic","command-speak","command-stop-speech","command-status"])
      assert.equal(await p.locator(`#${id}`).count(),1,`${id} missing`);
    return p;
  });
  await run("WEB-A11Y-10 exactly one Settings panel in header; no lower section",async()=>{
    const p=await openPage(browser);
    assert.equal(await p.locator("#settings-controls").count(),1);
    assert.equal(await p.locator("#settings").count(),0,"standalone lower Settings section must be removed");
    assert.equal(await p.locator("#settings-controls").evaluate(el=>el.closest(".site-header")!==null),true);
    assert.equal(await p.locator('[data-header-label="ai"]').count(),0,"AI header action must be removed");
    return p;
  });
  await run("WEB-A11Y-11 header and settings controls touch targets >=44px",async()=>{
    const p=await openPage(browser);
    const toggle=await p.locator("#settings-toggle").boundingBox();
    assert.ok(toggle.width>=44&&toggle.height>=44,"Settings header target below 44x44");
    await p.locator("#settings-toggle").click();
    for(const id of ["language","theme","font-size"]){
      const b=await p.locator(`#${id}`).boundingBox();
      assert.ok(b.width>=44&&b.height>=44,`${id} target below 44x44`);
    }
    return p;
  });
  await run("WEB-A11Y-13 voice playback controls use modern themed button styling",async()=>{
    const p=await openPage(browser,"light","en");
    for(const id of ["command-speak","command-stop-speech"]){
      const el=p.locator(`#${id}`);
      const style=await el.evaluate(node=>({
        radius:parseFloat(getComputedStyle(node).borderTopLeftRadius),
        height:node.getBoundingClientRect().height,
        border:getComputedStyle(node).borderTopWidth,
        background:getComputedStyle(node).backgroundColor,
        display:getComputedStyle(node).display,
      }));
      assert.ok(style.radius>=10,`${id} should have rounded corners`);
      assert.ok(style.height>=44,`${id} touch target below 44px`);
      assert.notEqual(style.background,"rgba(0, 0, 0, 0)",`${id} should have a visible themed surface`);
      assert.notEqual(style.border,"0px",`${id} should have a visible border`);
    }
    return p;
  });
  await run("WEB-A11Y-14 responsive tool grid uses two columns at 390px and one at 320px",async()=>{
    const p=await openPage(browser,"light","en",390);
    const grid=p.locator("#tool-grid");
    const readGridDiagnostics=()=>p.evaluate(()=>{
      const grid=document.querySelector("#tool-grid");
      const style=getComputedStyle(grid);
      const media=[];
      for(const sheet of [...document.styleSheets]){
        try{
          for(const rule of [...sheet.cssRules]){
            if(rule instanceof CSSMediaRule && matchMedia(rule.conditionText).matches && rule.cssText.includes("#tools .tool-grid"))
              media.push(rule.conditionText);
          }
        }catch{}
      }
      return {innerWidth,clientWidth:document.documentElement.clientWidth,visualViewportWidth:visualViewport?.width??null,devicePixelRatio,
        gridTemplateColumns:style.gridTemplateColumns,computedColumnCount:style.gridTemplateColumns.split(" ").length,matchingGridMediaRules:media};
    });
    const diag390=await readGridDiagnostics();
    process.stdout.write(`GRID_DIAGNOSTIC 390px ${JSON.stringify(diag390)}\\n`);
    const columns390=diag390.computedColumnCount;
    assert.equal(columns390,2,"390px viewport should use two tool columns");
    await p.setViewportSize({width:320,height:844});
    const diag320=await readGridDiagnostics();
    process.stdout.write(`GRID_DIAGNOSTIC 320px ${JSON.stringify(diag320)}\\n`);
    const columns320=diag320.computedColumnCount;
    assert.equal(columns320,1,"320px viewport should use one tool column");
    const dims=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
    assert.ok(dims.scroll<=dims.client+1,"tool grid causes horizontal page overflow at 320px");
    const cards=await grid.locator(".tool-card").evaluateAll(nodes=>nodes.map(node=>{
      const r=node.getBoundingClientRect();
      return {width:r.width,scroll:node.scrollWidth,client:node.clientWidth};
    }));
    assert.equal(cards.length,11,"all eleven tool cards, including Image ↔ PDF Converter, must remain rendered");
    assert.ok(cards.every(card=>card.width>0&&card.scroll<=card.client+1),"a tool card is clipped");
    return p;
  });
  await run("WEB-A11Y-12 header and open Settings panel usable at 320px",async()=>{
    const p=await openPage(browser,"light","en",320);
    await p.locator("#settings-toggle").click();
    const dims=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
    assert.ok(dims.sw<=dims.cw+1,"horizontal page overflow at 320px");
    assert.ok(await p.locator("#settings-controls").isVisible());
    assert.ok(await p.locator("#language").isVisible());
    assert.ok(await p.locator("#theme").isVisible());
    assert.ok(await p.locator("#font-size").isVisible());
    return p;
  });
} finally { await browser.close(); }
const failures=results.filter(x=>x.status==="FAIL");
const passes=results.filter(x=>x.status==="PASS");
process.stdout.write(`\nWEB-A11Y v1.2 results: ${passes.length} passed, ${failures.length} failed.\n`);
if(failures.length) process.exitCode=1;
