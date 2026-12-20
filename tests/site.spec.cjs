const { test, expect } = require('@playwright/test');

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
  await expect(page.locator('header.top .profile small')).toHaveText('Not signed in');
  await expect(page.locator('header.top .profile b')).toHaveText('Guest student');
  await expect(page.locator('#studentOverviewTitle')).toHaveText('My student information');
  await expect(page.locator('#gradeCaption')).toHaveText('Grade / education level');
  await expect(page.locator('#activityTitle')).toHaveText('Learning activity');
  await expect(page.locator('#lessonsHeading')).toHaveText('My lessons');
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
  await expect(page.locator('header.top .profile small')).toHaveText('حساب ته نه دی ننوتلی');
  await expect(page.locator('header.top .profile b')).toHaveText('مېلمه زده‌کوونکی');
  await expect(page.locator('#studentOverviewTitle')).toHaveText('زما د زده‌کوونکي معلومات');
  await expect(page.locator('#gradeCaption')).toHaveText('ټولګی / تعلیمي درجه');
  await expect(page.locator('#activityTitle')).toHaveText('د زده‌کړې فعالیت');
  await expect(page.locator('#lessonsHeading')).toHaveText('زما درسونه');
  await expect(page.locator('#progressHeading')).toHaveText('زما پرمختګ');
  await expect(page.locator('.stats')).toHaveCount(0);
  await expect(page.locator('.chart')).toHaveCount(0);
  await expect(page.locator('.actions .iconbtn')).toHaveAttribute('aria-label','خبرتیاوې');
  await expect(page).toHaveTitle('فکر | د زده‌کوونکي ډشبورډ');
  await expect(page.locator('.brand small')).toHaveText('زده‌کړه · تمرین · وده');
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

test('lesson screen clearly shows that verified lesson content is not published yet', async ({ page }) => {
  await page.goto('/');
  await page.locator('.bottomnav [data-open-screen="lessons"]').click();
  await expect(page.locator('#lessons')).toHaveClass(/active/);
  await expect(page.locator('#lessonsEmpty')).toContainText('اصلي درسي مواد لا نه دي خپاره شوي');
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

test('placement assessment presents 12 questions, requires an answer, and calculates the level', async ({ page }) => {
  await page.goto('/');
  await page.locator('#placementStart').click();
  await expect(page.locator('#placement')).toHaveClass(/active/);
  await expect(page.locator('#placementStep')).toHaveText('پوښتنه ۱ له ۱۲');
  await expect(page.locator('#placementNext')).toBeDisabled();
  const correctAnswers = [1,0,1,1,1,0,1,1,0,1,0,0];
  for (let i = 0; i < correctAnswers.length; i++) {
    await page.locator('#placementAnswers button').nth(correctAnswers[i]).click();
    await expect(page.locator('#placementNext')).toBeEnabled();
    await page.locator('#placementNext').click();
  }
  await expect(page.locator('#placementOutcome')).toBeVisible();
  await expect(page.locator('#placementLevel')).toHaveText('لوړه منځنۍ کچه (B۲)');
  await expect(page.locator('#placementSummary')).toContainText('۱۲/۱۲');
  await expect(page.locator('#placementBreakdown')).toContainText('ګرامر: ۵/۵');
  await expect(page.locator('#placementRetry')).toBeVisible();
  await page.locator('#placementRetry').click();
  await expect(page.locator('#placementStep')).toHaveText('پوښتنه ۱ له ۱۲');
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
  await expect(page.locator('#placementStep')).toHaveText('پوښتنه ۱ له ۱۲');
  await expect(page.locator('#placementQuestion')).toHaveText('سمه جمله وټاکه.');
});


test('personalized learning plan is available and requires a signed-in saved assessment', async ({ page }) => {
  await page.goto('/');
  await page.locator('#openPlan').click();
  await expect(page.locator('#learningPlan')).toHaveClass(/active/);
  await expect(page.locator('#generatePlan')).toBeVisible();
  await page.locator('#generatePlan').click();
  await expect(page.locator('#planStatus')).toContainText('خپل حساب ته ننوځه');
});
