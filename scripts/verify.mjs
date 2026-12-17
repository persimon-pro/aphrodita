import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
for(const mobile of [false,true]) {
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},isMobile:mobile,hasTouch:mobile});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173');
 await page.waitForTimeout(1800);
 assert(await page.locator('h1').isVisible());
 assert(await page.locator('.portrait img').evaluate(i=>i.complete&&i.naturalWidth>0));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
 assert.equal(await page.evaluate(()=>innerWidth),mobile?390:1440);
 await page.screenshot({path:`/tmp/aphrodite-${mobile?'mobile':'desktop'}-hero.png`});
 if(mobile){
   await page.locator('.menu-toggle').click();
   await page.waitForTimeout(600);
   assert(await page.locator('#mobile-menu').evaluate(d=>d.open));
   await page.locator('#mobile-menu a[href="#music"]').click();
   await page.waitForTimeout(1700);
   assert(!(await page.locator('#mobile-menu').evaluate(d=>d.open)));
   assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
 } else await page.locator('#music').scrollIntoViewIfNeeded();
 await page.waitForTimeout(2200);
 assert(await page.locator('#vinyl-scene canvas').count()===1);
 assert(await page.locator('#vinyl-scene').evaluate(e=>e.classList.contains('is-ready')));
 await page.screenshot({path:`/tmp/aphrodite-${mobile?'mobile':'desktop'}-music.png`});
 assert(await page.locator('.platforms a').count()===4);
 await page.locator('.photo-grid button').first().click();
 await page.waitForTimeout(500);
 assert(await page.locator('#photo-dialog').evaluate(d=>d.open));
 assert(await page.locator('#photo-dialog img').evaluate(i=>i.complete&&i.naturalWidth>0));
 await page.keyboard.press('Escape');
 assert(!(await page.locator('#photo-dialog').evaluate(d=>d.open)));
 await page.locator('.motion-toggle').click();
 assert.equal(await page.locator('.motion-toggle').getAttribute('aria-pressed'),'true');
 if(mobile){await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(500);await page.locator('.menu-toggle').click();await page.keyboard.press('Escape');await page.waitForTimeout(400);assert(!(await page.locator('#mobile-menu').evaluate(d=>d.open)));}
 console.log(mobile?'Mobile passed':'Desktop passed');
 await page.close();
}
const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
await page.goto('http://127.0.0.1:4173');
await page.locator('#music').scrollIntoViewIfNeeded();await page.waitForTimeout(700);
assert.equal(await page.locator('#vinyl-scene canvas').count(),0);
assert(await page.locator('.motion-toggle').isHidden());
assert(await page.locator('.hero-video').evaluate(v=>!v.src));
console.log('Reduced motion passed');console.log('JS errors:',errors);assert.equal(errors.length,0);
await browser.close();
