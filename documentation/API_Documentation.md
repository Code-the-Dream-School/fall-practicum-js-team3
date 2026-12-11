# BlockCAD — API Documentation (MVP)

**API Style:** REST  
**Base Path:** `/api`  
**Data Format:** JSON  
**Document Status:** Updated to match the implemented backend (December 2026)

## 1. Overview

BlockCAD is a 3D modeling application that allows users to create 3D shapes, modify their geometry and appearance, save and load projects, search projects, and export models to STL format.

This document describes the API implemented by the BlockCAD backend. It covers the endpoints, authentication requirements, request and response formats, validation rules and HTTP status codes.

### 1.1 MVP Scope

The API supports the following MVP features:

| MVP feature | Main endpoints | Section |
| :--- | :--- | :---: |
| User registration, login and logout | `/api/auth/*` | 2 |
| Adding basic 3D shapes to a project | Shapes are saved as `design.blocks` inside `POST /api/projects` | 3.1 |
| Moving, rotating, and resizing shapes | `PUT /api/projects/:id` | 3.4 |
| Changing shape colors | `PUT /api/projects/:id` | 3.4 |
| Saving and loading projects | `POST /api/projects`, `PUT /api/projects/:id`, `GET /api/projects/:id` | 3.1, 3.3, 3.4 |
| Searching saved projects | `GET /api/projects?search=` | 3.2 |
| Exporting projects to STL | Done in the browser, with no API endpoint | 6 |
| Deleting a project | `DELETE /api/projects/:projectId` | 3.5 |

### 1.2 General conventions

- Endpoints use the `/api` base path.
- JSON is used for request and response bodies.
- Protected endpoints require the header `Authorization: Bearer <token>` (see section 2).
- The examples use illustrative IDs and timestamps.
- Each endpoint documents its purpose, authentication requirements, request format, successful response, and expected errors.

### 1.3 Error format

Errors produced by the implemented routes use the same JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "name must be 1 to 100 characters."
  }
}
```

- `code`: stable, machine-readable string. Clients should rely on it, not on `message`.
- `message`: human-readable description. For validation errors it names the invalid field. It may change and must not be parsed.

A request to a path that does not exist (for example `GET /api/unknown`) is not handled by these routes. It gets Express's default `404` response, which is an HTML page and not this JSON structure.

### 1.4 Common status codes

| Status | Meaning |
| :--- | :--- |
| 200 OK | Request succeeded and a body is returned |
| 201 Created | Resource created |
| 204 No Content | Request succeeded without a body |
| 400 Bad Request | Malformed JSON, or an invalid project name, design, ID or search value |
| 401 Unauthorized | Authentication is missing, expired or invalid |
| 404 Not Found | Resource does not exist or is not visible to the user |
| 409 Conflict | The request conflicts with the current state |
| 413 Payload Too Large | Request body exceeds the limit (1 MB for `/api/projects`, 10 KB for `/api/auth`) |
| 422 Unprocessable Entity | Login or registration fields fail validation |
| 429 Too Many Requests | Rate limit exceeded |
| 500 Internal Server Error | Unexpected server error |

### 1.5 Error codes

| Code | Status | Description |
| :--- | :---: | :--- |
| `INVALID_REQUEST` | 400 | Malformed JSON, or an empty body on `POST /api/auth/register` |
| `UNAUTHENTICATED` | 401 | Token is missing, invalid or expired |
| `INVALID_CREDENTIALS` | 401 | Email or password is incorrect |
| `PROJECT_NOT_FOUND` | 404 | The project does not exist or belongs to another user |
| `EMAIL_ALREADY_REGISTERED` | 409 | Email is already in use |
| `USERNAME_ALREADY_TAKEN` | 409 | Name is already in use |
| `SHAPE_LIMIT_REACHED` | 409 | The design has more than 500 blocks |
| `PAYLOAD_TOO_LARGE` | 413 | Request body exceeds the limit (1 MB for `/api/projects`, 10 KB for `/api/auth`) |
| `VALIDATION_ERROR` | 400 or 422 | 400 for an invalid project name, design, ID or search value; 422 for invalid login or registration fields |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected error |

### 1.6 Pagination and sorting

`GET /api/projects` returns at most 20 projects, sorted by the most recently updated first. The only query parameter it accepts is `search` (see section 3.2). The `limit`, `offset` and `sort` parameters are not read from the request, so these values are always used:

| Setting | Value |
| :--- | :--- |
| `limit` | 20 |
| `offset` | 0 |
| `sort` | `-updatedAt` (newest changes first) |

The response includes a `pagination` object, for example `{ "total": 42, "limit": 20, "offset": 0 }`. `total` is the number of matching projects, so it can be larger than the 20 projects returned.

### 1.7 Utility endpoints

Two public endpoints need no token:

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/health` | Health check. It shows that the server is running. |
| GET | `/api/hello` | Simple test endpoint. It is not used by the current frontend. |

**Example response for `GET /api/health` — `200 OK`:**

```json
{
  "success": true,
  "message": "Server is running"
}
```

**Example response for `GET /api/hello` — `200 OK`:**

```json
{
  "message": "Hello World"
}
```

## 2. Authentication

Authentication allows users to register, log in, log out, and retrieve their current account information.

**Authentication mechanism:** Bearer token (JWT). `POST /api/auth/login` returns an access token. Send it in the `Authorization: Bearer <token>` header on every protected request. The token is valid for 15 minutes, and there is no refresh token.

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Log in a user | No |
| POST | `/api/auth/logout` | Log out the current user | Yes |
| GET | `/api/auth/user` | Get current user information | Yes |

### 2.1 Register a User

**Endpoint:** `POST /api/auth/register`

**Purpose:** Create a new user account. The user is **not** logged in automatically; the client must call the login endpoint afterwards.

**Authentication:** Not required.

**Request body:**

| Field | Type | Required | Rules |
| :--- | :--- | :---: | :--- |
| `name` | string | Yes | 1–50 characters after trimming |
| `email` | string | Yes | Valid email, maximum 254 characters |
| `password` | string | Yes | 8–128 characters, and at most 72 bytes |

```json
{
  "name": "Alex",
  "email": "alex@example.com",
  "password": "ExamplePassword123!"
}
```

**Example successful response — `201 Created`:**

```json
{
  "id": "user_123",
  "name": "Alex",
  "email": "alex@example.com"
}
```

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `INVALID_REQUEST` | Body is missing or is not valid JSON |
| 409 | `EMAIL_ALREADY_REGISTERED` | Email is already in use |
| 409 | `USERNAME_ALREADY_TAKEN` | Name is already in use |
| 422 | `VALIDATION_ERROR` | A field is missing or breaks a rule above |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 2.2 Log In

**Endpoint:** `POST /api/auth/login`

**Purpose:** Authenticate a user and return an access token.

**Authentication:** Not required.

**Request body:**

| Field | Type | Required | Rules |
| :--- | :--- | :---: | :--- |
| `email` | string | Yes | Valid email, maximum 254 characters |
| `password` | string | Yes | Not empty, at most 72 bytes |

```json
{
  "email": "alex@example.com",
  "password": "ExamplePassword123!"
}
```

**Example successful response — `200 OK`:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_123",
    "name": "Alex",
    "email": "alex@example.com"
  }
}
```

`token` is a JWT access token, valid for 15 minutes. Send it in the `Authorization: Bearer <token>` header. After it expires, the user must log in again.

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `INVALID_REQUEST` | Body is not valid JSON |
| 401 | `INVALID_CREDENTIALS` | Email or password is incorrect |
| 422 | `VALIDATION_ERROR` | `email` or `password` is missing, empty or invalid |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 2.3 Log Out

**Endpoint:** `POST /api/auth/logout`

**Purpose:** Log out the current user. The server stores no session, so the client ends the session by deleting its token.

**Authentication:** Required (`Authorization: Bearer <token>`).

**Request body:** None.

**Example successful response — `204 No Content`:**

No response body.

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 429 | `RATE_LIMITED` | Too many requests |

The server does not cancel the token. A token that was already issued stays valid until it expires (15 minutes after login), so the client must delete it after logout.

### 2.4 Get Current User

**Endpoint:** `GET /api/auth/user`

**Purpose:** Retrieve information about the authenticated user. The frontend calls this after a page reload to restore the logged-in user from the saved token.

**Authentication:** Required (`Authorization: Bearer <token>`).

**Example request:**

```http
GET /api/auth/user
Authorization: Bearer <token>
```

**Example successful response — `200 OK`:**

```json
{
  "id": "user_123",
  "name": "Alex",
  "email": "alex@example.com"
}
```

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired, or the user no longer exists |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

## 3. Projects

A project represents a saved 3D model and contains its shapes. A project is owned by one user. Its shapes are stored inside the project, in the saved design (`design.blocks`). All project endpoints require authentication, and a user can only reach their own projects.

### Project endpoints

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| POST | `/api/projects` | Create a project | Required |
| GET | `/api/projects` | List projects, optionally filtered by name | Required |
| GET | `/api/projects/:id` | Retrieve a project and its saved design | Required |
| PUT | `/api/projects/:id` | Update a project's name and design | Required |
| DELETE | `/api/projects/:projectId` | Delete a project | Required |

### Project object

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | string | Unique project ID (24-character hexadecimal string) |
| `name` | string | 1–100 characters after trimming |
| `createdAt` | string | Creation time (ISO 8601, UTC) |
| `updatedAt` | string | Last time the project was saved (ISO 8601, UTC) |
| `design` | object | The saved design: `version` and `blocks`. Returned only by the retrieve and update endpoints. |

### 3.1 Create a Project

**Endpoint:** `POST /api/projects`

**Purpose:** Create and save a new project.

**Authentication:** Required (`Authorization: Bearer <token>`). The project belongs to the user in the token. The owner cannot be set in the request body.

**Request body:**

| Field | Type | Required | Rules |
| :--- | :--- | :---: | :--- |
| `name` | string | Yes | 1–100 characters after trimming |
| `design` | object | Yes | The saved scene: `version` and `blocks` (see below) |

```json
{
  "name": "First Model",
  "design": {
    "version": 1,
    "blocks": [
      {
        "id": 1,
        "type": "sphere",
        "color": "#FF0000",
        "position": { "x": 0, "y": 0, "z": 0 },
        "rotation": { "x": 0, "y": 0, "z": 0 },
        "scale": 1
      }
    ]
  }
}
```

`design` is the frontend's current scene (`toJSON()` of the design store). A new project can start with an empty canvas: `{ "version": 1, "blocks": [] }`.

**Design rules:**

| Field | Rules |
| :--- | :--- |
| `version` | Must be `1` |
| `blocks` | An array of at most 500 blocks |
| `id` | Positive whole number, unique within the design |
| `type` | One of `cube`, `sphere`, `cylinder`, `cone`, `pyramid`, `torus` |
| `color` | Hex color in the form `#RRGGBB` |
| `position` | `{ "x", "y", "z" }`, each a number from -100000 to 100000. `y` must not be below 0. |
| `rotation` | Optional. `{ "x", "y", "z" }`, each a number from -100000 to 100000, in radians. |
| `scale` | One number greater than 0 and at most 1000 |

Inside `design` and inside each block, fields that are not listed are rejected. Extra fields at the top level of the request body (such as `owner`) are not rejected: they are ignored and never saved. A block may omit `rotation` for compatibility with older clients; the backend stores and returns an omitted rotation as `{ "x": 0, "y": 0, "z": 0 }`.

**Example successful response — `201 Created`:**

```json
{
  "id": "665f1a2b3c4d5e6f78901234",
  "name": "First Model",
  "createdAt": "2026-11-11T12:00:00.000Z",
  "updatedAt": "2026-11-11T12:00:00.000Z"
}
```

The response does not include the design. Use section 3.3 to load it.

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `INVALID_REQUEST` | Body is not valid JSON |
| 400 | `VALIDATION_ERROR` | `name` is missing, empty or longer than 100 characters, or `design` is invalid (the message names the field) |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 409 | `SHAPE_LIMIT_REACHED` | The design has more than 500 blocks |
| 413 | `PAYLOAD_TOO_LARGE` | Request body exceeds 1 MB |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 3.2 List Projects and Search

**Endpoint:** `GET /api/projects`

**Purpose:** Retrieve the authenticated user's projects, optionally filtered by name.

**Authentication:** Required (`Authorization: Bearer <token>`).

**Query parameters:**

- `search` (optional string) — keeps only the projects whose name contains the text. The match ignores upper and lower case.
- If omitted, the endpoint returns the user's projects without a search filter.

**Example request — list all projects:**

```http
GET /api/projects
```

**Example request — search projects:**

```http
GET /api/projects?search=First
```

**Example successful response — `200 OK`:**

```json
{
  "projects": [
    {
      "id": "665f1a2b3c4d5e6f78901234",
      "name": "First Model",
      "createdAt": "2026-10-12T18:00:00.000Z",
      "updatedAt": "2026-10-12T18:00:00.000Z"
    }
  ],
  "pagination": { "total": 1, "limit": 20, "offset": 0 }
}
```

The list does not include the design. Use section 3.3 to load a project. Projects are sorted by the most recently updated first, and at most 20 are returned (see section 1.6).

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `VALIDATION_ERROR` | `search` is not a single text value |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 3.3 Retrieve a Project

**Endpoint:** `GET /api/projects/:id`

**Purpose:** Load one saved project, including its complete design, into the editor.

**Authentication:** Required (`Authorization: Bearer <token>`). The owner is taken from the verified token; clients cannot choose or override the owner.

**Path parameters:**

- `id` — MongoDB ObjectId encoded as a 24-character hexadecimal string.

**Example request:**

```http
GET /api/projects/665f1a2b3c4d5e6f78901234
Authorization: Bearer <token>
```

**Example successful response — `200 OK`:**

```json
{
  "id": "665f1a2b3c4d5e6f78901234",
  "name": "First Model",
  "createdAt": "2026-11-11T12:00:00.000Z",
  "updatedAt": "2026-11-12T12:00:00.000Z",
  "design": {
    "version": 1,
    "blocks": [
      {
        "id": 1,
        "type": "sphere",
        "color": "#FF0000",
        "position": { "x": 0, "y": 0, "z": 0 },
        "rotation": { "x": 0, "y": 0, "z": 0 },
        "scale": 1
      }
    ]
  }
}
```

The response includes the project metadata and saved `design` in the same versioned
format accepted by the project design validator. The owner field is never returned.

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `VALIDATION_ERROR` | `id` is not a valid MongoDB ObjectId |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 404 | `PROJECT_NOT_FOUND` | The project does not exist or belongs to another user |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

Missing projects and projects owned by other users return the same `404` response so
the endpoint does not disclose whether another user's project exists.

### 3.4 Update a Project

**Endpoint:** `PUT /api/projects/:id`

**Purpose:** Save the current name and design of an existing project. The saved design is replaced as a whole. If two browser tabs save the same project, the last write wins.

**Authentication:** Required (`Authorization: Bearer <token>`). The owner is taken from the verified token; clients cannot choose or override it, and any other field in the body is ignored.

**Path parameters:**

- `id` — MongoDB ObjectId encoded as a 24-character hexadecimal string.

**Request body:**

```json
{
  "name": "Updated Model",
  "design": { "version": 1, "blocks": [] }
}
```

- `name` — 1–100 characters after trimming.
- `design` — validated with the same rules as in section 3.1 (`version` must be 1, at most 500 blocks).

**Example successful response — `200 OK`:** the full project, in the same shape as section 3.3, with a new `updatedAt`.

```json
{
  "id": "665f1a2b3c4d5e6f78901234",
  "name": "Updated Model",
  "createdAt": "2026-11-11T12:00:00.000Z",
  "updatedAt": "2026-11-13T12:00:00.000Z",
  "design": { "version": 1, "blocks": [] }
}

```
**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 400 | `INVALID_REQUEST` | Body is not valid JSON |
| 400 | `VALIDATION_ERROR` | `id` is not a valid ObjectId, or `name` or `design` is missing or invalid (the message names the field) |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 404 | `PROJECT_NOT_FOUND` | The project does not exist or belongs to another user |
| 409 | `SHAPE_LIMIT_REACHED` | The design has more than 500 blocks |
| 413 | `PAYLOAD_TOO_LARGE` | Request body exceeds 1 MB |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

Missing projects and projects owned by other users return the same `404`, so the endpoint does not reveal whether another user's project exists.

### 3.5 Delete a Project

**Endpoint:** `DELETE /api/projects/:projectId`

**Purpose:** Delete a project and its saved design.

**Authentication:** Required (`Authorization: Bearer <token>`).

**Path parameters:**

- `projectId` — ID of the project to delete (24-character hexadecimal string).

**Example request:**

```http
DELETE /api/projects/665f1a2b3c4d5e6f78901234
Authorization: Bearer <token>
```

**Example successful response — `204 No Content`:**

No response body.

**Possible errors:**

| Status | Code | Reason |
| :---: | :--- | :--- |
| 401 | `UNAUTHENTICATED` | Token is missing, invalid or expired |
| 404 | `PROJECT_NOT_FOUND` | The project does not exist, belongs to another user, or the ID is not valid |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

## 4. Blocks and Shape Types

A design is a list of blocks, and each block is one shape in the editor. Blocks are saved inside the project, in `design.blocks` (see sections 3.1 and 3.4). There are no separate shape endpoints.

### Block object

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | integer | Positive whole number, unique within the design |
| `type` | string | Shape type (see the table below) |
| `color` | string | Hex color in the form `#RRGGBB` |
| `position` | object | `{ "x", "y", "z" }`, each a number from -100000 to 100000. `y` must not be below 0. |
| `rotation` | object | Optional. `{ "x", "y", "z" }`, each a number from -100000 to 100000, in radians. If omitted, it is stored as `{ "x": 0, "y": 0, "z": 0 }`. |
| `scale` | number | One number greater than 0 and at most 1000. It sets the size of the block. |

### Shape types

The API accepts only the types below, which match the shapes in the editor sidebar. Each type has a fixed base shape, and its size is set with `scale`.

| `type` | Editor shape |
| :--- | :--- |
| `cube` | Cube |
| `sphere` | Sphere |
| `cylinder` | Cylinder |
| `cone` | Cone |
| `pyramid` | Pyramid |
| `torus` | Torus |

Any other `type`, and any field inside a block that is not listed above, is rejected with `400 VALIDATION_ERROR`.

## 5. Saving and Loading Projects

A project is stored as one record: its name and its whole design. The editor saves with the Save button. There is no autosave.

| Action | Endpoint | Section |
| :--- | :--- | :---: |
| Save a new project | `POST /api/projects` | 3.1 |
| Save changes to an existing project | `PUT /api/projects/:id` | 3.4 |
| Load a project | `GET /api/projects/:id` | 3.3 |
| List and search projects | `GET /api/projects` | 3.2 |
| Delete a project | `DELETE /api/projects/:projectId` | 3.5 |

### 5.1 Saving a Project

Every save sends the name and the complete design. The saved design is replaced as a whole, not merged. When the user saves a project for the first time, the editor calls `POST /api/projects`. After that, it calls `PUT /api/projects/:id` with the project's ID.

If two browser tabs save the same project, the last save wins.

### 5.2 Loading a Project

Loading needs no separate endpoint. Retrieving a project (see section 3.3) returns the project together with its whole design (`design.blocks`), so the editor can rebuild the model from one response.

## 6. STL Export

STL export is done in the browser by the frontend. The API has **no export endpoint**, and nothing is sent to the server when a user exports.

- The Export STL dialog asks for a file name.
- The file is built from the blocks that are in the editor at that moment, including changes that have not been saved.
- The file is a binary STL file (`model/stl`), created with the three.js STL exporter.
- The file name is the name typed in the dialog. Spaces and characters that are not allowed in file names are replaced with `-`, and `.stl` is added. If the name is empty, the file is called `blockcad-model.stl`.
- A design with no blocks cannot be exported.
- The browser downloads the file.

## 7. Authorization and Validation

### Project access

Users can access and change only their own projects.

1. The owner of a project is the user in the access token. The client cannot send or change the owner.
2. A new project belongs to the user whose token is sent.
3. Retrieve, update and delete work only for the owner's projects. A project that does not exist and a project owned by someone else return the same `404 PROJECT_NOT_FOUND`, so the API does not reveal that another user's project exists.
4. Listing and searching return only the user's own projects.

### Input validation

- **Login and registration fields:** see sections 2.1 and 2.2. Invalid fields return `422 VALIDATION_ERROR`.
- **Projects:** the name must be 1–100 characters, and the design must follow the rules in section 3.1 (at most 500 blocks). Invalid values return `400 VALIDATION_ERROR`, and a design with more than 500 blocks returns `409 SHAPE_LIMIT_REACHED`.
- **Project ID:** must be a 24-character hexadecimal string. Retrieve and update return `400 VALIDATION_ERROR` for an invalid ID, and delete returns `404 PROJECT_NOT_FOUND`.
- **Search:** `search` must be a single text value.
- **Request size:** at most 1 MB for `/api/projects` and 10 KB for `/api/auth`. A larger body returns `413 PAYLOAD_TOO_LARGE`.
- **Rate limit:** 100 requests per 15 minutes from the same client. Above that, the API returns `429 RATE_LIMITED`.

## 8. Future Features — Outside the MVP

The following features are not part of the API unless they are implemented and explicitly added to this reference.

| Feature | Proposed endpoint | Purpose |
|---|---|---|
| Two-factor authentication | `POST /api/auth/2fa/setup` | Begin setting up a second authentication factor |
| Two-factor authentication | `POST /api/auth/2fa/verify` | Verify a second authentication factor |
| Project sharing | `POST /api/projects/:projectId/shares` | Grant another user access to a project |
| Project visibility | `PATCH /api/projects/:projectId/visibility` | Set project visibility to public or private |

The 3D canvas is a frontend feature and does not have its own endpoint. Saving and loading designs are covered by the project endpoints in section 3, and STL export is done in the frontend (section 6).

## 9. Known Limitations

1. **Project list:** `GET /api/projects` returns only the 20 most recently updated projects (see section 1.6). Older projects can still be found with `search`.
2. **Access token:** a token is valid for 15 minutes and there is no refresh token, so the user must log in again after it expires. Logging out does not cancel a token that was already issued (see section 2.3).
3. **Saving:** every save replaces the whole design, and the last save wins when two tabs save the same project (see section 5.1).
4. **Project size:** a project holds at most 500 blocks, and a save request can be at most 1 MB.
5. **STL export:** the export is done in the browser and uses the blocks that are in the editor, so there is no API endpoint for it (see section 6).