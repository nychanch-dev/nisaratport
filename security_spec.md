# Security Specification & Threat Model

## Data Invariants
1. Public visitors may read published portfolio configuration (`site_settings/profile`), published `portfolio_projects` (`isPublished == true`), and published `career_milestones` (`isPublished == true`).
2. Public visitors may submit a `ContactInquiry` (`inquiries/{inquiryId}`) ONLY with `status == 'new'`, `createdAt == request.time`, `updatedAt == request.time`, and strict field/length limits.
3. Public visitors and unverified users may NEVER read, list, update, or delete `inquiries` (PII protection) or `admins`, and may NEVER write to `site_settings`, `portfolio_projects`, or `career_milestones`.
4. Admin privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and either the verified bootstrapped owner email (`nychan.ch@gmail.com`) or an existing `/admins/{uid}` document.
5. `inquiries` creation enforces immutable `createdAt`, `name`, `company`, `contactEmail`, `message`, `lang` once created; admins may update only `status`, `adminNote`, and `updatedAt` (with `updatedAt == request.time`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/inquiries` (`get` or `list`) -> `PERMISSION_DENIED`.
2. Signed-in non-admin user attempts `list` on `/inquiries` -> `PERMISSION_DENIED`.
3. Signed-in user with matching admin email but `email_verified: false` -> `PERMISSION_DENIED`.
4. Public visitor submits inquiry with `status: 'reviewed'` instead of `'new'` -> `PERMISSION_DENIED`.
5. Public visitor submits inquiry with forged past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
6. Public visitor injects ghost field `isAdmin: true` into `inquiries` create payload -> `PERMISSION_DENIED`.
7. Public visitor submits 5,000-character message exceeding `maxLength: 2000` -> `PERMISSION_DENIED`.
8. Non-admin signed-in user attempts to write `/admins/{uid}` to escalate privilege -> `PERMISSION_DENIED`.
9. Non-admin signed-in user attempts to update `/site_settings/profile` -> `PERMISSION_DENIED`.
10. Public visitor attempts to list unpublished `portfolio_projects` (`isPublished == false`) -> `PERMISSION_DENIED`.
11. Unauthenticated or non-admin user writes invalid path ID (e.g. >128 chars or special characters) -> `PERMISSION_DENIED`.
12. Admin update on `inquiries` attempts to mutate `createdAt` -> `PERMISSION_DENIED`.
