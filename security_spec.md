# Security Specification: TaxDesk Firestore Security Rules

## Data Invariants
1. **A Taxpayer Entity belongs to a User**: An Entity cannot be created, modified, or read by anyone except its owner (`userId == request.auth.uid`).
2. **A Task belongs to a User**: A Task cannot be created, modified, or read by anyone except its owner (`userId == request.auth.uid`).
3. **Task to Entity Referential Integrity**: To prevent orphaned or poisoned tasks, any created Task must reference an Entity that exists and is owned by the same user (`get(/databases/$(database)/documents/entities/$(incoming().entityId)).data.userId == request.auth.uid`).
4. **Immutable Fields**:
   - `id` and `createdAt` are immutable for both Entity and Task.
   - `userId` is immutable and must match the authenticated user.
   - `entityId` of a Task is immutable after creation.
5. **Timestamp Validation**: `createdAt` and `updatedAt`/`completedAt` timestamps must match the server-generated `request.time` or be correctly based on operations. Wait, in firestore, we will map JS `Epoch millis` numeric values to numbers, but we can validate numeric values or verify they are numbers of safe length.
6. **Controlled Status Transitions**: Status must be one of the enum values: `["belum", "proses", "selesai", "terlambat"]`. Changes to status are validated.

---

## The "Dirty Dozen" Payloads

Here are 12 JSON payloads designed to break authorization, schemas, types, and state transitions to verify our security fortress:

### 1. Identity Spoofing - Assigning records to another user
```json
{
  "id": "ent-spoof",
  "userId": "other_attacker_user_id",
  "name": "PT Hacker",
  "type": "PT",
  "npwp": "01.222.333.4-012.000",
  "createdAt": 1720000000000
}
```

### 2. State Shortcutting - Force completing an uncompleted worksheet with empty structures
```json
{
  "id": "task-shortcut",
  "userId": "victim_user_id",
  "entityId": "ent-1",
  "title": "Unearned Completion",
  "category": "PPH_21",
  "periodType": "bulanan",
  "periodeLabel": "Juni 2026",
  "status": "selesai",
  "isRecurring": true,
  "recurringTemplate": false,
  "prioritas": "tinggi",
  "worksheet": { "checklist": [], "formData": {} },
  "createdAt": 1720000000000,
  "updatedAt": 1720000000000
}
```

### 3. Missing Fields/Schema Breaking - Creating an Entity with missing required field `'npwp'`
```json
{
  "id": "ent-broken-schema",
  "userId": "user_id",
  "name": "PT Broken NPWP",
  "type": "PT",
  "createdAt": 1720000000000
}
```

### 4. Ghost Field Injection - Appending unrequested attributes (`isAdmin: true`)
```json
{
  "id": "ent-ghost",
  "userId": "user_id",
  "name": "PT Ghost",
  "type": "PT",
  "npwp": "01.222.333.4-012.000",
  "isAdmin": true,
  "createdAt": 1720000000000
}
```

### 5. ID Poisoning - Creating an Entity with an excessively long or invalid characters path ID
```json
// Path: entities/$$$___HACKED___$$$
{
  "id": "$$$___HACKED___$$$",
  "userId": "user_id",
  "name": "PT Poisoned ID",
  "type": "PT",
  "npwp": "01.222.333.4-012.000",
  "createdAt": 1720000000000
}
```

### 6. Value Type Poisoning - Writing wrong string types to `createdAt`
```json
{
  "id": "ent-poison-type",
  "userId": "user_id",
  "name": "PT Poison Type",
  "type": "PT",
  "npwp": "01.222.333.4-012.000",
  "createdAt": "yesterday"
}
```

### 7. Non-existent Entity Pairing - Associating a Task with a random bogus `entityId`
```json
{
  "id": "task-bogus-relation",
  "userId": "user_id",
  "entityId": "nonexistent-entity-id",
  "title": "Orphan Task",
  "category": "PPH_21",
  "periodType": "bulanan",
  "periodeLabel": "Juni 2026",
  "status": "belum",
  "isRecurring": true,
  "recurringTemplate": false,
  "prioritas": "tinggi",
  "worksheet": { "checklist": [], "formData": {} },
  "createdAt": 1720000000000,
  "updatedAt": 1720000000000
}
```

### 8. Denial of Wallet (Size Exhaustion) - Creating an Entity with massive keterangan block exceeding 1MB limit check
```json
{
  "id": "ent-large",
  "userId": "user_id",
  "name": "PT Mega Data",
  "type": "PT",
  "npwp": "01.222.333.4-012.000",
  "keterangan": "...(150,000 characters of junk to stress memory and cost standard write volumes)...",
  "createdAt": 1720000000000
}
```

### 9. Illegal Enum Breakout - Setting `category` to an invalid tax form name like `"PPH_99"`
```json
{
  "id": "task-bad-enum",
  "userId": "user_id",
  "entityId": "ent-1",
  "title": "Injected Category Task",
  "category": "PPH_99",
  "periodType": "bulanan",
  "periodeLabel": "Juni 2026",
  "status": "belum",
  "isRecurring": true,
  "recurringTemplate": false,
  "prioritas": "tinggi",
  "worksheet": { "checklist": [], "formData": {} },
  "createdAt": 1720000000000,
  "updatedAt": 1720000000000
}
```

### 10. Immutability Violation - Stealing an existing Task and changing `userId` or `entityId` during update
```json
{
  "id": "task-existing",
  "userId": "stolen_user_id",
  "entityId": "new_unauthorized_entity_id",
  "title": "Stolen Task",
  "category": "PPH_21",
  "periodType": "bulanan"
}
```

### 11. Cross-Tenant Query Scraping - Listing all tasks without specifying own `userId` boundary
```javascript
// Query attempt: db.collection("tasks").get()
// Expect authorization REJECTION because rules enforce list filters based on ownerId / userId.
```

### 12. Token Email Verification Bypass - Attempting writes with an unverified Google account
```javascript
// Auth token: { uid: "attacker", email: "unverified@gmail.com", email_verified: false }
// Expect PERMISSION_DENIED.
```

---

## Test Verification Suite (firestore.rules.test.ts)

We'll deploy these rules using Firebase Emulator-like test setups in modern server environments or specify the rules directly mapping the strict conditions. 
Our rules will be formatted in `firestore.rules`.
