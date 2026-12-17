# LeadFlow AI — PostgreSQL Database Design & Relationships

All data is stored in **PostgreSQL** via **Prisma ORM** ([backend/prisma/schema.prisma](../backend/prisma/schema.prisma)) using UUID primary keys, strict foreign keys, `createdAt`/`updatedAt` timestamps, and composite tenant indexes on `organizationId`.

## Tables (18 Relational Models including Join Table)

1. **`Organization`**: Tenant root (`name`, `slug` unique, `status`, `planCode`, `ownerId`, AI & preference columns).
2. **`User`**: Belongs to `Organization` (`email` unique, `passwordHash`, `role`, `refreshTokens` JSONB, `isActive`, `isOnline`). Index: `(organizationId, role)`.
3. **`Invitation`**: Pending team invites scoped to `organizationId` (`tokenHash`, `expiresAt`, `status`).
4. **`Lead`**: Core CRM prospect (`organizationId`, `fullName`, `email`, `phone`, `source`, `status`, `priority`, `budget`, `assignedToId` -> `User`, `createdById` -> `User`, `whatsappOptIn`, `isArchived`). Indexes: `(organizationId, status, createdAt)`, `(organizationId, assignedToId, status)`, `(organizationId, email)`, `(organizationId, phone)`.
5. **`LeadActivity`**: Timeline of status changes, notes, calls, emails, WhatsApp, and tasks linked to `Organization` + `Lead`.
6. **`Pipeline`**: Sales pipeline stages per `Organization` (`New`, `Contacted`, `Interested`, `Qualified`, `Negotiation`, `Converted`, `Lost`).
7. **`Task`**: Follow-ups & reminders linked to `Organization`, `assignedToId` -> `User`, optional `leadId` -> `Lead`, `dueDate`, `reminderAt`, `reminderSent`.
8. **`Conversation`** & **`ConversationParticipant`**: Internal chat threads (`direct` | `group`) with normalized many-to-many join table.
9. **`Message`**: Chat messages belonging to `Conversation` + `Organization`, with `senderId` and `readBy` string array.
10. **`Notification`**: Real-time user alerts (`organizationId`, `userId`, `type`, `isRead`).
11. **`Plan`**: SaaS subscription tiers (`free`, `basic`, `pro`, `enterprise`) with `limits` JSONB.
12. **`Subscription`**: 1-to-1 with `Organization` (`planCode`, `status`, `billingCycle`, `currentPeriodEnd`).
13. **`Payment`**: Billing orders & verified transactions (`organizationId`, `subscriptionId`, `providerOrderId` unique, `status`, `verifiedViaWebhook`).
14. **`EmailLog`**: Outgoing customer emails (`organizationId`, `leadId`, `sentById`, `status`, `retryCount`).
15. **`WhatsAppLog`**: Outbound/inbound WhatsApp logs (`organizationId`, `leadId`, `providerMode`, `status`).
16. **`AuditLog`**: Security & administrative trail (`organizationId`, `actorId`, `action`, `resourceType`).
17. **`Integration`**: Per-org SMTP & WhatsApp config (`@@unique([organizationId, provider])`) with AES-256-GCM `encryptedSecrets`.

## Relationship Diagram

```text
Organization (1) ──< (N) User
Organization (1) ──< (N) Lead ──< (N) LeadActivity
Organization (1) ──< (N) Task >── (0..1) Lead
Organization (1) ──< (N) Conversation ──< (N) ConversationParticipant >── User
Conversation (1) ──< (N) Message
Organization (1) ── (1) Subscription ──< (N) Payment
Organization (1) ──< (N) Integration / EmailLog / WhatsAppLog / AuditLog / Invitation
User (1) ──< (N) Notification
```
