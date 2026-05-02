# Notification System Design

## Stage 1 — API Design Overview

A notification system sends real-time alerts to users via Email, SMS, or In-App channels.

### REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /notify | Send a notification |
| GET | /notifications/:userId | Get user notifications |
| PATCH | /notifications/:id/read | Mark as read |

### Request Body (POST /notify)
```json
{ "type": "email", "userId": "123", "message": "You got a placement!" }
```

## Stage 2 — Architecture & DB Schema

**Flow:** User → API Service → Message Queue → Worker → Notification Provider

**DB Schema (notifications table):**
- id, userId, type, message, isRead, notificationType (enum: Event/Result/Placement), createdAt

## Stage 3 — SQL Optimization

Original slow query:
```sql
SELECT * FROM notifications WHERE studentID = 1042 AND isRead = false ORDER BY createdAt DESC;
```
**Problems:** `SELECT *` fetches all columns; no index on `studentID + isRead`.

**Fix:** Add composite index: `CREATE INDEX idx_student_unread ON notifications(studentID, isRead, createdAt DESC);`
Select only needed columns. Estimated cost drops from O(n) full scan to O(log n).

## Stage 4 — Pagination & Caching

To handle DB overload on every page load:
- Use **cursor-based pagination** (not offset) for consistent performance
- Add **Redis cache** with 30s TTL for notifications per user
- Tradeoff: cache may show slightly stale data, but reduces DB load by ~90%

## Stage 5 — Bulk Notify Redesign

Original pseudocode fails because `send_email` is synchronous — if it fails at student 200, all remaining students miss notifications.

**Fix:**
- Push each student notification as a job to a **message queue (BullMQ/RabbitMQ)**
- Workers process jobs independently with retry logic
- DB save and email send happen in separate steps — failure in one doesn't block the other

## Stage 6 — Priority Inbox

To show top 10 most important unread notifications:
- Score = weight(type) + recency_factor
  - Placement=3, Result=2, Event=1
  - recency_factor = 1/(hours_since_sent + 1)
- Sort by score descending, return top 10
- As new notifications arrive, re-score and update