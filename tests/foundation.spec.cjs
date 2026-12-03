const {test,expect}=require('@playwright/test');
test('live reduced motion releases films and can restore playback without changing chapter position',async({page})=>{
 await page.goto('/');const site=page.getByTestId('code-to-experience');await expect(site).toHaveAttribute('data-director',/scrolltrigger|fallback/);
 await page.locator('#build').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
 await expect(page.getByTestId('cte-sequence')).toHaveAttribute('data-frame',/\d+/,{timeout:20000});
 await page.emulateMedia({reducedMotion:'reduce'});await expect(site).toHaveAttribute('data-films','off-reduced-motion');
 await expect(site).toHaveAttribute('data-ambient-running','false');await expect(page.getByTestId('cte-world')).toHaveCount(0);
 await expect(page.getByTestId('cte-sequence')).not.toHaveAttribute('data-frame',/\d+/);
 await page.emulateMedia({reducedMotion:'no-preference'});await expect(site).toHaveAttribute('data-films','on');
 await expect(page.getByTestId('cte-sequence')).toHaveAttribute('data-frame',/\d+/,{timeout:20000});
 expect(await page.locator('#build').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1.1);
});
// The idle invariant is about the scroll-driven base film and story progress. The V4 ambient layer is a separate canvas
// with its own time-based drawing, so its draws are counted separately: alive while motion runs, zero once paused.
for (const mode of ['balanced','cinematic']) test(`${mode}: settled film idle leaves base-film draws, progress events and scroll position unchanged for 1500 ms`,async({page})=>{
 await page.addInitScript(()=>{window.__draws=0;window.__ambient=0;window.__progressEvents=0;const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.classList?.contains('cte-sequence'))window.__draws++;else if(this.canvas.classList?.contains('cte-ambient-light'))window.__ambient++;return draw.apply(this,args)};window.addEventListener('cte:progress',()=>window.__progressEvents++)});
 await page.goto('/#build');const film=page.getByTestId('cte-sequence');await expect(film).toHaveAttribute('data-frame',/\d+/,{timeout:20000});
 await expect(page.getByTestId('code-to-experience')).toHaveAttribute('data-director',/scrolltrigger|fallback/);
 if(mode==='cinematic'){await page.locator('.cte-experience-controls summary').click();await page.getByRole('combobox',{name:'Experience mode'}).selectOption('cinematic');await page.locator('.cte-experience-controls summary').click()}
 await page.waitForTimeout(500); // Let the bounded neighbouring decode window settle before measuring idle.
 // Frames the engine itself produced in the same window: the ambient layer is judged against them, not a fixed count.
 const idle=()=>page.evaluate(async()=>{const draws=window.__draws,ambient=window.__ambient,events=window.__progressEvents,y=scrollY;let frames=0,on=true;const tick=()=>{if(on){frames++;requestAnimationFrame(tick)}};requestAnimationFrame(tick);await new Promise(r=>setTimeout(r,1500));on=false;return {draws:window.__draws-draws,progressEvents:window.__progressEvents-events,scrollMoved:Math.abs(scrollY-y),ambient:window.__ambient-ambient,frames,tier:document.querySelector('[data-testid=code-to-experience]').dataset.ambientTier}});
 const result=await idle();
 console.log(`idle ${mode}: ${JSON.stringify(result)}`);
 expect({draws:result.draws,progressEvents:result.progressEvents,scrollMoved:result.scrollMoved}).toEqual({draws:0,progressEvents:0,scrollMoved:0});
 // The scene keeps living while the visitor reads: the light layer draws at 24 fps (15 fps at the reduced tier), i.e.
 // on 40% (25%) of a 60 Hz display's frames, so it must keep up with at least a fifth of the frames produced.
 expect(result.ambient).toBeGreaterThanOrEqual(Math.max(1,Math.floor(result.frames*0.2)));
 await page.getByRole('button',{name:'Pause Motion'}).click();
 await page.waitForTimeout(400);
 const paused=await idle();
 expect({draws:paused.draws,progressEvents:paused.progressEvents,scrollMoved:paused.scrollMoved,ambient:paused.ambient}).toEqual({draws:0,progressEvents:0,scrollMoved:0,ambient:0});
});
test('ambient presentation can be disabled independently while the cinematic director continues working',async({page})=>{
 await page.goto('/');await page.locator('.cte-experience-controls summary').click();await page.getByRole('checkbox',{name:'Living studio & ambient effects'}).uncheck();
 await expect(page.getByTestId('code-to-experience')).toHaveAttribute('data-ambient-running','false');
 await page.locator('.cte-experience-controls summary').click();await page.getByRole('link',{name:'Explore the Journey',exact:true}).click();
 await expect(page).toHaveURL(/#source$/);await expect(page.getByTestId('code-to-experience')).toHaveAttribute('data-ambient-enabled','false');
});
test('production laboratory is inaccessible and Quick View aliases keep the canonical homepage',async({request})=>{
 const lab=await request.get('/scene-lab');expect(lab.status()).toBe(404);expect(await lab.text()).not.toContain('Cinematic environment bench');
 for(const route of ['/quick','/quick-view']){const response=await request.get(route);expect(response.ok()).toBe(true);expect(await response.text()).toContain('Award pending formal confirmation')}
 const sitemap=await request.get('/sitemap.xml');expect(await sitemap.text()).not.toContain('scene-lab');
});
