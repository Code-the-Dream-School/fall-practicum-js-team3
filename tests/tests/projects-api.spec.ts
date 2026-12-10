import { test, expect } from '@playwright/test'
import {
  API_URL,
  TestUser,
  authHeaders,
  createProject,
  createUser,
  deleteProjects,
} from './api-helpers'

// These tests talk to the real backend (http://localhost:8080) and real databases.
// The backend allows 100 requests per 15 minutes, so users and projects are
// created once per describe block and shared by the tests inside it.

const SPECIAL_NAME = 'Special . ( ) * ? \\ chars'

test.describe('Projects API: list and search', () => {
  // Tests share the seeded data, so they run one after another.
  test.describe.configure({ mode: 'serial' })

  let owner: TestUser
  let other: TestUser
  const projectIds: string[] = []

  test.beforeAll(async ({ playwright }) => {
    const request = await playwright.request.newContext()
    owner = await createUser(request, 'owner')
    other = await createUser(request, 'other')
    for (const name of ['Alpha Rocket', 'alpha tower', 'Beta Bridge', SPECIAL_NAME]) {
      projectIds.push(await createProject(request, owner.token, name))
    }
    await request.dispose()
  })

  test.afterAll(async ({ playwright }) => {
    const request = await playwright.request.newContext()
    await deleteProjects(request, owner.token, projectIds)
    await request.dispose()
  })

  async function search(
    request: import('@playwright/test').APIRequestContext,
    text: string,
  ) {
    const response = await request.get(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      params: { search: text },
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    return body.projects.map((project: { name: string }) => project.name).sort()
  }

  test('list without a token returns 401 UNAUTHENTICATED', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects`)
    expect(response.status()).toBe(401)
    const body = await response.json()
    expect(body.error.code).toBe('UNAUTHENTICATED')
  })

  test('list with a token returns own projects and pagination without design', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.projects).toHaveLength(4)
    expect(body.pagination).toEqual({ total: 4, limit: 20, offset: 0 })
    for (const project of body.projects) {
      expect(project).toHaveProperty('id')
      expect(project).toHaveProperty('name')
      expect(project).toHaveProperty('createdAt')
      expect(project).toHaveProperty('updatedAt')
      expect(project).not.toHaveProperty('design')
    }
  })

  test('another user does not see these projects in the list', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects`, {
      headers: authHeaders(other.token),
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.projects).toEqual([])
    expect(body.pagination.total).toBe(0)
  })

  test('search finds projects by a part of the name', async ({ request }) => {
    expect(await search(request, 'Alpha')).toEqual(['Alpha Rocket', 'alpha tower'])
  })

  test('search ignores letter case', async ({ request }) => {
    expect(await search(request, 'ALPHA')).toEqual(['Alpha Rocket', 'alpha tower'])
  })

  test('search with no match returns an empty list', async ({ request }) => {
    expect(await search(request, 'no-such-project-name')).toEqual([])
  })

  test('search with only spaces behaves like no filter', async ({ request }) => {
    expect(await search(request, '   ')).toHaveLength(4)
  })

  for (const character of ['.', '(', ')', '*', '?', '\\']) {
    test(`search for the special character "${character}" works as plain text`, async ({ request }) => {
      // The status check inside search() proves there is no 500 error.
      // Only the project with this literal character must match.
      expect(await search(request, character)).toEqual([SPECIAL_NAME])
    })
  }

  test('search sent twice returns 400 VALIDATION_ERROR', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects?search=a&search=b`, {
      headers: authHeaders(owner.token),
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })
})

test.describe('Projects API: create, read, update, delete and isolation', () => {
  // Later tests use the project created in the first ones, so they run in order.
  test.describe.configure({ mode: 'serial' })

  const MISSING_ID = '507f1f77bcf86cd799439011'
  const design = { version: 1, blocks: [] }

  let owner: TestUser
  let other: TestUser
  let projectId: string
  const extraIds: string[] = []

  test.beforeAll(async ({ playwright }) => {
    const request = await playwright.request.newContext()
    owner = await createUser(request, 'crud-owner')
    other = await createUser(request, 'crud-other')
    await request.dispose()
  })

  test.afterAll(async ({ playwright }) => {
    const request = await playwright.request.newContext()
    await deleteProjects(request, owner.token, [projectId, ...extraIds].filter(Boolean))
    await request.dispose()
  })

  test('create without a token returns 401 UNAUTHENTICATED', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      data: { name: 'No token', design },
    })
    expect(response.status()).toBe(401)
    const body = await response.json()
    expect(body.error.code).toBe('UNAUTHENTICATED')
  })

  test('create returns 201 with id, name and dates', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      data: { name: 'Lifecycle project', design },
    })
    expect(response.status()).toBe(201)
    const body = await response.json()
    expect(typeof body.id).toBe('string')
    expect(body.name).toBe('Lifecycle project')
    expect(body).toHaveProperty('createdAt')
    expect(body).toHaveProperty('updatedAt')
    projectId = body.id
  })

  test('get returns the project with its design', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(owner.token),
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.id).toBe(projectId)
    expect(body.name).toBe('Lifecycle project')
    expect(body.design.version).toBe(1)
    expect(body.design.blocks).toEqual([])
  })

  test('update changes the name and the change is saved', async ({ request }) => {
    const response = await request.put(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(owner.token),
      data: { name: 'Renamed project', design },
    })
    expect(response.status()).toBe(200)

    const check = await request.get(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(owner.token),
    })
    expect(check.status()).toBe(200)
    const body = await check.json()
    expect(body.name).toBe('Renamed project')
  })

  test('update with an empty name returns 400 VALIDATION_ERROR', async ({ request }) => {
    const response = await request.put(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(owner.token),
      data: { name: '', design },
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  test('update with a malformed id returns 400', async ({ request }) => {
    const response = await request.put(`${API_URL}/projects/not-a-valid-id`, {
      headers: authHeaders(owner.token),
      data: { name: 'Anything', design },
    })
    expect(response.status()).toBe(400)
  })

  test('update of an unknown id returns 404 PROJECT_NOT_FOUND', async ({ request }) => {
    const response = await request.put(`${API_URL}/projects/${MISSING_ID}`, {
      headers: authHeaders(owner.token),
      data: { name: 'Anything', design },
    })
    expect(response.status()).toBe(404)
    const body = await response.json()
    expect(body.error.code).toBe('PROJECT_NOT_FOUND')
  })

  test('create with an empty name returns 400 VALIDATION_ERROR', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      data: { name: '', design },
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  test('create with a name of 101 characters returns 400 VALIDATION_ERROR', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      data: { name: 'a'.repeat(101), design },
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  test('create with a name of 100 characters returns 201', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      data: { name: 'a'.repeat(100), design },
    })
    expect(response.status()).toBe(201)
    const body = await response.json()
    extraIds.push(body.id)
  })

  test('create without a design returns 400 VALIDATION_ERROR', async ({ request }) => {
    const response = await request.post(`${API_URL}/projects`, {
      headers: authHeaders(owner.token),
      data: { name: 'No design' },
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  test('another user cannot read this project', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(other.token),
    })
    expect(response.status()).toBe(404)
    const body = await response.json()
    expect(body.error.code).toBe('PROJECT_NOT_FOUND')
  })

  test('another user cannot update this project', async ({ request }) => {
    const response = await request.put(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(other.token),
      data: { name: 'Hacked', design },
    })
    expect(response.status()).toBe(404)
    const body = await response.json()
    expect(body.error.code).toBe('PROJECT_NOT_FOUND')
  })

  test('another user cannot delete this project', async ({ request }) => {
    const response = await request.delete(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(other.token),
    })
    expect(response.status()).toBe(404)
    const body = await response.json()
    expect(body.error.code).toBe('PROJECT_NOT_FOUND')
  })

  test('the project is unchanged after the other user tried to change it', async ({ request }) => {
    const response = await request.get(`${API_URL}/projects/${projectId}`, {
      headers: authHeaders(owner.token),
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.name).toBe('Renamed project')
  })

  test('delete returns 204 and the project is gone', async ({ request }) => {
    const id = await createProject(request, owner.token, 'To be deleted')

    const response = await request.delete(`${API_URL}/projects/${id}`, {
      headers: authHeaders(owner.token),
    })
    expect(response.status()).toBe(204)

    const check = await request.get(`${API_URL}/projects/${id}`, {
      headers: authHeaders(owner.token),
    })
    expect(check.status()).toBe(404)
    const body = await check.json()
    expect(body.error.code).toBe('PROJECT_NOT_FOUND')
  })

  test('delete of an unknown or malformed id returns 404 PROJECT_NOT_FOUND', async ({ request }) => {
    for (const id of [MISSING_ID, 'not-a-valid-id']) {
      const response = await request.delete(`${API_URL}/projects/${id}`, {
        headers: authHeaders(owner.token),
      })
      expect(response.status(), `delete ${id}`).toBe(404)
      const body = await response.json()
      expect(body.error.code).toBe('PROJECT_NOT_FOUND')
    }
  })
})