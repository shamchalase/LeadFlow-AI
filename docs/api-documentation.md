# LeadFlow AI — REST API Documentation

Interactive Swagger/OpenAPI UI is served by the running backend at:
- `http://localhost:5000/api-docs`
- OpenAPI JSON: `http://localhost:5000/api-docs.json`

## Standard Response Envelope

**Success:**
```json
{
  "success": true,
  "message": "Lead created successfully",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "body.email", "message": "Invalid email" }]
}
```

## Endpoints Summary (`/api/v1`)

- **Auth (`/auth`)**: `POST /register`, `POST /register-invited`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /forgot-password`, `POST /reset-password`, `POST /verify-email`, `POST /change-password`, `GET /me`
- **Users (`/users`)**: `GET /`, `PATCH /me`, `POST /invite`, `PATCH /:id`, `DELETE /:id`, `DELETE /invitations/:id`
- **Organizations (`/organizations`)**: `GET /current`, `PATCH /current`, `POST /current/logo`, `GET /current/audit-logs`, `GET /platform/overview` (Super Admin), `PATCH /platform/:id/status` (Super Admin), `GET /platform/audit-logs` (Super Admin)
- **Leads (`/leads`)**: `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /bulk/assign`, `PATCH /bulk/status`, `POST /import/csv`, `GET /export/csv`
- **Activities (`/activities`)**: `GET /recent`, `GET /lead/:leadId`, `POST /lead/:leadId`
- **Pipeline (`/pipeline`)**: `GET /board`, `PATCH /move`
- **Tasks (`/tasks`)**: `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`
- **AI (`/ai`)**: `GET /status`, `PATCH /settings`, `POST /email-draft`, `POST /lead-summary`, `POST /follow-up-suggestion`, `POST /qualify-lead`, `POST /whatsapp-draft`, `POST /sales-assistant`
- **Email (`/email`)**: `GET /templates`, `GET /logs`, `POST /send`, `POST /logs/:id/retry`, `PUT /smtp-config`
- **WhatsApp (`/whatsapp`)**: `GET /webhook`, `POST /webhook`, `GET /status`, `GET /templates`, `GET /logs`, `POST /send`, `POST /mock-inbound`, `PUT /config`
- **Chat (`/chat`)**: `GET /conversations`, `POST /conversations`, `GET /conversations/:id/messages`, `POST /conversations/:id/messages`, `PATCH /conversations/:id/read`
- **Notifications (`/notifications`)**: `GET /`, `PATCH /:id/read`, `PATCH /read-all`
- **Analytics (`/analytics`)**: `GET /dashboard`, `GET /export/csv`, `GET /export/pdf`
- **Subscriptions (`/subscriptions`)**: `GET /plans`, `GET /current`, `POST /cancel`, `PATCH /plans/:code` (Super Admin)
- **Payments (`/payments`)**: `POST /checkout`, `POST /verify`, `POST /webhooks/stripe`, `POST /webhooks/razorpay`
- **Integrations (`/integrations`)**: `GET /overview`
