const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/**', async route => {
    const url=route.request().url();
    let body='';
    if(url.endsWith('/firebase-app.js')){
      body='export function initializeApp(config){return {config};}';
    }else if(url.endsWith('/firebase-auth.js')){
      body=`
        const student={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com'};
        export function getAuth(){return {currentUser:student};}
        export function onAuthStateChanged(auth,callback){Promise.resolve().then(()=>callback(student));return ()=>{};}
        export function createUserWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function signInWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function updateProfile(user,profile){Object.assign(user,profile);return Promise.resolve();}
        export function signOut(){return Promise.resolve();}
      `;
    }else if(url.endsWith('/firebase-firestore.js')){
      body=`
        const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',grade:'10',school:'Kandahar Model School',location:'Kandahar',preferredLanguage:'ps',profileCompleted:true,placementAssessment:{level:'B1',score:8,total:12},learningPlan:{days:[1,2,3,4,5,6,7]},courseProgress:{B1:{completed:['lesson-0']}}};
        export function getFirestore(){return {};}
        export function doc(db,...parts){return {path:parts.join('/')};}
        export async function getDoc(){return {exists:()=>true,data:()=>profile};}
        export async function setDoc(){}
        export function serverTimestamp(){return null;}
      `;
    }else return route.continue();
    await route.fulfill({status:200,contentType:'application/javascript',body});
  });
});

test('unauthenticated visitors see only account registration and sign-in',async({page})=>{
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js',async route=>route.fulfill({
    status:200,contentType:'application/javascript',
    body:`
      export function getAuth(){return {currentUser:null};}
      export function onAuthStateChanged(auth,callback){Promise.resolve().then(()=>callback(null));return ()=>{};}
      export function createUserWithEmailAndPassword(){return Promise.resolve({user:{uid:'new-user',displayName:'New Student',email:'new@example.com'}});}
      export function signInWithEmailAndPassword(){return Promise.resolve({user:{uid:'new-user',displayName:'New Student',email:'new@example.com'}});}
      export function updateProfile(){return Promise.resolve();}
      export function signOut(){return Promise.resolve();}
    `
  }));
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/auth-required/);
  await expect(page.locator('#authBackdrop')).toBeVisible();
  await expect(page.locator('#authForm')).toBeVisible();
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('.bottomnav')).toBeHidden();
  await page.locator('#authLang').click();
  await expect(page.locator('#authTitle')).toHaveText('Student account');
});

test('navigation contains only home, lessons, progress and more',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.bottomnav button')).toHaveCount(4);
  for(const id of ['lessons','progress','more','home']){
    await page.locator('.bottomnav [data-open-screen="'+id+'"]').click();
    await expect(page.locator('#'+id)).toHaveClass(/active/);
    await expect(page.locator('.bottomnav [data-screen="'+id+'"]')).toHaveClass(/active/);
  }
  await expect(page.locator('#placement')).toHaveCount(0);
  await expect(page.locator('#learningPlan')).toHaveCount(0);
});

test('legacy diagnostic and weekly plan records are ignored',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#placementStart')).toHaveCount(0);
  await expect(page.locator('#openPlan')).toHaveCount(0);
  await expect(page.locator('#generatePlan')).toHaveCount(0);
  await expect(page.locator('#placement')).toHaveCount(0);
  await expect(page.locator('#learningPlan')).toHaveCount(0);
  await expect(page.locator('#alphabetCourse')).toHaveCount(0);
  await expect(page.locator('.bottomnav')).not.toContainText('کچې ازموینه');
  await expect(page.locator('#lessonsStatus')).toContainText('۴۸ درسونه');
  await expect(page.locator('#courseLessons .course-lesson')).toHaveCount(48);
});

test('the curriculum contains 48 complete lessons in a 12-week course',async({page})=>{
  await page.goto('/');
  const audit=await page.evaluate(()=>{
    const c=window.FikrCurriculum;
    const required=['objective','vocabulary','explanation','dialogue','listening','reading','speaking','homework'];
    return {weeks:c.durationWeeks,sessions:c.sessions,count:c.lessons.length,ids:c.lessons.map(x=>x.id),complete:c.lessons.every(x=>required.every(k=>typeof x[k]==='string'&&x[k].trim().length>0)),answerKeysExcluded:c.lessons.every(x=>!('assessment' in x)&&!('teacherNotes' in x))};
  });
  expect(audit.weeks).toBe(12);
  expect(audit.sessions).toBe(48);
  expect(audit.count).toBe(48);
  expect(audit.ids).toEqual(Array.from({length:48},(_,i)=>i+1));
  expect(audit.complete).toBeTruthy();
  expect(audit.answerKeysExcluded).toBeTruthy();
});

test('student sees lesson material without exposed teacher answer keys',async({page})=>{
  await page.goto('/');
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#courseLessonView h3')).toContainText('الفبا او لیکدود');
  await expect(page.locator('#courseLessonView')).toContainText('۲۶ غټ او کوچني توري');
  await expect(page.locator('#courseLessonView')).toContainText('What is your name?');
  await expect(page.locator('#courseLessonView details')).toHaveCount(0);
  await expect(page.locator('#courseLessonView')).toContainText('د زده‌کړې کتنه');
  await expect(page.locator('#courseLessonView')).not.toContainText('د استاد ځواب‌کیلي');
});

test('lessons unlock sequentially after the learner marks the previous lesson complete',async({page})=>{
  await page.goto('/');
  await page.locator('#lang').click();
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  const lessons=page.locator('#courseLessons .course-lesson');
  await expect(lessons).toHaveCount(48);
  await expect(lessons.nth(0)).toBeEnabled();
  await expect(lessons.nth(1)).toBeDisabled();
  await page.locator('#courseLessonView .course-done').click();
  await expect(lessons.nth(1)).toBeEnabled();
  await expect(lessons.nth(2)).toBeDisabled();
  await expect(page.locator('#courseProgressText')).toContainText('1 of 48');
});

test('saved Beginner 1 progress is shown and old level progress is not counted',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#progressCourseText')).toContainText('له ۴۸ څخه ۰');
  await expect(page.locator('#progressCourseBar')).toHaveAttribute('style',/width:\s*0%/);
});

test('language switch translates the main interface and keeps course content usable',async({page})=>{
  await page.goto('/');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('#studentOverviewTitle')).toHaveText('My student information');
  await expect(page.locator('#lessonsHeading')).toHaveText('English Course 1: Beginner 1');
  await expect(page.locator('.bottomnav button')).toHaveCount(4);
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#courseLessonView')).toContainText('What is your name?');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','ps');
});

test('no uncaught JavaScript errors and no obsolete assessment scripts',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#lessons')).toBeVisible();
  expect(errors).toEqual([]);
  const legacy=await page.evaluate(()=>({diagnostic:typeof window.FikrDiagnostic,course:typeof window.FikrCourseUI,curriculum:window.FikrCurriculum.lessons.length}));
  expect(legacy).toEqual({diagnostic:'undefined',course:'object',curriculum:48});
});

test('notification control remains disabled until implemented',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.actions .iconbtn')).toBeDisabled();
});

test('mobile app shell scrolls content while four-item navigation stays stationary',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const nav=page.locator('.bottomnav'),main=page.locator('main');
  await expect(nav).toBeVisible();
  const before=await nav.boundingBox();
  expect(await main.evaluate(el=>getComputedStyle(el).overflowY)).toBe('auto');
  expect(await nav.evaluate(el=>getComputedStyle(el).position)).toBe('relative');
  await main.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const after=await nav.boundingBox();
  expect(Math.abs(after.y-before.y)).toBeLessThan(1);
  expect(after.height).toBe(before.height);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight)).toBeTruthy();
});

test('welcome banner keeps the same size across all remaining screens',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const banner=page.locator('.welcome'),screens=['home','lessons','progress','more'];
  let expected;
  for(const screen of screens){
    await page.locator('.bottomnav [data-open-screen="'+screen+'"]').click();
    const current=await banner.boundingBox();
    if(!expected)expected=current;
    else{
      expect(Math.abs(current.height-expected.height)).toBeLessThan(1);
      expect(Math.abs(current.width-expected.width)).toBeLessThan(1);
    }
  }
});
