import { APIRequestContext, expect } from '@playwright/test'

export const API_URL = 'http://localhost:8080/api'
export const PASSWORD = 'TestPassword123'
// The backend requires a design object with version 1 when a project is created.
export const EMPTY_DESIGN = { version: 1, blocks: [] }

export type TestUser = {
  name: string
  email: string
  token: string
}

// Registers a brand new user and logs in. Every setup step checks its status,
// so a broken setup fails here with a clear message instead of later in a test.
export async function createUser(
  request: APIRequestContext,
  prefix: string,
): Promise<TestUser> {
  const name = `${prefix}-${Date.now().toString(36)}`.toLowerCase()
  const email = `${name}@test.com`

  const registerResponse = await request.post(`${API_URL}/auth/register`, {
    data: { name, email, password: PASSWORD },
  })
  expect(registerResponse.status(), 'setup: register should return 201').toBe(201)

  const loginResponse = await request.post(`${API_URL}/auth/login`, {
    data: { email, password: PASSWORD },
  })
  expect(loginResponse.status(), 'setup: login should return 200').toBe(200)
  const { token } = await loginResponse.json()
  expect(typeof token, 'setup: login should return a token').toBe('string')

  return { name, email, token }
}

export function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

// Creates a project and returns its id. Checks that the server answered 201.
export async function createProject(
  request: APIRequestContext,
  token: string,
  name: string,
    design: unknown = EMPTY_DESIGN,
): Promise<string> {
  const response = await request.post(`${API_URL}/projects`, {
    headers: authHeaders(token),
    data: { name, design },
  })
  expect(response.status(), 'setup: create project should return 201').toBe(201)
  const body = await response.json()
  expect(typeof body.id, 'setup: create project should return an id').toBe('string')
  return body.id
}

// Cleanup only: deletes projects and ignores the answer, so a cleanup problem
// never hides the real result of a test.
export async function deleteProjects(
  request: APIRequestContext,
  token: string,
  ids: string[],
): Promise<void> {
  for (const id of ids) {
    await request.delete(`${API_URL}/projects/${id}`, {
      headers: authHeaders(token),
    })
  }
}