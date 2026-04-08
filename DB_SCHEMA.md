# Database Schema — Promo Code System

PostgreSQL 16+

---

## Table: `promocodes`

| Column           | Type                     | Constraints                          |
| ---------------- | ------------------------ | ------------------------------------ |
| id               | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() |
| code             | VARCHAR(64)              | NOT NULL, UNIQUE                     |
| discount         | INTEGER                  | NOT NULL, CHECK (discount BETWEEN 1 AND 99) |
| max_activations  | INTEGER                  | NOT NULL, CHECK (max_activations > 0)|
| expires_at       | TIMESTAMPTZ              | NOT NULL                             |
| is_active        | BOOLEAN                  | NOT NULL, DEFAULT true               |
| created_at       | TIMESTAMPTZ              | NOT NULL, DEFAULT now()              |
| updated_at       | TIMESTAMPTZ              | NOT NULL, DEFAULT now()              |

### Indexes

- `UQ_promocodes_code` — UNIQUE on `code` (implicit from constraint)

---

## Table: `activations`

| Column        | Type                     | Constraints                              |
| ------------- | ------------------------ | ---------------------------------------- |
| id            | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid()   |
| promocode_id  | UUID                     | NOT NULL, FOREIGN KEY → promocodes(id)   |
| email         | VARCHAR(255)             | NOT NULL                                 |
| activated_at  | TIMESTAMPTZ              | NOT NULL, DEFAULT now()                  |

### Indexes

- `UQ_activations_promocode_email` — UNIQUE on `(promocode_id, email)` — enforces one activation per email per promo code at DB level
- `IDX_activations_promocode_id` — on `promocode_id` — speeds up activation count queries and joins

---

## Relationships

```
promocodes (1) ──── (*) activations
       id  ◄────────  promocode_id
```

---

## Concurrency Notes

The activation endpoint must use a transaction with `SELECT ... FOR UPDATE` on the `promocodes` row to prevent race conditions when multiple requests try to activate the same promo code simultaneously. The unique composite index on `(promocode_id, email)` serves as a final safety net against duplicate activations.

---

## DDL Reference

```sql
CREATE TABLE promocodes (
    id                UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    code              VARCHAR(64)     NOT NULL UNIQUE,
    discount          INTEGER         NOT NULL CHECK (discount BETWEEN 1 AND 99),
    max_activations   INTEGER         NOT NULL CHECK (max_activations > 0),
    expires_at        TIMESTAMPTZ     NOT NULL,
    is_active         BOOLEAN         NOT NULL DEFAULT true,
    created_at        TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ     NOT NULL DEFAULT now()
);

CREATE TABLE activations (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    promocode_id    UUID            NOT NULL REFERENCES promocodes(id) ON DELETE RESTRICT,
    email           VARCHAR(255)    NOT NULL,
    activated_at    TIMESTAMPTZ     NOT NULL DEFAULT now(),
    CONSTRAINT uq_activations_promocode_email UNIQUE (promocode_id, email)
);

CREATE INDEX idx_activations_promocode_id ON activations(promocode_id);
```
