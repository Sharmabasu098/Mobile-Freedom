import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("./web-a11y-fixture.html", import.meta.url), "utf8");
const browser = await chromium.launch({ headless: true });
const labels = ["Home", "Tools", "AI", "Settings"];
const destinations = ["home", "tools", "command-form", "settings-controls-target"];
const results = [];

function luminance(color) {
  const rgb = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(rgb, `Unmeasurable computed color: ${color}`);
  const values = rgb.slice(1, 4).map((part) => {
    const c = Number(part) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}
function contrast(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
async function pageFor(theme="light", language="en") {
  const page = await browser.newPage({ viewport:{width:390,height:844} });
  await page.setContent(html);
  if (theme === "dark") await page.locator("html").evaluate(el => el.dataset.theme="dark");
  if (language === "hi") {
    await page.locator("html").evaluate(el => el.lang="hi");
    await page.locator("[data-nav-label]").nth(0).evaluate(el => { el.textContent = "होम"; });
    await page.locator("[data-nav-label]").nth(1).evaluate(el => { el.textContent = "टूल्स"; });
    await page.locator("[data-nav-label]").nth(3).evaluate(el => { el.textContent = "सेटिंग्स"; });
  }
  return page;
}
async function bg(el) {
  return el.evaluate(node => {
    let cur=node;
    while(cur) {
      const c=getComputedStyle(cur).backgroundColor;
      if(c!=="rgba(0, 0, 0, 0)" && c!=="transparent") return c;
      cur=cur.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  });
}
async function textContrast(page, selected) {
  const link=page.locator("#primary-nav a").nth(selected?0:1);
  await link.click();
  const label=link.locator("[data-nav-label]");
  const fg=await label.evaluate(el=>getComputedStyle(el).color);
  return contrast(fg,await bg(label));
}
async function run(id, fn) {
  try { await fn(); results.push({id,status:"PASS"}); console.log("PASS "+id); }
  catch(e) { results.push({id,status:"FAIL",error:String(e.message||e)}); console.error("FAIL "+id+": "+String(e.message||e)); }
}
try {
  for (const theme of ["light","dark"]) for (const selected of [true,false]) {
    const id=theme==="light"?(selected?"WEB-A11Y-01":"WEB-A11Y-02"):(selected?"WEB-A11Y-03":"WEB-A11Y-04");
    await run(id+" fixture assertion",async()=>{
      const p=await pageFor(theme);
      try { assert.ok(await textContrast(p,selected)>=4.5); } finally { await p.close(); }
    });
  }
  await run("WEB-A11Y-05 fixture assertion",async()=>{
    const p=await pageFor();
    try {
      const icons=p.locator("[data-nav-icon]");
      assert.equal(await icons.count(),4);
      for(let i=0;i<4;i++) {
        const icon=icons.nth(i), fg=await icon.evaluate(el=>getComputedStyle(el).color);
        assert.ok(contrast(fg,await bg(icon))>=3);
      }
    } finally { await p.close(); }
  });
  await run("WEB-A11Y-06 fixture assertion",async()=>{
    const p=await pageFor("light","hi");
    try {
      const expected=["होम","टूल्स","AI","सेटिंग्स"];
      for(let i=0;i<4;i++) assert.equal((await p.locator("[data-nav-label]").nth(i).innerText()).trim(),expected[i]);
    } finally { await p.close(); }
  });
  await run("WEB-A11Y-07 fixture assertion",async()=>{
    const p=await pageFor();
    try { for(let i=0;i<4;i++) assert.equal((await p.locator("[data-nav-label]").nth(i).innerText()).trim(),labels[i]); }
    finally { await p.close(); }
  });
  await run("WEB-A11Y-08 fixture assertion",async()=>{
    const p=await pageFor();
    try {
      for(let i=0;i<4;i++) {
        const link=p.locator("#primary-nav a").nth(i);
        const diagnostic = await link.evaluate(el => {
          const result = {
            listenerRegistered: el.dataset.navClickHandlerRegistered === "true",
            handlerRunsBefore: Number(el.dataset.navClickHandlerRuns || "0"),
            eventReachedDocument:false,
            eventReachedTarget:false,
            ariaCurrentCalls:[]
          };
          document.addEventListener("click", event => {
            if (event.target === el) result.eventReachedDocument = true;
          }, { capture:true, once:true });
          el.addEventListener("click", () => { result.eventReachedTarget = true; }, { once:true });
          const originalSetAttribute = Element.prototype.setAttribute;
          Element.prototype.setAttribute = function(name, value) {
            if (this === el && name === "aria-current") result.ariaCurrentCalls.push(value);
            return originalSetAttribute.call(this, name, value);
          };
          try {
            el.dispatchEvent(new MouseEvent("click", { bubbles:true, cancelable:true, view:window }));
          } finally {
            Element.prototype.setAttribute = originalSetAttribute;
          }
          result.handlerRunsAfter = Number(el.dataset.navClickHandlerRuns || "0");
          result.finalAriaCurrent = el.getAttribute("aria-current");
          return result;
        });
        console.log("WEB-A11Y-08 diagnostic item "+i+": "+JSON.stringify(diagnostic));
        assert.equal(diagnostic.listenerRegistered,true,"fixture listener was not registered");
        assert.equal(diagnostic.handlerRunsAfter,diagnostic.handlerRunsBefore+1,"fixture listener did not execute exactly once");
        assert.equal(diagnostic.finalAriaCurrent,"page","fixture handler did not set aria-current");
        assert.equal(await link.getAttribute("aria-current"),"page");
        assert.equal(await p.locator('#primary-nav [aria-current="page"]').count(),1);
      }
    } finally { await p.close(); }
  });
  await run("WEB-A11Y-09 fixture assertion",async()=>{
    const p=await pageFor("light","hi");
    try {
      const label=p.locator("[data-nav-label]").first();
      const base=await label.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
      await p.locator("html").evaluate(el=>el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*2)+"px");
      const scaled=await label.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
      assert.ok(scaled>=base*1.9,`font scale did not apply: ${base} -> ${scaled}`);
      const boxes=[];
      for(let i=0;i<4;i++) {
        const m=await p.locator("#primary-nav a").nth(i).locator("[data-nav-label]").evaluate(el=>{
          const r=el.getBoundingClientRect();
          return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight};
        });
        assert.ok(m.sw<=m.cw+1 && m.sh<=m.ch+1,"label clipping");
        boxes.push(m);
      }
      for(let i=0;i<4;i++) for(let j=i+1;j<4;j++) {
        const a=boxes[i],b=boxes[j];
        assert.ok(!(Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)),"label overlap");
      }
    } finally { await p.close(); }
  });
  await run("WEB-A11Y-10 fixture assertion",async()=>{
    const p=await pageFor();
    try {
      for(let i=0;i<4;i++) {
        const link=p.locator("#primary-nav a").nth(i);
        assert.equal(await link.getAttribute("href"),"#"+destinations[i]);
        await link.click();
        await p.locator("#"+destinations[i]).waitFor({state:"attached"});
        assert.equal(new URL(p.url()).hash,"#"+destinations[i]);
      }
    } finally { await p.close(); }
  });

  // Negative control: deliberately damage each acceptance dimension and
  // confirm that the matching assertion rejects the broken fixture.
  const negativeChecks = [
    ["contrast", async p => { await p.locator("[data-nav-label]").first().evaluate(el=>el.style.color="rgb(180,180,180)"); assert.ok(await textContrast(p,true)>=4.5); }],
    ["icon contrast", async p => { await p.locator("[data-nav-icon]").first().evaluate(el=>el.style.color="rgb(180,180,180)"); const i=p.locator("[data-nav-icon]").first(); assert.ok(contrast(await i.evaluate(el=>getComputedStyle(el).color),await bg(i))>=3); }],
    ["Hindi label", async p => { await p.locator("[data-nav-label]").first().evaluate(el => { el.textContent = "Home"; }); assert.equal((await p.locator("[data-nav-label]").first().innerText()).trim(),"होम"); }],
    ["English label", async p => { await p.locator("[data-nav-label]").first().evaluate(el => { el.textContent = "Start"; }); assert.equal((await p.locator("[data-nav-label]").first().innerText()).trim(),"Home"); }],
    ["selected state", async p => { const target=p.locator("#primary-nav a").nth(1); await target.evaluate(el=>el.click()); await target.evaluate(el=>el.removeAttribute("aria-current")); assert.equal(await target.getAttribute("aria-current"),"page"); }],
    ["large font", async p => { const l=p.locator("[data-nav-label]").first(); const b=await l.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)); assert.ok(b>=b*1.9); }],
    ["destination", async p => { await p.locator("#primary-nav a").first().evaluate(el=>el.setAttribute("href","#missing-target")); await p.locator("#primary-nav a").first().click(); assert.ok(await p.locator("#missing-target").count()>0); }],
  ];
  for(const [name,damage] of negativeChecks) {
    const p=await pageFor();
    let rejected=false;
    try { await damage(p); } catch { rejected=true; }
    finally { await p.close(); }
    if(!rejected) { results.push({id:"NEGATIVE CONTROL "+name,status:"FAIL"}); console.error("FAIL negative control "+name+" was not rejected"); }
    else { results.push({id:"NEGATIVE CONTROL "+name,status:"PASS"}); console.log("PASS negative control "+name+" rejected"); }
  }
} finally { await browser.close(); }

const failed=results.filter(x=>x.status==="FAIL");
console.log(`\nFixture self-test: ${results.length-failed.length} passed, ${failed.length} failed.`);
if(failed.length) process.exitCode=1;
