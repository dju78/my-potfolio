const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

(async () => {
  const out = path.resolve('audit-results');
  fs.mkdirSync(out, { recursive: true });
  const server = spawn('npm', ['run', 'start', '--', '--port=8080'], {stdio:'inherit', detached:true});
  let browser;
  const base = 'http://localhost:8080';
  const reports = [];
  try {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(base)).ok) break; } catch {}
      await new Promise(r => setTimeout(r, 500));
    }
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    // Test the real built navigation, including legacy pages.
    for (const width of [320,375,768,1280]) {
      await page.setViewportSize({width,height:900});
      for (const route of ['/', '/awards/', '/experience/', '/projects/', '/policy-contributions/']) {
        console.log('Checking', route, 'at', width, 'px');
        await page.goto(base+route,{waitUntil:'domcontentloaded'});
        await page.locator('#main-content').waitFor();
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')), '#main-content', route+' first keyboard target');
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content',route+' skip focus');
        if(width <= 860){
          const toggle=page.locator('#navToggle');
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          const menuBelowHeader = await page.locator('#navMenu').evaluate(el => el.getBoundingClientRect().top >= document.getElementById('navbar').getBoundingClientRect().bottom - 1);
          assert.ok(menuBelowHeader,route+' menu must not overlap its header at '+width);
          const research=page.locator('[data-dropdown="research"]');
          if(await research.count()){
            await research.click();
            assert.equal(await research.getAttribute('aria-expanded'),'true');
            await toggle.click();
            assert.equal(await research.getAttribute('aria-expanded'),'false');
          } else await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          assert.equal(await page.locator('#navMenu').evaluate(el=>getComputedStyle(el).visibility),'hidden');
        }
        assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');
        const overflow = await page.evaluate(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth, elements:[...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect();return r.right>innerWidth+1 && getComputedStyle(el).position!=='fixed' && !el.closest('.nav-menu:not(.active)');}).slice(0,12).map(el=>({tag:el.tagName,cls:typeof el.className==='string'?el.className:'svg',right:Math.round(el.getBoundingClientRect().right)}))}));
        assert.ok(overflow.scroll<=overflow.width+1,route+' horizontal overflow at '+width+': '+JSON.stringify(overflow));
        if(route==='/' && [375,1280].includes(width)){
          await page.screenshot({path:path.join(out,'home-'+width+'.png'),fullPage:true,animations:'disabled'});
          await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
          const audit=await page.evaluate(async()=>await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
          reports.push({route,width,violations:audit.violations,incomplete:audit.incomplete});
        }
      }
    }
    console.log('Browser navigation, keyboard, motion and viewport checks passed.');
  } finally {
    fs.writeFileSync(path.join(out,'axe-report.json'),JSON.stringify(reports,null,2));
    if(browser) await browser.close();
    try { process.kill(-server.pid, 'SIGTERM'); } catch {}
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
