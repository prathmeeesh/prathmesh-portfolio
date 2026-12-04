const {test,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const running=page=>page.locator('[data-testid="code-to-experience"]');

test('experience modes, quality and Quick View preserve access to the professional portfolio',async({page})=>{
 await page.goto('/');await page.locator('.cte-experience-controls summary').click();
 const mode=page.getByRole('combobox',{name:'Experience mode'});
 await expect(mode).toHaveValue('balanced');await mode.selectOption('cinematic');
 await expect(running(page)).toHaveAttribute('data-experience','cinematic');
 await page.getByRole('combobox',{name:'3D rendering quality'}).selectOption('low');
 await expect(page.getByRole('combobox',{name:'3D rendering quality'})).toHaveValue('low');
 await mode.selectOption('quick');await expect(page).toHaveURL(/\/quick$/);
 await expect(page.getByTestId('quick-view')).toBeVisible();await expect(page.locator('canvas')).toHaveCount(0);
 await expect(page.locator('.cte-project h3')).toHaveText(['Folio','ResearchAI','Issue Tracker API','Engineering Observatory']);
 await page.getByRole('link',{name:'Cinematic experience',exact:false}).first().click();await expect(page).toHaveURL(/\/#studio$/);
});

test('reduced motion has no ambient animations or cinematic downloads from initial load',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const requests=[];
 page.on('request',r=>{if(/\/cinematic\/|\/code-to-experience\/studio\/.+\.(webm|mp4)/.test(r.url()))requests.push(r.url())});
 await page.goto('/');await expect(running(page)).toHaveAttribute('data-ambient-running','false');
 await expect(page.getByTestId('living-studio')).toBeHidden();
 await expect(page.getByTestId('ambient-studio')).toBeHidden();await expect(page.getByTestId('cte-world')).toHaveCount(0);
 await page.getByRole('link',{name:'View My Projects'}).click();await expect(page.locator('#work h2')).toBeInViewport();expect(requests).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Quick View is server rendered, canonical and does not load the cinematic runtime',async({page,request})=>{
 const response=await request.get('/quick');expect(response.status()).toBe(200);
 const html=await response.text();expect(html).toContain('Acssel Infotech');expect(html).toContain('ResearchAI');expect(html).toContain('Award pending');
 for(const text of ['Junior Software Developer','Internship Trainee','BSc Information Technology','Technical skills','Next in development','OpsPilot'])expect(html).toContain(text);
 const scriptBodies=[];const filmRequests=[];
 page.on('response',r=>{if(r.request().resourceType()==='script')scriptBodies.push(r.text().catch(()=>''))});
 page.on('request',r=>{if(/\/cinematic\/|workstation\.webp|\/code-to-experience\/studio\//.test(r.url()))filmRequests.push(r.url())});
 await page.goto('/quick');expect(new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).href).toBe('https://prathmesh-portfolio.vercel.app/');
 await expect(page.locator('h1')).toHaveText('Prathmesh Pawar.');await expect(page.locator('canvas')).toHaveCount(0);
 expect((await Promise.all(scriptBodies)).join('\n')).not.toMatch(/cte-director|class SequencePlayer|WebGLRenderer/);
 expect(filmRequests).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(result.violations).toEqual([]);
});

test('ambient activity belongs only to the selected story scene and never advances its progress',async({page})=>{
 await page.goto('/');await expect(running(page)).toHaveAttribute('data-director',/scrolltrigger|fallback/);
 for (let scene=1;scene<=8;scene++) {
  await page.locator('[data-cte-step]').nth(scene).evaluate(el=>window.scrollTo({top:scrollY+el.getBoundingClientRect().top+2,behavior:'instant'}));
  await expect(running(page)).toHaveAttribute('data-ambient-scene',String(scene));
  const activity=page.locator(`.cte-activity[data-scene="${scene}"] i`).first();
  await expect.poll(()=>activity.evaluate(el=>el.getAnimations().filter(a=>a.playState==='running').length)).toBe(1);
  const progress=await running(page).getAttribute('data-progress');
  await page.waitForTimeout(150);
  await expect(running(page)).toHaveAttribute('data-progress',progress);
  expect(await page.locator('.cte-activity i').evaluateAll(els=>els.filter(el=>el.getAnimations().some(a=>a.playState==='running')).length)).toBe(3);
 }
 await page.locator('#work').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
 await expect(running(page)).toHaveAttribute('data-ambient-running','false');
 // Activity layers follow the selected scene (they keep moving through a scroll inside the story), so the check is made
 // once the director has selected the professional content, on its next frame.
 await expect(running(page)).toHaveAttribute('data-ambient-scene','9');
 expect(await page.locator('.cte-activity i').evaluateAll(els=>els.flatMap(el=>el.getAnimations()).length)).toBe(0);
});
