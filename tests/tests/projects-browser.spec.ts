import { test, expect, type Page } from '@playwright/test';
import {
  registerAndSignIn, registerAccount, uniqueEmail, TEST_PASSWORD, fakeProjectsAnswer, restoreProjectsAnswer,
} from './browser-helpers';

// The 5 projects whose names contain "rob", in the order the mock server returns them
const ROBOT_PROJECTS = ['Robot 2', 'Robot', 'ROBOT PARTY', 'Robot dog', 'Super robot arm'];

// Opens My Projects by clicking the header link (a reload would empty the fake accounts)
async function openMyProjects(page: Page) {
  await page.getByRole('link', { name: 'My Projects' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole('heading', { name: 'My Projects' })).toBeVisible();
}

// Signs in, opens My Projects and waits until all 12 sample projects are on the page
async function openMyProjectsWithFullList(page: Page) {
  await registerAndSignIn(page);
  await openMyProjects(page);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12);
}

async function signInWithoutGreeting(page: Page, name?: string) {
  const email = uniqueEmail();
  await registerAccount(page, email, name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function signInAndOpenProjects(page: Page, name?: string) {
  await signInWithoutGreeting(page, name);
  await page.getByRole('link', { name: 'BlockCAD', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My Projects' })).toBeVisible();
}

function projectTitles(page: Page) {
  return page.getByRole('main').getByRole('listitem').getByRole('heading', { level: 2 });
}

function searchBox(page: Page) {
  return page.getByLabel('Search projects');
}

// Counts the requests for projects, so a test can check how many were sent while typing
async function startCountingProjectsRequests(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __projectsRequests?: number };
    w.__projectsRequests = 0;
    const realFetch = window.fetch.bind(window);

    window.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.includes('/api/projects')) w.__projectsRequests = (w.__projectsRequests ?? 0) + 1;
      return realFetch(input, init);
    };
  });
}

async function projectsRequestCount(page: Page) {
  return page.evaluate(() => (window as unknown as { __projectsRequests?: number }).__projectsRequests ?? 0);
}

// ---------- States ----------

test('uses the same short browser title on the editor and projects pages', async ({ page }) => {
  await signInAndOpenProjects(page);
  await expect(page).toHaveTitle('BlockCAD');

  await page.getByRole('link', { name: 'Open project x', exact: true }).click();
  await expect(page).toHaveURL(/\/editor\/project_11$/);
  await expect(page).toHaveTitle('BlockCAD');
});

test('shows the editor initials in the projects greeting', async ({ page }) => {
  await signInAndOpenProjects(page, 'Ashley Cherry');
  const projectAvatar = page.getByRole('img', { name: 'Signed in as Ashley Cherry' });
  await expect(projectAvatar).toHaveText('AC');
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(projectAvatar).toBeVisible();
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await expect(page.getByRole('link', { name: 'My Projects' })).toBeVisible();

  await page.getByRole('link', { name: 'Open project x', exact: true }).click();
  const editorAvatar = page.getByRole('img', { name: 'Signed in as Ashley Cherry' });
  await expect(editorAvatar).toHaveText('AC');
});

test.describe('Creating a project from My Projects', () => {
  test('starts a new design after opening a saved project', async ({ page }) => {
    await signInAndOpenProjects(page);
    await page.getByRole('link', { name: 'Open project x', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'x', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'BlockCAD', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'My Projects' })).toBeVisible();

    await page.getByRole('button', { name: 'Create new project' }).click();

    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByRole('heading', { name: 'Untitled project' })).toBeVisible();
  });

  test('the empty-state action starts a new design', async ({ page }) => {
    await signInAndOpenProjects(page);
    await fakeProjectsAnswer(page, 200, { projects: [] });
    await page.getByLabel('Search projects').fill('nothing');
    await expect(page.getByRole('heading', { name: 'No projects found' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();

    await page.getByRole('button', { name: 'Create your first project' }).click();

    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByRole('heading', { name: 'Untitled project' })).toBeVisible();
  });
});

test.describe('My Projects page states (browser, mock backend)', () => {
  test('shows a loading message and then the 12 sample projects, newest first', async ({ page }) => {
    await registerAndSignIn(page);
    await openMyProjects(page);

    // The mock waits 600 ms, so the loading message is visible first
    await expect(page.getByText('Loading your projects...')).toBeVisible();

    const projects = page.getByRole('main').getByRole('listitem');
    await expect(projects).toHaveCount(12);
    await expect(page.getByText('Loading your projects...')).toBeHidden();
    await expect(projects.first().getByRole('heading', { level: 2 })).toHaveText('x');
    await expect(projects.last().getByRole('heading', { level: 2 })).toHaveText('Super robot arm');
  });

  test('an empty list shows the empty-state message and a button to create the first project', async ({ page }) => {
    await registerAndSignIn(page);
    await fakeProjectsAnswer(page, 200, { projects: [] });
    await openMyProjects(page);

    await expect(page.getByRole('heading', { name: 'Make room for your next big idea' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create your first project' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);
  });

  test('a server error shows a message with Try again, and Try again loads the list', async ({ page }) => {
    await signInWithoutGreeting(page);
    await fakeProjectsAnswer(page, 500, { error: { code: 'SERVER_ERROR', message: 'Server error' } });
    await openMyProjects(page);

    await expect(page.getByRole('heading', { name: 'Could not load your projects' })).toBeVisible();
    await expect(page.getByText('Please check your connection or try again shortly.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);

    // The problem is gone: Try again loads the normal list
    await restoreProjectsAnswer(page);
    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12);
    await expect(page.getByRole('alert')).toBeHidden();
  });

  test('an expired session redirects to login', async ({ page }) => {
    await registerAndSignIn(page);

    await fakeProjectsAnswer(page, 401, {
      error: { code: 'UNAUTHORIZED', message: 'Session expired' },
    });

    await page.getByRole('link', { name: 'My Projects' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { name: 'Welcome back' }),
    ).toBeVisible();
  });
});

// ---------- Search ----------

test.describe('My Projects search (browser, mock backend)', () => {
  // Small letters, capital letters and a mix all find the same 5 projects
  for (const term of ['rob', 'ROBOT', 'Rob']) {
    test(`searching "${term}" finds the 5 robot projects`, async ({ page }) => {
      await openMyProjectsWithFullList(page);

      await searchBox(page).fill(term);

      await expect(projectTitles(page)).toHaveText(ROBOT_PROJECTS);
    });
  }

  test('spaces around the text are ignored', async ({ page }) => {
    await openMyProjectsWithFullList(page);

    await searchBox(page).fill('  rob  ');

    await expect(projectTitles(page)).toHaveText(ROBOT_PROJECTS);
  });

  test('the search matches a word in the middle of a name', async ({ page }) => {
    await openMyProjectsWithFullList(page);

    await searchBox(page).fill('arm');

    await expect(projectTitles(page)).toHaveText(['Super robot arm']);
  });

  // Special characters: they must not break the search
  for (const term of ['&', "'"]) {
    test(`searching the special character ${term} finds "Tom & Jerry's house" without an error`, async ({ page }) => {
      await openMyProjectsWithFullList(page);

      await searchBox(page).fill(term);

      await expect(projectTitles(page)).toHaveText(["Tom & Jerry's house"]);
      await expect(page.getByRole('alert')).toBeHidden();
    });
  }

  // Cyrillic letters, small and capital
  for (const term of ['будинок', 'БУДИНОК']) {
    test(`searching the Cyrillic word ${term} finds "Мій перший будинок"`, async ({ page }) => {
      await openMyProjectsWithFullList(page);

      await searchBox(page).fill(term);

      await expect(projectTitles(page)).toHaveText(['Мій перший будинок']);
    });
  }

  test('a search with no matches shows "No projects found", not the empty-list message', async ({ page }) => {
    await openMyProjectsWithFullList(page);

    await searchBox(page).fill('zzz');

    await expect(page.getByRole('heading', { name: 'No projects found' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Make room for your next big idea' })).toHaveCount(0);
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0);
  });

  test('Clear search empties the box and brings back all 12 projects', async ({ page }) => {
    await openMyProjectsWithFullList(page);
    await searchBox(page).fill('zzz');
    await expect(page.getByRole('heading', { name: 'No projects found' })).toBeVisible();

    await page.getByRole('button', { name: 'Clear search' }).click();

    await expect(searchBox(page)).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Clear search' })).toBeHidden();
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12);
  });

  test('deleting the typed text with Backspace brings back all 12 projects', async ({ page }) => {
    await openMyProjectsWithFullList(page);
    await searchBox(page).fill('rob');
    await expect(projectTitles(page)).toHaveText(ROBOT_PROJECTS);

    await searchBox(page).press('Backspace');
    await searchBox(page).press('Backspace');
    await searchBox(page).press('Backspace');

    await expect(searchBox(page)).toHaveValue('');
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12);
  });

  test('typing quickly sends only one search request (debounce)', async ({ page }) => {
    await openMyProjectsWithFullList(page);
    await startCountingProjectsRequests(page);

    // 50 ms between the letters is much shorter than the 300 ms the page waits
    await searchBox(page).pressSequentially('rob', { delay: 50 });
    await expect(projectTitles(page)).toHaveText(ROBOT_PROJECTS);

    // One request for "rob", not one for "r", "ro" and "rob"
    expect(await projectsRequestCount(page)).toBe(1);
  });
});

// ---------- Saving a project ----------

test.describe('Saving a project (browser, mock backend)', () => {
  test('a project saved in the editor appears first in My Projects', async ({ page }) => {
    const projectName = `Saved by test ${Date.now()}`;
    await registerAndSignIn(page);

    // Build something, so there is a design to save
    await expect(page).toHaveURL(/\/editor$/);
    await page.getByRole('button', { name: 'Cube' }).click();
    await expect(page.getByText('Unsaved changes')).toBeVisible();

    // Save it. The Save project button in the top bar opens the dialog; the Save button is inside the dialog.
    await page.getByRole('button', { name: 'Save project' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Save project' })).toBeVisible();
    await dialog.getByLabel('Project name').fill(projectName);
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    // The new project is in the list, and it is the newest one, so it comes first
    await openMyProjects(page);
    const projects = page.getByRole('main').getByRole('listitem');
    await expect(projects).toHaveCount(13);
    await expect(projects.first().getByRole('heading', { level: 2 })).toHaveText(projectName);
  });
});
