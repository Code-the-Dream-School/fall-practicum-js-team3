import { test, expect, type Page } from '@playwright/test';
import { fakeProjectsAnswer } from './browser-helpers';

// Values used by many tests, so they are easy to change in one place
const TEST_NAME = 'Test User';
const TEST_PASSWORD = 'password123';
const GREETING = `Hello, ${TEST_NAME}`;

// A new email for every call, so tests never depend on each other
function uniqueEmail() {
  return `user-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

test.describe('Protected pages (browser, mock backend)', () => {
  test('a visitor who is not logged in sees the landing page at /', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Big ideas start with simple shapes.' }),
    ).toBeVisible();
  });

  test('a visitor who is not logged in is sent from /projects to the login page', async ({ page }) => {
    await page.goto('/projects');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  });
});

test.describe('Registration (browser, mock backend)', () => {
  test('a visitor can create an account and is sent to the login page', async ({ page }) => {
    await page.goto('/register');

    await page.getByLabel('Name').fill(TEST_NAME);
    await page.getByLabel('Email').fill(uniqueEmail());
    await page.getByLabel('Password').fill(TEST_PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('status')).toHaveText('Account created. Please sign in.');
  });

  test('registering with an email that already exists shows an error', async ({ page }) => {
    const email = uniqueEmail();

    // First registration: succeeds and lands on the login page
    await page.goto('/register');
    await page.getByLabel('Name').fill(TEST_NAME);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(TEST_PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Back to the register page by clicking the link (no reload, the fake accounts live in memory)
    await page.getByRole('main').getByRole('link', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/register$/);

    // Second registration with the same email
    await page.getByLabel('Name').fill('Another User');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(TEST_PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('This email is already registered.')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });
});

test.describe('Login and logout (browser, mock backend)', () => {
  // The fake accounts live in memory and start empty on every page load,
  // so each test creates its own account first and then works on the login page.
  async function registerAccount(page: Page, name: string, email: string, password: string) {
    await page.goto('/register');
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/login$/);
  }

  async function signIn(page: Page, email: string, password: string) {
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  }

  test('a registered user can log in and sees their name in the header', async ({ page }) => {
    const email = uniqueEmail();
    await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);

    await signIn(page, email, TEST_PASSWORD);

    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  });

  test('an email with no account shows the same error', async ({ page }) => {
    await page.goto('/login');

    await signIn(page, uniqueEmail(), TEST_PASSWORD);

    await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

test('logging out returns to the landing page and Back cannot reopen the editor', async ({
  page,
}) => {
  const email = uniqueEmail();
  await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);
  await signIn(page, email, TEST_PASSWORD);

  await expect(
    page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Big ideas start with simple shapes.',
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
  ).toBeHidden();

  // Back must not restore the protected editor after logout.
  await page.goBack();

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
  ).toBeHidden();
});

  test('a logged-in user can open My Projects from the header', async ({ page }) => {
    const email = uniqueEmail();
    await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);
    await signIn(page, email, TEST_PASSWORD);
    await expect(
      page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
    ).toBeVisible();


    await page.getByRole('link', { name: 'My Projects' }).click();

    // A logged-in user is not sent back to the login page
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole('heading', { name: 'My Projects' })).toBeVisible();
  });

  test('returns a user to the protected page they originally requested after login', async ({
    page,
  }) => {
    const email = uniqueEmail();

    await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/projects');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, email, TEST_PASSWORD);

    await expect(page).toHaveURL(/\/projects$/);
    await expect(
      page.getByRole('heading', { name: 'My Projects' }),
    ).toBeVisible();
  });

  test('user sees a consistent session-ended/login message after a 401 redirect', async ({
    page,
  }) => {

    const email = uniqueEmail();

    await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);
    await signIn(page, email, TEST_PASSWORD);

    await fakeProjectsAnswer(page, 401, {
      error: { code: 'UNAUTHORIZED', message: 'Session expired' },
    });

    await page.getByRole('link', { name: 'My Projects' }).click();

    await expect(page).toHaveURL(/\/login$/);

    await expect(page.getByText('Your session has expired. Please sign in again.')).toBeVisible();
  });

  test('logging out and signing in as a different user replaces the previous session', async ({ page }) => {
    const email = uniqueEmail();
    await registerAccount(page, TEST_NAME, email, TEST_PASSWORD);
    await signIn(page, email, TEST_PASSWORD);
    await expect(
      page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Big ideas start with simple shapes.' }),
    ).toBeVisible();
    await expect(
      page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
    ).toBeHidden();

    const secondName = 'Second User';
    const secondEmail = uniqueEmail();

    await page.evaluate(() => {
      window.history.pushState({}, '', '/register');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel('Name').fill(secondName);
    await page.getByLabel('Email').fill(secondEmail);
    await page.getByLabel('Password').fill(TEST_PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, secondEmail, TEST_PASSWORD);
    await expect(page).toHaveURL(/\/editor$/);

    await expect(
      page.getByRole('img', { name: `Signed in as ${secondName}` }),
    ).toBeVisible();
    await expect(
      page.getByRole('img', { name: `Signed in as ${TEST_NAME}` }),
    ).toBeHidden();
  });
});

test.describe('Form validation (browser, mock backend)', () => {
  test('the login form asks for the email and the password when they are empty', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText('Please enter your email.')).toBeVisible();
    await expect(page.getByText('Please enter your password.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('the register form shows validation errors and does not leave the page', async ({ page }) => {
    await page.goto('/register');

    // Empty form
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Please enter your name.')).toBeVisible();
    await expect(page.getByText('Please enter your email.')).toBeVisible();
    await expect(page.getByText('Please enter a password.')).toBeVisible();

    // A wrong email and a short password
    await page.getByLabel('Name').fill(TEST_NAME);
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByLabel('Password').fill('short');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters.')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });
});
