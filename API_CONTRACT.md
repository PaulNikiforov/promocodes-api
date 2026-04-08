# API Contract — Promo Code System

Base URL: `/api`

All responses use `Content-Type: application/json`.

## Authentication

All endpoints require the `X-API-Key` header.

- `ADMIN_API_KEY` is required for promo code management and activation listing endpoints
- `API_KEY` or `ADMIN_API_KEY` can be used for `POST /api/promocodes/:id/activations`

---

## Promo Codes

### Create Promo Code

`POST /api/promocodes`

**Request Body:**

| Field            | Type   | Required | Description                        |
| ---------------- | ------ | -------- | ---------------------------------- |
| code             | string | yes      | Unique promo code (1–64 chars, letters/numbers/`_`/`-` only) |
| discount         | number | yes      | Discount percentage (1–99)         |
| maxActivations   | number | yes      | Maximum number of activations (1–100000) |
| expiresAt        | string | yes      | ISO 8601 datetime with timezone    |

**Response `201 Created`:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "code": "SUMMER2025",
  "discount": 15,
  "maxActivations": 100,
  "currentActivations": 0,
  "expiresAt": "2025-09-01T00:00:00.000Z",
  "isActive": true,
  "createdAt": "2025-06-01T12:00:00.000Z",
  "updatedAt": "2025-06-01T12:00:00.000Z"
}
```

**Errors:**

| Code | Condition                              |
| ---- | -------------------------------------- |
| 401  | Missing or invalid API key             |
| 403  | Admin API key required                 |
| 400  | Validation failed (missing/bad fields) |
| 409  | Promo code with this code exists       |

---

### Get All Promo Codes

`GET /api/promocodes?page=1&limit=20`

**Query Parameters:**

| Param | Type   | Default | Description          |
| ----- | ------ | ------- | -------------------- |
| page  | number | 1       | Page number (from 1) |
| limit | number | 20      | Items per page (1–100) |

**Response `200 OK`:**

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "code": "SUMMER2025",
      "discount": 15,
      "maxActivations": 100,
      "currentActivations": 42,
      "expiresAt": "2025-09-01T00:00:00.000Z",
      "isActive": true,
      "createdAt": "2025-06-01T12:00:00.000Z",
      "updatedAt": "2025-06-01T12:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

`totalPages` is `0` when there are no results (`total = 0`).

**Errors:**

| Code | Condition                  |
| ---- | -------------------------- |
| 401  | Missing or invalid API key |
| 403  | Admin API key required     |

---

### Get Promo Code by ID

`GET /api/promocodes/:id`

**Response `200 OK`:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "code": "SUMMER2025",
  "discount": 15,
  "maxActivations": 100,
  "currentActivations": 42,
  "expiresAt": "2025-09-01T00:00:00.000Z",
  "isActive": true,
  "createdAt": "2025-06-01T12:00:00.000Z",
  "updatedAt": "2025-06-01T12:00:00.000Z"
}
```

**Errors:**

| Code | Condition      |
| ---- | -------------- |
| 401  | Missing or invalid API key |
| 403  | Admin API key required |
| 404  | Not found      |

---

### Deactivate Promo Code (Soft Delete)

`DELETE /api/promocodes/:id`

Sets `isActive = false`. Does not remove the record.

**Response `204 No Content`** — empty body. Returned whether the promo code was just deactivated or was already inactive (idempotent behavior).

**Errors:**

| Code | Condition      |
| ---- | -------------- |
| 401  | Missing or invalid API key |
| 403  | Admin API key required |
| 404  | Not found      |

---

## Activations

### Activate Promo Code

`POST /api/promocodes/:id/activations`

**Request Body:**

| Field | Type   | Required | Description              |
| ----- | ------ | -------- | ------------------------ |
| email | string | yes      | User email (valid format)|

**Response `201 Created`:**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "promocodeId": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "discount": 15,
  "activatedAt": "2025-06-15T14:30:00.000Z"
}
```

**Errors:**

| Code | Condition                                      |
| ---- | ---------------------------------------------- |
| 401  | Missing or invalid API key                     |
| 400  | Invalid email format                           |
| 404  | Promo code not found or deactivated            |
| 409  | This email already activated this promo code   |
| 410  | Promo code expired                             |
| 410  | Activation limit reached                       |
| 429  | Too many activation attempts                   |

---

### Get Activations for Promo Code

`GET /api/promocodes/:id/activations`

Returns activations ordered by `activatedAt` descending, newest first.

**Response `200 OK`:**

```json
{
  "data": [
    {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "email": "user@example.com",
      "activatedAt": "2025-06-15T14:30:00.000Z"
    }
  ]
}
```

**Errors:**

| Code | Condition      |
| ---- | -------------- |
| 401  | Missing or invalid API key |
| 403  | Admin API key required |
| 404  | Promo code not found |

---

## Common Error Response Format

All errors follow a unified structure:

```json
{
  "statusCode": 409,
  "message": "This email has already activated this promo code",
  "error": "Conflict"
}
```
