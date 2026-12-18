cat > docs/collection-diagram.md <<'EOF'
# Quota-Limited Request Management System
## Database Collection Documentation and Relationship Diagram

This document explains the MongoDB database structure used in the Quota-Limited Request Management System. It describes the implemented collections, their fields, relationships, and quota management workflow.

**Database:** MongoDB Atlas  
**ODM:** Mongoose  
**Implemented collections:** `users`, `quotas`, `requests`

> **Important:** USER and ADMIN accounts are stored in the same `users` collection. Yearly quota information is stored separately in `quotas`. The collections `audit_logs`, `quota_history`, `notifications`, and `system_config` are possible future enhancements only; they are not implemented in the current backend.

---

# 1. Database Overview

The system uses MongoDB to persist user accounts, yearly quota allocations, and submitted requests.

| Collection | Mongoose Model | Purpose |
|---|---|---|
| `users` | `User` | Stores user and admin accounts, authentication details, and roles. |
| `quotas` | `Quota` | Stores each user's yearly quota limit and usage. |
| `requests` | `Request` | Stores submitted requests, their status, and quota-related references. |

## 1.1 Why USER and ADMIN share one collection

The application does not maintain separate collections for users and administrators. Both account types are stored in `users`.

The `role` field determines the account's permissions:
- `USER`: Can view quota details, submit requests, and view request history.
- `ADMIN`: Can manage user quotas, review requests, and view usage reports.

## 1.2 Why quota is stored separately

The `quotas` collection stores quota information for each user and year. This allows the system to maintain separate quota records for different years.

A unique index on `user` and `year` prevents duplicate quota records for the same user in the same year.

---

# 2. Detailed Explanation of Each Collection

## 2.1 Users Collection

**Collection name:** `users`  
**Mongoose model:** `User`

The `users` collection stores registered USER and ADMIN accounts, login information, role, and token version.

| Field | Data Type | Key / Rule | Purpose |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique account identifier. |
| `name` | String | Required, trimmed | Account holder's name. |
| `email` | String | Required, unique, lowercase, trimmed | Login email address. |
| `password` | String | Required | Stores the hashed password. |
| `role` | String | `USER` or `ADMIN`; default `USER` | Determines account permissions. |
| `tokenVersion` | Number | Default `0` | Supports JWT invalidation during logout. |
| `createdAt` | Date | Automatic | Account creation timestamp. |
| `updatedAt` | Date | Automatic | Last account update timestamp. |

**Important:** `quotaLimit` and `quotaUsed` are not fields in the current User model. They are stored in the separate `quotas` collection.

## 2.2 Quotas Collection

**Collection name:** `quotas`  
**Mongoose model:** `Quota`

The `quotas` collection stores the yearly quota allocation and usage for each user.

| Field | Data Type | Key / Rule | Purpose |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique quota record identifier. |
| `user` | ObjectId | Foreign reference to `users`; required | Identifies the quota owner. |
| `year` | Number | Required | Year for which the quota is assigned. |
| `quotaLimit` | Number | Required, minimum `0` | Maximum number of requests allowed for that year. |
| `quotaUsed` | Number | Default `0`, minimum `0` | Number of quota units currently used. |
| `createdAt` | Date | Automatic | Quota record creation timestamp. |
| `updatedAt` | Date | Automatic | Last quota record update timestamp. |

**Unique index:** `{ user: 1, year: 1 }`

This ensures that one user cannot have multiple quota records for the same year.

**Remaining quota calculation:**

`remainingQuota = quotaLimit - quotaUsed`

## 2.3 Requests Collection

**Collection name:** `requests`  
**Mongoose model:** `Request`

The `requests` collection stores requests submitted by users, their current status, administrator actions, and quota tracking information.

| Field | Data Type | Key / Rule | Purpose |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique request identifier. |
| `user` | ObjectId | Foreign reference to `users`; required | Identifies the user who submitted the request. |
| `title` | String | Required, trimmed | Request title. |
| `description` | String | Required, trimmed | Details of the request. |
| `status` | String | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`; default `PENDING` | Current request status. |
| `approvedBy` | ObjectId | Reference to `users`; default `null` | Administrator who approved the request. |
| `approvedAt` | Date | Default `null` | Approval timestamp. |
| `rejectedBy` | ObjectId | Reference to `users`; default `null` | Administrator who rejected the request. |
| `rejectedAt` | Date | Default `null` | Rejection timestamp. |
| `cancelledBy` | ObjectId | Reference to `users`; default `null` | Administrator who cancelled the request. |
| `cancelledAt` | Date | Default `null` | Cancellation timestamp. |
| `quotaYear` | Number | Default `null` | Year of the quota used for this request. |
| `quotaRecord` | ObjectId | Reference to `quotas`; default `null` | Identifies the quota record associated with the request. |
| `quotaDeducted` | Boolean | Default `false` | Indicates whether quota is currently deducted for the request. |
| `createdAt` | Date | Automatic | Request creation timestamp. |
| `updatedAt` | Date | Automatic | Last request update timestamp. |

---

# 3. Primary Key and Reference Relationships

MongoDB automatically generates an `_id` field for each document. The application uses ObjectId references to connect related documents.

| Field | Collection | References | Relationship |
|---|---|---|---|
| `quotas.user` | `quotas` | `users._id` | Each quota belongs to one user. |
| `requests.user` | `requests` | `users._id` | Each request belongs to one user. |
| `requests.quotaRecord` | `requests` | `quotas._id` | A request refers to its associated yearly quota record. |
| `requests.approvedBy` | `requests` | `users._id` | References the approving administrator. |
| `requests.rejectedBy` | `requests` | `users._id` | References the rejecting administrator. |
| `requests.cancelledBy` | `requests` | `users._id` | References the cancelling administrator. |

---

# 4. Relationship Explanation

## 4.1 One-to-Many: Users and Quotas

One user can have multiple quota records, generally one for each year. Each quota record belongs to one user.

Example:
- User A — 2026 quota
- User A — 2027 quota

## 4.2 One-to-Many: Users and Requests

One user can submit multiple requests. Each request belongs to one user.

## 4.3 One-to-Many: Quotas and Requests

One yearly quota record can be associated with multiple requests. Each request references the quota record used for its quota tracking.

## 4.4 Administrator References

An administrator is also a document in the `users` collection. The `approvedBy`, `rejectedBy`, and `cancelledBy` fields refer to the administrator who performed the corresponding action.

---

# 5. Quota Management Workflow

The system maintains yearly quota usage and prevents users from exceeding their assigned limit.

1. The ADMIN assigns a yearly quota to a user.
2. The USER submits a request.
3. The system checks the user's available quota for the current year.
4. If quota is available, the request is created with `PENDING` status and the quota is reserved by increasing `quotaUsed`.
5. The ADMIN reviews the pending request.
6. If approved, the request status changes to `APPROVED`. The quota is not deducted a second time.
7. If rejected, the reserved quota is restored.
8. If an approved request is cancelled by the ADMIN, the deducted quota is restored.

If no quota remains, the system prevents further request submission.

---

# 6. Complete MongoDB ER Diagram

The following diagram represents the three collections implemented in the current backend.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        String name
        String email UK
        String password
        String role
        Number tokenVersion
        Date createdAt
        Date updatedAt
    }

    QUOTAS {
        ObjectId _id PK
        ObjectId user FK
        Number year UK
        Number quotaLimit
        Number quotaUsed
        Date createdAt
        Date updatedAt
    }

    REQUESTS {
        ObjectId _id PK
        ObjectId user FK
        String title
        String description
        String status
        ObjectId approvedBy FK
        Date approvedAt
        ObjectId rejectedBy FK
        Date rejectedAt
        ObjectId cancelledBy FK
        Date cancelledAt
        Number quotaYear
        ObjectId quotaRecord FK
        Boolean quotaDeducted
        Date createdAt
        Date updatedAt
    }

    USERS ||--o{ QUOTAS : "has yearly quotas"
    USERS ||--o{ REQUESTS : "submits"
    USERS o|--o{ REQUESTS : "approves"
    USERS o|--o{ REQUESTS : "rejects"
    USERS o|--o{ REQUESTS : "cancels"
    QUOTAS ||--o{ REQUESTS : "tracks quota usage"