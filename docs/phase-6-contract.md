# NL BizFlow Phase 6 — Website Technical Contract

**Status:** Submitted for product-owner review. Phase 6.1 is not authorized until this contract is explicitly approved.

This contract defines the Phase 6 website setup, temporary editing, publication, and public-rendering behavior. It does not authorize implementation beyond Phase 6.0.

## 1. Scope and approved decisions

- Public websites use `/b/[slug]` and the existing immutable business slug.
- The MVP has three fixed templates. The default is **Local Service**; owners may choose any template before publishing.
- Unpublished changes exist only in the active editor's React state. Refreshing, leaving, or closing the editor discards them.
- Publishing is explicit and publishes a complete configuration.
- Email, phone, and address visibility each default to off and are independently configurable.
- “Use current business details” changes temporary editor state only.
- The public route renders only the latest successfully published snapshot.
- Public rendering is provided by the existing application. It does not provision hosting, DNS, or a separate domain.
- Unpublishing, rollback, custom domains, AI features, persistent drafts, and features from later phases are excluded.

## 2. Template and content contract

The static server-registered template allowlist is:

| Stable ID | Display name | Direction and intended use |
|---|---|---|
| `local-service-v1` | Local Service | Warm, approachable layout with a clear introduction and contact area; default and suitable for local and personal services. |
| `modern-professional-v1` | Modern Professional | Spacious typography, restrained navy and gold, and a structured layout for professional services. |
| `classic-trade-v1` | Classic Trade | Strong headings and concise information hierarchy for repair and trade businesses. |

Templates use the same content model. Switching templates does not clear or transform shared content. The registry maps IDs to fixed components; Firestore never stores component names, HTML, CSS, or executable code.

Controlled theme presets are:

| Preset ID | Direction |
|---|---|
| `warm-professional-v1` | Warm white surfaces, deep navy text, and restrained golden-yellow accents; default. |
| `navy-gold-v1` | White or warm-white surfaces, deep navy text, and restrained golden-yellow accents. |
| `warm-neutral-v1` | White, warm-white, and light-grey surfaces, deep navy text, and restrained accents from the approved palette. |

The MVP is light-theme only. No dark mode or dark-surface theme is included. No arbitrary colors or CSS are accepted. All templates and presets must follow the approved NL BizFlow Modern Warm Professional design system.

The shared website configuration contains:

- A public profile snapshot: business name, description, category, email, phone, address, and the three visibility flags.
- A headline, trimmed and limited to 1–120 characters.
- An introduction, trimmed and limited to 0–2,000 characters.
- One allowlisted theme preset ID.
- `about` and `contact` section booleans.

The existing Phase 5 types define `BusinessProfile` as `Omit<CreateBusinessInput, "slug">`. In `src/lib/business/validation.ts`, all three contact properties are required keys:

- `contactEmail` is a required, non-null string; it is trimmed, must be a valid email, and is limited to 320 characters.
- `contactPhone` is a required input property. The existing profile schema accepts a string of at most 32 characters, trims it, and transforms an empty string to `null`. The resulting profile value is `string | null`; the property is not optional.
- `address` is a required, non-null string; it is trimmed, must contain at least one character, and is limited to 500 characters.

The published snapshot preserves these profile output semantics: `contactEmail: string`, `contactPhone: string | null`, and `address: string`, with none of the properties optional. The publish schema must reject missing email/address/phone properties, reject null email/address, and allow a null phone. Contact visibility affects public serialization only; it does not change or remove these stored profile values.

Other existing profile limits remain unchanged: business name 2–120 characters, description 0–1,000, and category 2–80. The website snapshot does not add or alter Phase 5 business-profile requirements.

For a business with no publication, initialize temporary editor state from its current profile: headline from business name, introduction from description, Local Service template, `warm-professional-v1` theme, `about: false`, and `contact: true`. Email, phone, and address visibility all start off. An empty introduction is valid. The contact section renders only when `sections.contact` is true and at least one independently enabled contact field contains a non-empty value; otherwise the entire section is omitted.

The profile description may be shown in the About section when enabled. The introduction remains separate website copy. No arbitrary section builder or user-defined markup is included.

## 3. Temporary editing and profile synchronization

Unpublished configuration may exist only in active React state. Do not persist it in Firestore, localStorage, sessionStorage, IndexedDB, cookies, or any browser-recovery mechanism. Existing authentication cookies remain unrelated and unchanged.

The editor loads the current published snapshot when one exists. Otherwise, it initializes the configuration described above. Reopening or refreshing always loads the latest published snapshot or fresh initial values; unfinished edits are never restored.

The editor clearly warns that leaving without publishing discards changes. Preview remains inside the authenticated editor and renders the current in-memory configuration using the registered template components. It has desktop and mobile modes; it has no public URL and performs no writes.

“Use current business details” copies the latest business name, description, category, email, phone, and address into the temporary profile snapshot. It preserves all contact visibility flags and all website-specific content and choices: template, headline, introduction, theme, and section selections. It does not write to Firestore or publish.

## 4. Published Firestore snapshot

Store only the current publication under the existing business document:

```ts
import type { Timestamp } from "firebase-admin/firestore";

interface PublishedWebsite {
  schemaVersion: 1;
  version: number;
  templateId: WebsiteTemplateId;
  publicProfile: {
    businessName: string;
    description: string;
    category: string;
    contactEmail: string;
    contactPhone: string | null;
    address: string;
    visibility: {
      showEmail: boolean;
      showPhone: boolean;
      showAddress: boolean;
    };
  };
  content: {
    headline: string;
    introduction: string;
    themePresetId: ThemePresetId;
    sections: {
      about: boolean;
      contact: boolean;
    };
  };
  publishedAt: Timestamp;
}
```

The field is `businesses/{businessId}.website.published`. An absent publication means the business has never published. The existing business profile remains independently editable; changes to it do not change the live snapshot. The existing slug and owner identity are not duplicated in the website snapshot.

The snapshot may retain hidden contact values for owner editing, but it is never directly available to public clients. Firestore client rules remain default-deny, and Admin SDK use is server-only with explicit authorization.

## 5. Read and publish API

### Owner read

`GET /api/businesses/[businessId]/website` requires an authenticated owner and an active business. It returns:

```ts
{
  publishedWebsite: PublishedWebsiteResponse | null;
  currentBusinessProfile: BusinessProfile;
}
```

Timestamps in API responses are ISO strings. The editor uses the published snapshot if present; otherwise it initializes temporary state from the current profile.

### Explicit publication

`POST /api/businesses/[businessId]/website/publish` accepts the complete configuration plus `expectedVersion`. The payload uses a strict Zod schema, rejects unknown fields, enforces all field limits, and accepts only registered template and theme IDs. It must not accept owner UID, business status, slug, publication version, or publication timestamp.

The handler requires the verified server session, derives the owner UID from that session, verifies ownership and active status, and validates the existing CSRF mechanism before publication. Client-provided identity and role data are never trusted.

Recommended error responses:

| Status | Meaning |
|---|---|
| 400 | Malformed request or invalid configuration |
| 401 | No valid authenticated session |
| 403 | CSRF validation failed |
| 404 | Business does not exist or is not owned by the caller |
| 409 | Business is deleted or the expected publication version is stale |
| 503 | Unexpected service/storage failure |

Errors must not be converted into success-shaped responses.

## 6. Atomic publication and version integrity

`expectedVersion` is `0` before first publication and otherwise equals the version loaded by the editor. The server controls the next version and publication timestamp.

The publishing service uses one Firestore transaction:

1. Read the business record.
2. Verify it exists, is active, and has the authenticated owner UID.
3. Read the current published version, treating absence as version 0.
4. Compare it with `expectedVersion`; on mismatch, reject with conflict and perform no write.
5. Construct the complete validated snapshot with `version = currentVersion + 1` and a trusted server timestamp.
6. Atomically replace `website.published` and update the business `updatedAt`.

The first successful publication is version 1. Each later successful publication increments the version by one. Firestore transaction retries handle concurrent writes: when two sessions publish against the same version, only one may succeed; the other observes the newer version and conflicts. A validation error, stale version, or failed transaction must leave the previous published snapshot unchanged. No publication history or rollback is stored.

## 7. Public rendering and privacy

`/b/[slug]` resolves the existing slug reservation, verifies the business record matches that slug, checks that the business is active, and requires a published snapshot. Missing, deleted, inconsistent, or unpublished businesses return not found. The route renders the latest committed publication only.

Public rendering uses a dedicated allowlisted DTO, never the raw Firestore business document. Before data reaches templates or metadata, the server removes hidden email, phone, and address values entirely. A hidden value must not appear in rendered HTML, page metadata, structured data, or serialized client payloads. Do not rely on CSS hiding or client-side filtering. If structured data is emitted, it follows the same visibility-filtered DTO; otherwise omit it.

Metadata is derived from the published snapshot only. It must not use current unpublished editor state or hidden contact values. The public canonical URL uses `/b/[slug]` with a validated `APP_BASE_URL`; production must not derive its canonical origin from an untrusted request `Host` header.

Initially use request-time reads; do not assume a shared cache or cross-instance invalidation. If caching is introduced later, cache only published public data and invalidate it after publication and business soft deletion.

## 8. Acceptance and testing criteria

Use the existing `node:test` and `tsx` unit-test setup, dependency-injected route-handler tests, and Firestore Emulator tests. Emulator tests are not live Firebase or production-host tests. No new test framework is required for this contract.

| Area | Acceptance criteria |
|---|---|
| Ownership | Unauthenticated requests are rejected; a different owner's business cannot be read or published; deleted businesses cannot publish. UID always comes from the verified server session. |
| Validation and CSRF | Invalid or unknown fields, unregistered template/theme IDs, out-of-range content, and invalid/missing CSRF are rejected without writes. Client-supplied identity and publication metadata are ignored/rejected. |
| Contact profile types | Publish validation requires email, phone, and address properties; email/address are non-null strings, phone may be null, and no contact property is optional. Empty phone input normalizes to null. |
| First and subsequent publication | Emulator test verifies version 0 → 1, then 1 → 2, and that server timestamps/version are stored. |
| Concurrency | Two concurrent requests with the same expected version produce exactly one successful write and one conflict. |
| Failure preservation | Invalid configuration, stale version, and transaction failure leave the prior snapshot byte-for-byte unchanged. |
| Privacy | Independently test email, phone, and address hidden/visible behavior. All flags default off. The contact section renders only when enabled and at least one enabled field is non-empty. Hidden values are absent from public DTO, rendered HTML, metadata, and structured data; visible values appear only when enabled. |
| Preview | Preview reflects temporary edits, template selection, and visibility toggles without any network write or public preview endpoint. |
| Refresh and discard | Browser acceptance test edits without publishing, refreshes or leaves/reopens, and verifies the editor loads the latest publication or initial profile rather than restoring edits. |
| Profile synchronization | Test that “Use current business details” updates only temporary profile values, preserves all visibility flags and website-specific choices, and causes no server write or publication. |
| Public route | Test slug resolution, active/published checks, latest snapshot rendering, metadata, and not-found behavior for missing/deleted/unpublished businesses. |
| Regression | Run typecheck, lint, standard tests, Emulator tests, and build; verify Phase 1–5 routes, landing page, and design-system showcase. Responsive browser verification covers mobile, tablet, and desktop. |

Current tests do not provide browser E2E coverage. Editor refresh/discard and responsive behavior therefore require explicit browser acceptance checks unless a lightweight compatible test approach is established during implementation.

## 9. Explicit exclusions

Phase 6 does not include persistent drafts or recovery; local/session storage, IndexedDB, or cookies for unfinished edits; Save Draft APIs; public preview URLs; unpublishing; historical publication rollback; custom domains; image uploads or Firebase Storage; arbitrary HTML/CSS; AI generation; services, booking, orders, payments, invoices, notifications, reviews, analytics, staff collaboration, or other later-phase features.
