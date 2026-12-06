# NL BizFlow

NL BizFlow is a service business management platform. This repository is at
Phase 1: project foundation and environment setup. No authentication, business,
website, scheduling, invoicing, or other product features are implemented here.

## Prerequisites

- Node.js 22 LTS or newer
- npm 10 or newer
- A Firebase project for configured development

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
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Optional browser variable:

- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`

Server-only Admin SDK configuration uses one of these approaches:

1. Set `GOOGLE_APPLICATION_CREDENTIALS` to a local credentials JSON path.
2. Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
   `FIREBASE_PRIVATE_KEY`. Preserve newline escapes in the private-key value.

Do not commit `.env.local`, credentials JSON, private keys, or tokens.

## Firebase setup

The central client module is in `src/lib/firebase/client.ts`. It initializes
Authentication, Cloud Firestore, and Firebase Storage through the public
configuration in `src/lib/firebase/config.ts`.

The Admin SDK module is in `src/lib/firebase/admin.ts`. It is server-only and
must never be imported by client components.

If Firebase configuration is missing, the client and server modules fail with
actionable messages instead of pretending that Firebase is connected.

Firebase Authentication uses one global Firebase project. This foundation does
not implement tenant selection, session cookies, business-level authorization,
or platform administrator roles.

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
```

There is no test framework configured because no existing test setup was present
and no test framework is required for the foundation-only behavior.

## Project structure

- `src/app`: App Router routes and application states
- `src/components`: reusable components
- `src/config`: application-level configuration
- `src/lib/firebase`: isolated Firebase client and server modules
- `src/lib/utils`: shared utilities
- `src/types`: shared TypeScript types
- `src/styles`: future global design-layer additions

## Known limitations

- Firebase credentials are intentionally not included.
- Client and Admin SDK modules are prepared but no credentials-dependent
  operations are executed during Phase 1.
- Firestore and Storage security rules are not included as they require a real
  Firebase project and later product authorization design.
- Phase 1 has no authentication or business workflow.
