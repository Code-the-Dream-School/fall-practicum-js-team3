import { test, expect, type Page } from '@playwright/test';
import { restoreProjectsAnswer } from './browser-helpers';

const PASSWORD = 'password123';

function uniqueEmail() {
  return `save-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function signIn(page: Page) {
  const email = uniqueEmail();
  await page.goto('/register');
  await page.getByLabel('Name').fill('Save Test User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
 await expect(page).toHaveURL(/\/editor$/);

  return email;
}

test.describe('Saving projects (browser, MSW backend)', () => {
  test('creates a project when the editor has no saved project yet', async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: 'Cube' }).click();
    await expect(page.getByRole('status')).toHaveText('Unsaved changes');
    await page.getByRole('button', { name: 'Save project' }).click();
    await page.getByLabel('Project name').fill('New robot');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(page.getByRole('status')).toContainText('All changes saved')
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('updates the project that was opened instead of creating a duplicate', async ({ page }) => {
    await signIn(page);
    await page.getByRole('link', { name: 'My Projects' }).click();
    await page.getByRole('link', { name: 'Open project Robot', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Robot', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Cube' }).click();
    await page.getByRole('button', { name: 'Save project' }).click();
    await expect(page.getByLabel('Project name')).toHaveValue('Robot');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(page.getByRole('status')).toContainText('All changes saved')
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  // Verify 401 auth recovery preserves unsaved design
  test('preserves unsaved design and returns to the editor after an expired session', async ({
    page,
  }) => {
    const email = await signIn(page);

    // Open a saved project and make an unsaved change.
    await page.getByRole('link', { name: 'My Projects' }).click();
    await page.getByRole('link', { name: 'Open project Robot', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Robot', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Cube' }).click();
    await expect(page.getByRole('status')).toHaveText('Unsaved changes');

    // Force the save request to return 401.
    await page.getByRole('button', { name: 'Save project' }).click();
    await page.getByLabel('Project name').fill('SIMULATE_ERROR_401');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    // The expired session sends the user to login instead of discarding the design.
    await expect(page).toHaveURL(/\/login$/);

    // Restore normal project responses before returning to the editor.
    await restoreProjectsAnswer(page);

    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();

    // The user returns to the project they were editing.
    await expect(page).toHaveURL(/\/editor\/project_1$/);
    await expect(
      page.getByRole('heading', { name: 'Robot', exact: true }),
    ).toBeVisible();

    // The unsaved change survived the expired-session login flow.
    await expect(page.getByRole('status')).toHaveText('Unsaved changes');
  });

test('does not preserve unsaved design when a different user signs in after session expiration', async ({
  page,
}) => {
  // Register User A.
  const emailA = uniqueEmail();

  await page.goto('/register');
  await page.getByLabel('Name').fill('User A');
  await page.getByLabel('Email').fill(emailA);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/login$/);

  // Register User B without reloading the page, so User A stays in the mock backend.
  const emailB = uniqueEmail();

  await page.evaluate(() => {
    window.history.pushState({}, '', '/register');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  await page.getByLabel('Name').fill('User B');
  await page.getByLabel('Email').fill(emailB);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/login$/);

  // Sign in as User A.
  await page.getByLabel('Email').fill(emailA);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/editor$/);

  // Open a saved project and make an unsaved change.
  await page.getByRole('link', { name: 'My Projects' }).click();
  await page.getByRole('link', { name: 'Open project Robot', exact: true }).click();

  await expect(
    page.getByRole('heading', { name: 'Robot', exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Cube' }).click();
  await expect(page.getByRole('status')).toHaveText('Unsaved changes');

  // Expire User A's session.
  await page.getByRole('button', { name: 'Save project' }).click();
  await page.getByLabel('Project name').fill('SIMULATE_ERROR_401');
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page).toHaveURL(/\/login$/);

  await restoreProjectsAnswer(page);

  // Sign in as User B instead.
  await page.getByLabel('Email').fill(emailB);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  // The recovery URL may still be the original project,
  // but User A's dirty in-memory design must not survive.
  await expect(page).toHaveURL(/\/editor\/project_1$/);

  await expect(page.getByRole('status')).not.toHaveText('Unsaved changes');
  await expect(page.getByRole('status')).toContainText('All changes saved');
});

  const failures = [
    ['400', 'Some project details are invalid. Check the name and try again.'],
    ['404', 'This project could not be found. Your design is still here; try saving again.'],
    ['413', 'This design is too large to save. Remove some shapes and try again.'],
    ['500', 'The server could not save your project. Your design is still here; try again.'],
    ['network', 'Cannot reach the server. Your design is still here; check your connection and retry.'],
  ] as const;

  for (const [status, expectedMessage] of failures) {
    test(`keeps the design and offers retry after a ${status} save failure`, async ({ page }) => {
      await signIn(page);
      await page.getByRole('link', { name: 'My Projects' }).click();
      await page.getByRole('link', { name: 'Open project Robot', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Robot', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Cube' }).click();
      await page.getByRole('button', { name: 'Save project' }).click();
      await page.getByLabel('Project name').fill(`SIMULATE_ERROR_${status.toUpperCase()}`);
      await page.getByRole('button', { name: 'Save', exact: true }).click();

      await expect(page.getByRole('alert')).toHaveText(expectedMessage);
      await expect(page.getByRole('button', { name: 'Retry save' })).toBeVisible();
      await expect(page.getByRole('status')).toHaveText('Unsaved changes');
    });
  }

  test('asks before leaving with unsaved design changes', async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: 'Cube' }).click();
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('unsaved changes');
      await dialog.dismiss();
    });
    await page.getByRole('link', { name: 'My Projects' }).click();
    await expect(page).toHaveURL(/\/editor$/)
    await expect(page.getByRole('status')).toHaveText('Unsaved changes');
  });

  test('accepting the leave warning discards changes and navigates', async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: 'Cube' }).click();
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('unsaved changes');
      await dialog.accept();
    });

    await page.getByRole('link', { name: 'My Projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole('heading', { name: 'My Projects' })).toBeVisible();

    await page.getByRole('link', { name: 'BlockCAD' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('status')).toHaveText('');
  });

  test('accepting the warning lets the user reopen the saved project without another prompt', async ({ page }) => {
    await signIn(page);
    await page.getByRole('button', { name: 'Cube' }).click();
    await page.getByRole('button', { name: 'Save project' }).click();
    await page.getByLabel('Project name').fill('Test1');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('All changes saved')

    await page.getByRole('button', { name: 'Cube' }).click();
    await expect(page.getByRole('status')).toHaveText('Unsaved changes');

    let confirmationCount = 0;
    page.on('dialog', async (dialog) => {
      confirmationCount += 1;
      await dialog.accept();
    });

    await page.getByRole('link', { name: 'My Projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await page.getByRole('link', { name: 'BlockCAD' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('status')).toHaveText('');

    await page.getByRole('link', { name: 'My Projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    let loadedDesignBlockCount: number | undefined;
    page.on('response', async (response) => {
      if (
        new URL(response.url()).pathname !== '/api/projects/project_13' ||
        response.request().method() !== 'GET'
      ) {
        return;
      }
      const project = await response.json() as { design?: { blocks?: unknown[] } };
      loadedDesignBlockCount = project.design?.blocks?.length;
    });
    await page.getByRole('link', { name: 'Open project Test1', exact: true }).click();

    await expect(page).toHaveURL(/\/editor\/project_13$/);
    await expect(page.getByRole('heading', { name: 'Test1', exact: true })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('All changes saved')
    await expect.poll(() => loadedDesignBlockCount).toBe(1);
    expect(confirmationCount).toBe(1);
  });
});
