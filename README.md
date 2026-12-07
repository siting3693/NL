# NL BizFlow

NL BizFlow is a service business management platform. This repository includes
the project foundation, design system, marketing landing page, and Phase 4
Google-only authentication foundation.

## Prerequisites

- Node.js 22 LTS or newer
- npm 10 or newer
- A Firebase project for configured development
- Firebase Spark plan is sufficient for Authentication and Cloud Firestore
- JDK 21 or newer is required only for Firestore Emulator tests

## Installation

```powers
npm install
cp .env.example .env.local
```

On Windows PowerShell, `Copy-Item .env.example .env.local` can be used instead
of `cp`.

## Environment variables

Copy `.env.example` to `.env.local` and supply the values from the Firebase
project settings. Variables beginning with `NEXT_PUBLIC_` are browser-safe and
will be included in the client bundle.

Required browser variables:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Optional browser variable:

- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` (only when Storage is enabled)

Server-only Admin SDK configuration uses one of these approaches:

1. Set `GOOGLE_APPLICATION_CREDENTIALS` to a local credentials JSON path.
2. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
   `FIREBASE_PRIVATE_KEY`. Preserve newline escapes in the private-key value.

Do not commit `.env.local`, credentials JSON, private keys, or tokens.

## Firebase setup

The central client module is in `src/lib/firebase/client.ts`. Authentication
and Cloud Firestore initialize independently of Firebase Storage. Storage is
initialized only when `getFirebaseStorage()` is explicitly requested and the
optional `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` is configured.

Firebase Storage is not enabled for this Spark-plan project. Firebase Storage
requires upgrading the Firebase project to the Blaze plan; do not enable or
request it unless that billing-plan decision is changed. Requesting Storage
without a configured bucket throws a clear configuration error. No alternative
storage provider is used.

The Admin SDK module is in `src/lib/firebase/admin.ts`. It is server-only and
must never be imported by client components.

If required Firebase configuration is missing, the client and server modules
fail with actionable messages instead of pretending that Firebase is
connected. The Storage bucket is not required for Authentication or Firestore.

Deploy Firestore rules and the business listing index to the selected Firebase
project before using the business workflow:

```powers
npx firebase deploy --only firestore:rules,firestore:indexes --project <firebase-project-id>
```

## Authentication setup

Enable the Google provider in **Firebase Console > Authentication > Sign-in
method**. Add `localhost` and the deployed origin to the authorised domains.
This application uses one global Firebase Authentication project and does not
configure email/password authentication or Firebase Auth tenants.

Authentication begins in `/sign-in`. The browser obtains a Firebase ID token,
requests a CSRF token, and sends the ID token to `/api/auth/session`. The
server verifies the ID token, creates a 14-day Firebase session cookie named
`nlbf_session`, verifies the resulting session cookie, and persists a minimal
`users/{uid}` profile through the Firebase Admin SDK.

The marketing page remains public. `/account` is a server-guarded foundation
page. `/api/admin/status` demonstrates 401 versus 403 handling for the
platform administrator claim.

### Session and CSRF security

- Session cookies are `HttpOnly`, use `SameSite=Lax`, use `Secure` in production,
  have path `/`, and expire after 14 days.
- Session cookies are verified with revocation checks.
- Session creation requires a signed, HMAC-backed double-submit CSRF token.
- Set server-only `CSRF_SECRET` to at least 32 bytes of cryptographically
  random data; authentication endpoints return unavailable if it is missing or
  too short.
- The CSRF cookie is named `nlbf_csrf`; the browser sends the matching token
  through `x-csrf-token`. CSRF validation is independent of `SameSite`.
- Logout uses the same CSRF validation and only clears the application session.
  It does not globally revoke unrelated Firebase refresh tokens.

### Firestore profile security

The `firestore.rules` file permits a signed-in user to read only their own
`users/{uid}` document. Profile writes are denied to browser clients because
profile timestamps and identity fields are written server-side through the
Admin SDK. The Admin SDK bypasses rules, so application code performs the
trusted identity checks.

## Business registration

Authenticated owners can register multiple businesses at
`/account/businesses`. Each business has one owner derived from the verified
server session, and all business reads and writes go through server-side
handlers. Request data cannot set the owner, administrator role, or business
status.

Business records are stored in `businesses/{businessId}`. A separate
`businessSlugs/{slug}` document reserves each normalized URL in the same
Firestore transaction as business creation. Slugs are immutable and remain
reserved permanently, including after soft deletion. Deletion marks a record
inactive; it does not restore or physically remove data. Repeated creation
requests use owner-scoped idempotency keys, with the key, business record, and
slug reservation written transactionally.

The business profile includes its name, description, category, contact email
and phone, address, and IANA timezone. Firestore client access remains
default-deny for business and slug documents; server handlers check ownership
for every operation. This feature uses Cloud Firestore and does not require
Firebase Storage or Blaze billing.

## Administrator provisioning

Administrators are assigned manually. Set trusted server credentials and run:

```powers
npm run admin:provision -- <firebase-uid>
```

The script verifies the UID exists, reads existing custom claims, and changes
only `platformAdmin: true`. It never exposes credentials and has no browser
entry point. Do not commit a service-account JSON file or private key.

After a claim is changed, the user must obtain a refreshed ID token and create
a new session, normally by signing out and signing in again.

## Development

```powers
npm run dev
```

Open `http://localhost:3000`.

## Quality checks

```powers
npm run typecheck
npm run lint
npm run build
npm run start
npm run test
```

Authentication and business route tests use local unit tests and
dependency-injected handlers. They do not contact Firebase or prove live
Google Sign-In behavior. Firestore transaction and client-rules tests use the
local Firebase Emulator Suite and run separately:

```powers
npm run test:emulator
```

The emulator uses the demo project ID `demo-nl-bizflow` and does not require
Firebase credentials or connect to a real project. Real Firebase integration
requires project credentials and must be run separately.

On Windows PowerShell systems that block `npm.ps1`, use `npm.cmd run test`
(or `npm.cmd test`); both invoke the same `test` script.

## Project structure

- `src/app`: App Router routes and application states
- `src/components`: reusable components
- `src/config`: application-level configuration
- `src/lib/firebase`: isolated Firebase client and server modules
- `src/lib/auth`: session, CSRF, authorization, and client auth helpers
- `src/lib/business`: business validation and transactional server operations
- `src/app/sign-in`: Google Sign-In experience
- `src/app/account`: protected account and business management routes
- `src/app/api/businesses`: authenticated business API
- `scripts/provision-admin.mjs`: trusted local administrator provisioning
- `firestore.rules`: default-deny client access rules
- `firestore.indexes.json`: business listing index
- `src/lib/utils`: shared utilities
- `src/types`: shared TypeScript types

## Known limitations

- Firebase credentials are intentionally not included.
- Firebase Console Google-provider and authorised-domain setup remains manual.
- Real Google Sign-In and session cookies require a configured Firebase project.
- Soft-deleted businesses and their slugs are retained permanently in this
  phase. Restoration and permanent deletion are not available.
- Each business has one owner; staff and team memberships are not supported.
- Storage is not enabled and is not required for Authentication or Firestore.
