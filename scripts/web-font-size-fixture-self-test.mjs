import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("./web-a11y-fixture.html", import.meta.url), "utf8");
const browser = await chromium.launch({ headless: true });
const results = [];
async function run(name, fn) {
  try { await fn(); results.push({name,status:"PASS"}); console.log("PASS "+name); }
  catch(error) { results.push({name,status:"FAIL",error:String(error.message||error)}); console.error("FAIL "+name+": "+String(error.message||error)); }
}
async function openFixture() {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  await page.route("**/__font_fixture__", route => route.fulfill({status:200,contentType:"text/html",body:html}));
  await page.goto("http://127.0.0.1:4173/__font_fixture__");
  return page;
}
try {
  await run("FONT-SIZE-01 options",async()=>{
    const page=await openFixture();
    try { assert.deepEqual(await page.locator("#font-size option").evaluateAll(xs=>xs.map(x=>x.value)),["normal","large","largest"]); }
    finally { await page.close(); }
  });
  await run("FONT-SIZE-02 actual rendering order",async()=>{
    const page=await openFixture();
    try {
      const sizes=[];
      for(const value of ["normal","large","largest"]) {
        await page.locator("#font-size").selectOption(value);
        sizes.push(await page.locator("html").evaluate(el=>parseFloat(getComputedStyle(el).fontSize)));
      }
      assert.ok(sizes[0]<sizes[1] && sizes[1]<sizes[2],`sizes did not increase: ${sizes.join(" -> ")}`);
    } finally { await page.close(); }
  });
  await run("FONT-SIZE-03 persistence after reload",async()=>{
    const page=await openFixture();
    try {
      await page.locator("#font-size").selectOption("largest");
      await page.reload();
      assert.equal(await page.locator("#font-size").inputValue(),"largest");
      assert.equal(await page.locator("html").getAttribute("data-font-size"),"largest");
    } finally { await page.close(); }
  });
  await run("FONT-SIZE-04 invalid stored value falls back to Normal",async()=>{
    const page=await openFixture();
    try {
      await page.evaluate(()=>localStorage.setItem("mobile-freedom-font-size","unexpected"));
      await page.reload();
      assert.equal(await page.locator("#font-size").inputValue(),"normal");
      assert.equal(await page.locator("html").getAttribute("data-font-size"),"normal");
    } finally { await page.close(); }
  });
} finally { await browser.close(); }
const failures=results.filter(x=>x.status==="FAIL");
console.log(`\nFont-size fixture: ${results.length-failures.length} passed, ${failures.length} failed.`);
if(failures.length) process.exitCode=1;
