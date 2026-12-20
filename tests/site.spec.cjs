


const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/**', async route => {
    const url = route.request().url();
    let body = '';
    if (url.endsWith('/firebase-app.js')) {
      body = 'export function initializeApp(config){return {config};}';
    } else if (url.endsWith('/firebase-auth.js')) {
      body = `
        const student={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com'};
        export function getAuth(){return {currentUser:student};}
        export function onAuthStateChanged(auth,callback){Promise.resolve().then(()=>callback(student));return ()=>{};}
        export function createUserWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function signInWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function updateProfile(user,profile){Object.assign(user,profile);return Promise.resolve();}
        export function signOut(){return Promise.resolve();}
      `;
    } else if (url.endsWith('/firebase-firestore.js')) {
      body = `
        const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',grade:'',school:'',location:'',preferredLanguage:'ps',profileCompleted:true};
        export function getFirestore(){return {};}
        export function doc(db,...parts){return {path:parts.join('/')};}
        export async function getDoc(){return {exists:()=>true,data:()=>profile};}
        export async function setDoc(){}
        export function serverTimestamp(){return null;}
      `;
    } else return route.continue();
    await route.fulfill({status:200,contentType:'application/javascript',body});
  });
});

test('unauthenticated visitors can see only the account registration and sign-in screen', async ({ page }) => {
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js', async route => {
    const body = `
      export function getAuth(){return {currentUser:null};}
      export function onAuthStateChanged(auth,callback){Promise.resolve().then(()=>callback(null));return ()=>{};}
      export function createUserWithEmailAndPassword(){return Promise.resolve({user:{uid:'new-user',displayName:'New Student',email:'new@example.com'}});}
      export function signInWithEmailAndPassword(){return Promise.resolve({user:{uid:'new-user',displayName:'New Student',email:'new@example.com'}});}
      export function updateProfile(){return Promise.resolve();}
      export function signOut(){return Promise.resolve();}
    `;
    await route.fulfill({status:200,contentType:'application/javascript',body});
  });
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/auth-required/);
  await expect(page.locator('#authBackdrop')).toBeVisible();
  await expect(page.locator('#authForm')).toBeVisible();
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('header.top')).toBeHidden();
  await expect(page.locator('.bottomnav')).toBeHidden();
  await expect(page.locator('.welcome')).toBeHidden();
  await expect(page.locator('#authClose')).toBeHidden();
  await expect(page.locator('#authLang')).toBeVisible();
  await page.locator('#authLang').click();
  await expect(page.locator('#authTitle')).toHaveText('Student account');
  await page.locator('#authMode').click();
  await expect(page.locator('#authSubmit')).toHaveText('Sign in');
  await expect(page.locator('#authBackdrop')).toBeVisible();
});

test('navigation buttons switch all five screens', async ({ page }) => {
  await page.goto('/');
  for (const id of ['lessons','placement','progress','more','home']) {
    await page.locator('[data-open-screen="'+id+'"]').last().click();
    await expect(page.locator('#'+id)).toHaveClass(/active/);
    await expect(page.locator('.bottomnav [data-screen="'+id+'"]')).toHaveClass(/active/);
  }
});

test('language button switches real-data dashboard labels and persists choice', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('header.top .profile small')).toContainText('Signed-in student');
  await expect(page.locator('header.top .profile b')).toHaveText('Test Student');
  await expect(page.locator('#studentOverviewTitle')).toHaveText('My student information');
  await expect(page.locator('#gradeCaption')).toHaveText('Grade / education level');
  await expect(page.locator('#activityTitle')).toHaveText('Learning activity');
  await expect(page.locator('#lessonsHeading')).toHaveText('Your English course');
  await expect(page.locator('#progressHeading')).toHaveText('My progress');
  await expect(page.locator('.stats')).toHaveCount(0);
  await expect(page.locator('.chart')).toHaveCount(0);
  await expect(page.locator('.demo')).toHaveCount(0);
  await expect(page.locator('#welcomeTitle')).toContainText('Welcome,');
  await expect(page.locator('.actions .iconbtn')).toHaveAttribute('aria-label','Notifications');
  await expect(page).toHaveTitle('Fikr | Student Dashboard');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','ps');
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await expect(page.locator('header.top .profile small')).toContainText('ننوتلی زده‌کوونکی');
  await expect(page.locator('header.top .profile b')).toHaveText('Test Student');
  await expect(page.locator('#studentOverviewTitle')).toHaveText('زما د زده‌کوونکي معلومات');
  await expect(page.locator('#gradeCaption')).toHaveText('ټولګی / تعلیمي درجه');
  await expect(page.locator('#activityTitle')).toHaveText('د زده‌کړې فعالیت');
  await expect(page.locator('#lessonsHeading')).toHaveText('ستا د انګلیسي کورس');
  await expect(page.locator('#progressHeading')).toHaveText('زما پرمختګ');
  await expect(page.locator('.stats')).toHaveCount(0);
  await expect(page.locator('.chart')).toHaveCount(0);
  await expect(page.locator('.actions .iconbtn')).toHaveAttribute('aria-label','خبرتیاوې');
  await expect(page).toHaveTitle('فکر | د زده‌کوونکي ډشبورډ');
  await expect(page.locator('.brand small')).toHaveText('زده‌کړه · تمرین · وده');
});

test('signed-in student profile fields load from Firestore and render on dashboard', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/**', async route => {
    const url = route.request().url();
    let body = '';
    if (url.endsWith('/firebase-app.js')) {
      body = 'export function initializeApp(config){return {config};}';
    } else if (url.endsWith('/firebase-auth.js')) {
      body = `
        const student={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com'};
        export function getAuth(){return {currentUser:student};}
        export function onAuthStateChanged(auth,callback){Promise.resolve().then(()=>callback(student));return ()=>{};}
        export function createUserWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function signInWithEmailAndPassword(){return Promise.resolve({user:student});}
        export function updateProfile(user,profile){Object.assign(user,profile);return Promise.resolve();}
        export function signOut(){return Promise.resolve();}
      `;
    } else if (url.endsWith('/firebase-firestore.js')) {
      body = `
        const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',grade:'10',school:'Kandahar Model School',location:'Kandahar, Kandahar',preferredLanguage:'en',profileCompleted:true,placementAssessment:{score:8,total:12,level:'B1',skills:{grammar:{correct:3,total:5},vocabulary:{correct:3,total:4},reading:{correct:2,total:3}}}};
        export function getFirestore(){return {};}
        export function doc(db,...parts){return {path:parts.join('/')};}
        export async function getDoc(){return {exists:()=>true,data:()=>profile};}
        export async function setDoc(){}
        export function serverTimestamp(){return null;}
      `;
    } else {
      return route.continue();
    }
    await route.fulfill({status:200,contentType:'application/javascript',body});
  });
  await page.goto('/');
  await expect(page.locator('#welcomeTitle')).toContainText('Test Student');
  await expect(page.locator('#dashboardGrade')).toHaveText('10');
  await expect(page.locator('#dashboardSchool')).toHaveText('Kandahar Model School');
  await expect(page.locator('#dashboardLocation')).toHaveText('Kandahar, Kandahar');
  await expect(page.locator('#dashboardLanguage')).toHaveText('English');
  await expect(page.locator('#studentOverviewStatus')).toHaveText('حساب فعال دی');
  await expect(page.locator('#progressAssessmentText')).toContainText('B1');
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#alphabetCourse')).toBeHidden();
  await expect(page.locator('#levelCourse')).toBeVisible();
  await expect(page.locator('#lessonsStatus')).toHaveText('B1');
  await expect(page.locator('#courseLessons .course-lesson')).toHaveCount(3);
  expect(pageErrors).toEqual([]);
});

test('all CEFR levels have three bilingual lessons with checked practice', async ({ page }) => {
  await page.goto('/');
  const audit = await page.evaluate(() => {
    const catalog = window.FikrCurriculum;
    return Object.fromEntries(Object.entries(catalog.levels).map(([level, lessons]) => [
      level,
      lessons.length === 3 && lessons.every(lesson =>
        lesson.title?.length === 2 && lesson.goal?.length === 2 &&
        lesson.explain?.length === 2 && lesson.task?.length === 2 &&
        lesson.choices?.length === 2 && lesson.choices[0].length === 3 &&
        lesson.correct >= 0 && lesson.correct < 3
      )
    ]));
  });
  expect(audit).toEqual({'Pre-A1':true,A1:true,A2:true,B1:true,B2:true,C1:true,C2:true});
});

test('B1 learner receives level-specific lessons and unlocks them by passing checks', async ({ page }) => {
  await page.route('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js', async route => route.fulfill({
    status:200,contentType:'application/javascript',
    body:"const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',preferredLanguage:'en',placementAssessment:{level:'B1',score:8,total:12,skills:{grammar:{correct:3,total:4},vocabulary:{correct:3,total:4},reading:{correct:2,total:4}}},courseProgress:{}};export function getFirestore(){return {};}export function doc(db,...parts){return {path:parts.join('/')}}export async function getDoc(){return {exists:()=>true,data:()=>profile}}export async function setDoc(){}export function serverTimestamp(){return null;}"
  }));
  await page.goto('/');
  await page.locator('#lang').click();
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#alphabetCourse')).toBeHidden();
  await expect(page.locator('#levelCourse')).toBeVisible();
  await expect(page.locator('#lessonsStatus')).toHaveText('B1');
  await expect(page.locator('#courseLessons .course-lesson')).toHaveCount(3);
  await expect(page.locator('#courseLessonView h3')).toContainText('Narrative tenses');
  await expect(page.locator('#courseLessonView')).toContainText('Past continuous');
  await page.locator('#courseLessonView .course-option').nth(1).click();
  await expect(page.locator('#courseFeedback')).toContainText('Not quite');
  await page.locator('#courseLessonView .primary').click();
  await page.locator('#courseLessonView .course-option').nth(0).click();
  await expect(page.locator('#courseLessonView')).toContainText('Correct');
  await page.locator('#courseLessonView .course-done').click();
  await expect(page.locator('#courseProgressText')).toContainText('1 of 3');
  await expect(page.locator('#courseLessons .course-lesson').nth(1)).toBeEnabled();
  await expect(page.locator('#courseLessons .course-lesson').nth(2)).toBeDisabled();
});

test('dashboard and progress contain no fictional student metrics', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.stats')).toHaveCount(0);
  await expect(page.locator('.chart')).toHaveCount(0);
  await expect(page.locator('#dashboardGrade')).toHaveText('—');
  await expect(page.locator('#dashboardSchool')).toHaveText('—');
  await expect(page.locator('#dashboardLocation')).toHaveText('—');
  await expect(page.locator('#progressAssessmentText')).toContainText('تر اوسه');
  const dashboardText = await page.locator('#home').innerText();
  expect(dashboardText).not.toMatch(/۷۰٪|۲\.۸|۵ ورځې|۹۰٪|۸۵٪|نمونې راپور|د نمونې نېټې/);
});

test('Pre-A1 alphabet course displays all 26 letters and letter details', async ({ page }) => {
 await page.route('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js', async route => route.fulfill({status:200,contentType:'application/javascript',body:`const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',preferredLanguage:'ps',placementAssessment:{level:'Pre-A1',score:1,total:12,skills:{grammar:{correct:1,total:4},vocabulary:{correct:0,total:4},reading:{correct:0,total:4}}}};export function getFirestore(){return {};}export function doc(db,...parts){return {path:parts.join('/')};}export async function getDoc(){return {exists:()=>true,data:()=>profile};}export async function setDoc(){}export function serverTimestamp(){return null;}`}));
 await page.goto('/');
 await page.locator('.bottomnav [data-open-screen="lessons"]').click();
 await expect(page.locator('#alphabetCourse')).toBeVisible();
 await expect(page.locator('#lessons')).toHaveClass(/active/);
 await expect(page.locator('#alphabetGrid button')).toHaveCount(26);
 await expect(page.locator('#letterPair')).toHaveText('A a');
 await expect(page.locator('#letterExample')).toContainText('Apple');
 await page.locator('#alphabetGrid button').nth(1).click();
 await expect(page.locator('#letterPair')).toHaveText('B b');
 await expect(page.locator('#letterExample')).toContainText('Ball');
 await page.locator('#markLetterLearned').click();
 await expect(page.locator('#alphabetProgressText')).toContainText('۱ له ۲۶');
 await expect(page.locator('#alphabetSaveStatus')).toContainText('پرمختګ دې خوندي شو');
});
test('Pre-A1 alphabet course is translated into English', async ({ page }) => {
 await page.route('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js', async route => route.fulfill({status:200,contentType:'application/javascript',body:`const profile={uid:'test-student-uid',displayName:'Test Student',email:'student@example.com',preferredLanguage:'en',placementAssessment:{level:'Pre-A1',score:1,total:12,skills:{grammar:{correct:1,total:4},vocabulary:{correct:0,total:4},reading:{correct:0,total:4}}}};export function getFirestore(){return {};}export function doc(db,...parts){return {path:parts.join('/')};}export async function getDoc(){return {exists:()=>true,data:()=>profile};}export async function setDoc(){}export function serverTimestamp(){return null;}`}));
 await page.goto('/');
 await page.locator('.bottomnav [data-open-screen="lessons"]').click();
 await expect(page.locator('#alphabetCourse')).toBeVisible();
 await page.locator('#lang').click();
 await page.locator('.bottomnav [data-open-screen="lessons"]').click();
 await expect(page.locator('#lessonsHeading')).toHaveText('Pre-A1 English course: Alphabet');
 await expect(page.locator('#alphabetIntro')).toContainText('do not know the English alphabet');
 await expect(page.locator('#letterNameLabel')).toHaveText('Letter name:');
 await expect(page.locator('#letterSound')).toContainText('/æ/');
 await expect(page.locator('#markLetterLearned')).toHaveText('I learned this letter');
});

test('sample three-question quiz has been completely removed', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#exams')).toHaveCount(0);
  await expect(page.locator('#quiz-step')).toHaveCount(0);
  await expect(page.locator('#quiz-score')).toHaveCount(0);
  await expect(page.locator('#answers')).toHaveCount(0);
  await expect(page.locator('.bottomnav [data-screen="exams"]')).toHaveCount(0);
  await expect(page.locator('.bottomnav [data-screen="placement"]')).toContainText('د کچې ازموینه');
  await page.locator('.bottomnav [data-open-screen="placement"]').click();
  await expect(page.locator('#placement')).toHaveClass(/active/);
});

test('personal learning plan CTA is translated into English', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lang').click();
  await expect(page.locator('#planCtaTitle')).toHaveText('My personal learning plan');
  await expect(page.locator('#planCtaText')).toContainText('seven-day plan');
  await expect(page.locator('#openPlan')).toHaveText('View my plan');
  await page.locator('#openPlan').click();
  await expect(page.locator('#planHeading')).toHaveText('My personal learning plan');
  await expect(page.locator('#planIntro')).toContainText('placement level');
  await expect(page.locator('#generatePlan')).toHaveText('Generate my seven-day plan');
  await page.locator('#lang').click();
  await expect(page.locator('#planCtaTitle')).toHaveText('زما شخصي زده‌کړیز پلان');
  await expect(page.locator('#openPlan')).toHaveText('پلان وګوره');
});

test('adaptive diagnostic changes difficulty and finishes with skill estimates', async ({ page }) => {
  await page.goto('/');
  await page.locator('#placementStart').click();
  await expect(page.locator('#placement')).toHaveClass(/active/);
  await expect(page.locator('#placementStep')).toContainText('تطبيقي پوښتنه ۱');
  await expect(page.locator('#placementNext')).toBeDisabled();
  for (let i = 0; i < 12; i++) {
    await expect(page.locator('#placementAnswers button')).toHaveCount(3);
    await page.locator('#placementAnswers button').nth(i % 3).click();
    await expect(page.locator('#placementNext')).toBeEnabled();
    await page.locator('#placementNext').click();
  }
  await expect(page.locator('#placementOutcome')).toBeVisible();
  await expect(page.locator('#placementLevel')).toContainText('اټکلي کچه');
  await expect(page.locator('#placementSummary')).toContainText('/۱۲');
  await expect(page.locator('#placementBreakdown')).toContainText('ګرامر:');
  await expect(page.locator('#placementBreakdown')).toContainText('لغتونه:');
  await expect(page.locator('#placementBreakdown')).toContainText('لوستل:');
  await expect(page.locator('#placementBreakdown')).toContainText('اورېدل');
  await expect(page.locator('#placementRetry')).toBeVisible();
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#lessonsStatus')).toHaveText('Pre-A1');
  await expect(page.locator('#alphabetCourse')).toBeVisible();
  await expect(page.locator('#levelCourse')).toBeHidden();
  await page.locator('.bottomnav [data-open-screen="placement"]').click();
  await page.locator('#placementRetry').click();
  await expect(page.locator('#placementStep')).toContainText('تطبيقي پوښتنه ۱');
  await expect(page.locator('#placementNext')).toBeDisabled();
});

test('placement assessment interface switches to English and back', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lang').click();
  await page.locator('#placementStart').click();
  await expect(page.locator('#placementHeading')).toHaveText('English placement assessment');
  await expect(page.locator('#placementStep')).toHaveText('Question 1 of 12');
  await expect(page.locator('#placementQuestion')).toHaveText('Choose the correct sentence.');
  await page.locator('#lang').click();
  await expect(page.locator('#placementHeading')).toHaveText('د انګلیسي کچې ازموینه');
  await expect(page.locator('#placementStep')).toHaveText('تطبيقي پوښتنه ۱ · تر ۱۲ پورې');
  await expect(page.locator('#placementQuestion')).toHaveText('سمه جمله وټاکه.');
});


test('personalized learning plan is available and requires a signed-in saved assessment', async ({ page }) => {
  await page.goto('/');
  await page.locator('#openPlan').click();
  await expect(page.locator('#learningPlan')).toHaveClass(/active/);
  await expect(page.locator('#generatePlan')).toBeVisible();
  await page.locator('#generatePlan').click();
  await expect(page.locator('#planStatus')).toContainText('د کچې ازموینې پایله ونه موندل شوه');
});


test('main interface starts without uncaught JavaScript errors and gates lessons until placement', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.locator('#lang').click();
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#alphabetCourse')).toBeHidden();
  await expect(page.locator('#courseGate')).toBeVisible();
  await expect(page.locator('#courseGate')).toContainText('Complete the English placement assessment first');
  expect(pageErrors).toEqual([]);
});

test('notification control is clearly disabled until notifications are implemented', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.actions .iconbtn')).toBeDisabled();
});

test('mobile app shell scrolls content while tab bar stays stationary', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const nav=page.locator('.bottomnav');
  const main=page.locator('main');
  await expect(nav).toBeVisible();
  const before=await nav.boundingBox();
  expect(await main.evaluate(el=>getComputedStyle(el).overflowY)).toBe('auto');
  expect(await nav.evaluate(el=>getComputedStyle(el).position)).toBe('relative');
  await main.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const after=await nav.boundingBox();
  expect(Math.abs(after.y-before.y)).toBeLessThan(1);
  expect(after.height).toBe(before.height);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight)).toBeTruthy();
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  const next=await nav.boundingBox();
  expect(Math.abs(next.y-before.y)).toBeLessThan(1);
});

test('welcome banner keeps the same size across all mobile screens', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const banner=page.locator('.welcome');
  const screens=['home','lessons','placement','progress','more'];
  let expected;
  for(const screen of screens){
    await page.locator('.bottomnav [data-open-screen="'+screen+'"]').click();
    if(screen==='home'){
      expected=await banner.boundingBox();
    }else{
      const current=await banner.boundingBox();
      expect(current).not.toBeNull();
      expect(Math.abs(current.height-expected.height)).toBeLessThan(1);
      expect(Math.abs(current.width-expected.width)).toBeLessThan(1);
    }
  }
});
