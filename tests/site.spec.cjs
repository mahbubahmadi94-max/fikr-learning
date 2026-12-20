const { test, expect } = require('@playwright/test');

test('navigation buttons switch all five screens', async ({ page }) => {
  await page.goto('/');
  for (const id of ['lessons','exams','progress','more','home']) {
    await page.locator('[data-open-screen="'+id+'"]').last().click();
    await expect(page.locator('#'+id)).toHaveClass(/active/);
    await expect(page.locator('.bottomnav [data-screen="'+id+'"]')).toHaveClass(/active/);
  }
});

test('language button switches interface direction and persists choice', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('header.top .profile small')).toHaveText('Not signed in');
  await expect(page.locator('header.top .profile b')).toHaveText('Guest student');
  await expect(page.locator('.stats > .stat:nth-child(3) strong')).toHaveText('5 days');
  await expect(page.locator('.actions .iconbtn')).toHaveAttribute('aria-label','Notifications');
  const englishVisibleText = await page.locator('body').innerText();
  expect(englishVisibleText).not.toMatch(/[\u0600-\u06FF]/);
  await expect(page).toHaveTitle('Fikr | Student Dashboard');
  await expect(page.locator('header.top .profile b')).toHaveText('Guest student');
  await expect(page.locator('.stats > .stat:nth-child(3) strong')).toHaveText('5 days');
  await expect(page.locator('#home h2').first()).toHaveText('Today’s lesson');
  await expect(page.locator('.stats > .stat:nth-child(1) span:not(.ico)')).toHaveText('English progress');
  await expect(page.locator('.stats > .stat:nth-child(2) span:not(.ico)')).toHaveText('Hours this week');
  await expect(page.locator('.stats > .stat:nth-child(4) span:not(.ico)')).toHaveText('Badges earned');
  await expect(page.locator('.lesson h3')).toHaveText('Daily conversations');
  await expect(page.locator('.shell > .notice')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang','ps');
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await expect(page.locator('header.top .profile small')).toHaveText('حساب ته نه دی ننوتلی');
  await expect(page.locator('header.top .profile b')).toHaveText('مېلمه زده‌کوونکی');
  await expect(page.locator('.stats > .stat:nth-child(3) strong')).toHaveText('۵ ورځې');
  await expect(page.locator('.actions .iconbtn')).toHaveAttribute('aria-label','خبرتیاوې');
  await expect(page).toHaveTitle('فکر | د زده‌کوونکي ډشبورډ');
  await expect(page.locator('.brand small')).toHaveText('زده‌کړه · تمرین · وده');
  await expect(page.locator('.lesson h3')).toHaveText('ورځنۍ خبرې اترې');
  await expect(page.locator('.stats > .stat:nth-child(1) span:not(.ico)')).toHaveText('د انګلیسي پرمختګ');
  await expect(page.locator('.stats > .stat:nth-child(2) span:not(.ico)')).toHaveText('د دې اوونۍ ساعتونه');
  await expect(page.locator('.stats > .stat:nth-child(4) span:not(.ico)')).toHaveText('ترلاسه شوې نښانې');
  await expect(page.locator('#home .topic b').nth(0)).toHaveText('حروف اضافه (Prepositions)');
  await expect(page.locator('#home .topic b').nth(1)).toHaveText('تېر زمان (Past tense)');
  await expect(page.locator('#home .topic b').nth(2)).toHaveText('لغتونه (Vocabulary)');
  await expect(page.locator('#home .topic b').nth(3)).toHaveText('لوستل (Reading)');
  await expect(page.locator('.shell > .notice')).toHaveCount(0);
  await expect(page.locator('#home .subject b').nth(5)).toHaveText('حروف اضافه (Prepositions)');
  await expect(page.locator('#home .subject b').nth(6)).toHaveText('تېر زمان (Past tense)');
  await page.locator('.bottomnav [data-open-screen="progress"]').click();
  await expect(page.locator('#progress p:last-child')).toContainText('حروف اضافه (Prepositions)');
  await expect(page.locator('#progress p:last-child')).toContainText('تېر زمان (Past tense)');
  await page.locator('.bottomnav [data-open-screen="home"]').click();
  await expect(page.locator('header.top .profile b')).toHaveText('مېلمه زده‌کوونکی');
  await expect(page.locator('.stats > .stat:nth-child(3) strong')).toHaveText('۵ ورځې');
});

test('quiz completes three questions and retry starts only on request', async ({ page }) => {
  await page.goto('/');
  await page.locator('#lang').click();
  await page.locator('.bottomnav [data-open-screen="exams"]').click();
  await page.locator('#answers button').nth(1).click();
  await page.locator('#next').click();
  await page.locator('#answers button').nth(1).click();
  await page.locator('#next').click();
  await page.locator('#answers button').nth(0).click();
  await expect(page.locator('#again')).toBeVisible();
  await expect(page.locator('#quiz-score')).toHaveText('Score: 3');
  await expect(page.locator('#quiz-step')).toHaveText('Question 3 of 3');
  await page.waitForTimeout(500);
  await expect(page.locator('#quiz-step')).toHaveText('Question 3 of 3');
  await page.locator('#again').click();
  await expect(page.locator('#quiz-step')).toHaveText('Question 1 of 3');
  await expect(page.locator('#quiz-score')).toHaveText('Score: 0');
});

test('quiz prompt and answers translate when language changes mid-question', async ({ page }) => {
  await page.goto('/');
  await page.locator('.bottomnav [data-open-screen="exams"]').click();
  await page.locator('#lang').click();
  await expect(page.locator('#q')).toHaveText('Choose the correct sentence:');
  await page.locator('#lang').click();
  await expect(page.locator('#q')).toHaveText('سمه جمله وټاکه:');
  await expect(page.locator('#quiz-score')).toContainText('نمرې');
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
