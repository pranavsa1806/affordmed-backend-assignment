# Notification System Design

## Stage 1

### API Design

A notification system sends real-time updates to students about Placements, Events, and Results.

### REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/notifications | Send a notification |
| GET | /api/notifications/:studentId | Get all notifications for a student |
| PATCH | /api/notifications/:id/read | Mark notification as read |
| DELETE | /api/notifications/:id | Delete a notification |

### Request Body — POST /api/notifications

{
  "studentId": "123",
  "type": "email",
  "notificationType": "Placement",
  "message": "You have a placement drive tomorrow"
}

### Response — GET /api/notifications/:studentId

{
  "notifications": [
    {
      "ID": "d146095a-0d86-4a34-9e69-3900a14576bc",
      "Type": "Result",
      "Message": "mid-sem",
      "Timestamp": "2026-04-22 17:51:30"
    }
  ]
}

### Real-time Mechanism

Use WebSockets (Socket.io) for real-time push notifications to the frontend.
- Server emits events to connected students instantly
- Fallback to polling if WebSocket connection drops

---

## Stage 2

### Architecture

Flow: Student App → API Service → Message Queue → Worker → Notification Provider

Student App
     |
     v
API Service (Express)
     |
     v
Message Queue (BullMQ + Redis)
     |
     v
Worker Processes
    /         \
Email API   In-App WebSocket

### DB Schema

notifications table:

| Column           | Type      | Description              |
|------------------|-----------|--------------------------|
| id               | UUID      | Primary key              |
| studentId        | VARCHAR   | Target student           |
| type             | ENUM      | email, in-app            |
| notificationType | ENUM      | Event, Result, Placement |
| message          | TEXT      | Notification content     |
| isRead           | BOOLEAN   | Read status              |
| createdAt        | TIMESTAMP | Creation time            |

### Persistent Storage Choice: PostgreSQL

- Structured data with clear relationships
- Supports indexing for fast queries
- ACID compliant for reliable notification delivery
- Scales well with read replicas for high traffic

REST API endpoints designed in Stage 1 map directly to CRUD operations on this table.

---

## Stage 3

### Query Analysis

Original slow query:

SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;

### Why is this slow?

- SELECT * fetches all columns including large text fields unnecessarily
- No index on studentID or isRead — causes full table scan on 5,000,000 rows
- Full table scan cost: O(n) where n = 5,000,000 — very expensive

### Is adding indexes on every column a good idea?

No. Adding indexes on every column is bad advice because:
- Each index slows down INSERT and UPDATE operations
- Indexes consume extra disk space
- Only columns used in WHERE or ORDER BY clauses need indexes

### Fix — Add composite index:

CREATE INDEX idx_student_unread
ON notifications(studentID, isRead, createdAt DESC);

### Optimized query:

SELECT id, message, notificationType, createdAt
FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC
LIMIT 20;

Cost drops from O(n) full scan to O(log n) index lookup.

### Query — Students with Placement notification in last 7 days:

SELECT DISTINCT studentID
FROM notifications
WHERE notificationType = 'Placement'
AND createdAt >= NOW() - INTERVAL '7 days';

---

## Stage 4

### Problem

DB is being queried on every page load for every student causing overload.

### Solution 1: Redis Caching (Recommended)

- Cache each student's notifications with 30 second TTL
- On page load: check cache first, only hit DB on cache miss
- Tradeoff: notifications may be up to 30 seconds stale, but DB load drops by 90%

### Solution 2: Cursor-based Pagination

- Instead of loading all notifications, load 20 at a time
- Use cursor (last seen ID) instead of OFFSET for consistent performance
- Tradeoff: slightly more complex frontend logic, but DB queries are much lighter

### Solution 3: Read Replicas

- Route all read queries to replica DB
- Write queries go to primary DB
- Tradeoff: slight replication lag, but primary DB is no longer overwhelmed

Best approach: Combine all three — cache + pagination + read replicas.

---

## Stage 5

### Problem with original implementation

function notify_all(student_ids, message):
    for student_id in student_ids:
        send_email(student_id, message)
        save_to_db(student_id, message)
        push_to_app(student_id, message)

### Shortcomings

- Synchronous loop — if send_email fails at student 200, all remaining 49800 students are skipped
- No retry mechanism — failed emails are lost forever
- DB save and email are tightly coupled — if email fails, DB still saves causing inconsistency
- 50000 sequential API calls will time out

### Redesigned Solution

Push each student notification as an independent job to a message queue.
Workers process jobs independently with automatic retry on failure.
DB save happens inside the worker after successful delivery confirmation.
Failed jobs go to a dead-letter queue for manual review.

### Revised Pseudocode

function notify_all(student_ids, message):
    for student_id in student_ids:
        queue.add('notify', { student_id, message }, { attempts: 3, backoff: 2000 })

worker.process('notify', async (job) => {
    student_id = job.data.student_id
    message = job.data.message
    await send_email(student_id, message)
    await save_to_db(student_id, message)
    await push_to_app(student_id, message)
})

### Should DB save and email happen together?

No. DB save should happen after successful email delivery.
If email fails and DB already saved, student never got notified but system thinks they did.
Queue and worker pattern ensures both succeed or both retry together.

---

## Stage 6

### Priority Inbox — Top 10 Unread Notifications

### Scoring Algorithm

Priority score is calculated based on notification type and recency:

- Placement = weight 3
- Result = weight 2
- Event = weight 1
- recencyFactor = 1 divided by (hours since notification + 1)
- finalScore = typeWeight + recencyFactor

### Implementation

function calculateScore(notification) {
    const typeWeight = { 'Placement': 3, 'Result': 2, 'Event': 1 };
    const hoursOld = (Date.now() - new Date(notification.Timestamp)) / 3600000;
    const recencyFactor = 1 / (hoursOld + 1);
    return (typeWeight[notification.Type] || 1) + recencyFactor;
}

async function getTopNotifications(n = 10) {
    const res = await axios.get('http://20.207.122.201/evaluation-service/notifications', {
        headers: { Authorization: 'Bearer TOKEN' }
    });
    const notifications = res.data.notifications;
    return notifications
        .map(n => ({ ...n, score: calculateScore(n) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, n);
}

### API Endpoint

GET /api/notifications/top
Returns top 10 priority notifications fetched from external API, scored and sorted.

### Handling new notifications efficiently

- Use Redis sorted set ZADD with score for O(log n) insertion
- Top 10 retrieved with ZREVRANGE in O(log n)
- No need to re-sort entire list on every new notification
- As new notifications arrive, old ones naturally drop out of top 10

### Scalability

- Scores computed once on insertion, not on every fetch
- Redis sorted set handles millions of entries efficiently
- Horizontal scaling by adding more worker instances