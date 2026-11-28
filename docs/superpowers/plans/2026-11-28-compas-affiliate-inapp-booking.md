# Compas V6 Affiliate In-App Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable end-to-end in-app affiliate booking inside Compas V6 (`/compas`) using Merchant-of-Record partners (RouteStack + Viator active immediately, Nuitée Connect Payment SDK ready to auto-activate when `NUITEE_API_KEY` is added) inside a Liquid Glass in-app checkout sheet.

**Architecture:** Extend the existing `BookingProviderRouter` (`src/features/booking/server/bookingProvider.ts`) with a fail-closed `nuiteeBookingProvider.ts` (hotels + prebook Payment SDK payload), fix `/api/compas/offers` and `/api/compas/checkout` to use live multi-vertical provider results and real `provider.checkoutUrl(...)` calls, add `/api/compas/checkout/confirm` for Nuitée SDK finalization, and mount a Bible-Design-compliant `CompasInAppCheckoutSheet` directly inside `CompasLivingWorkspace`.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Zod, Vitest, Supabase (`bookings` + `cart_lines` via existing `checkoutService`), Liquid Glass CSS (`compas-v6.css`).

**Spec:** `docs/superpowers/specs/2026-11-28-compas-affiliate-inapp-booking-design.md`

## Global Constraints
- No Supabase SQL migration: `bookings.provider` must remain in `['routestack', 'viator', 'affiliate']` and `bookings.checkout_mode` in `['deeplink', 'acp']`.
- Never store `secretKey` or any token/credential in `bookings.metadata` (enforced by `sanitizeBookingMetadata`).
- Fail-closed: missing `NUITEE_API_KEY` disables Nuitée cleanly and routes `hotel` to `RouteStack`.
- Strict HTTPS allowlist for any URL rendered inside `CompasInAppCheckoutSheet`.
- Bible Design LKDV: 100% light mode Liquid Glass (`#FBFAF6`, `#17402C`, `#226148`), zero pure black (`#000`, `#101010`, `#121815`), central drag handle with zero redundant `×` close button.
- Run `npm run design:check` and targeted Vitest suites; never run concurrent `next build` on 8 GB RAM.

## Review Focus
- Missing `NUITEE_API_KEY` must not throw during `createBookingProvider()` or block `hotel` fallback to RouteStack (pinned in Task 1).
- `paymentSdk.secretKey` must never leak into persisted `bookings.metadata` (pinned in Task 1).
- `/api/compas/offers` must read `res.value.offers` (not `.candidates`) and tolerate partial provider failure across `flight`, `hotel`, `car`, `activity` (pinned in Task 2).
- `/api/compas/checkout` must reject non-allowlisted external URLs and route `gear` to `/checkout` while routing travel verticals to MoR providers (pinned in Task 2).
- `CompasInAppCheckoutSheet` must render cleanly without `×` button, handle both `nuitee_sdk` and `in_app_sheet` channels, and provide a safe fallback link when iframe framing is blocked (pinned in Task 3).

---

### Task 1: Nuitée Connect Provider, Router Priority & CheckoutService Mapping

**Files:**
- Create: `src/features/booking/server/nuiteeBookingProvider.ts`
- Modify: `src/features/booking/server/bookingProviderTypes.ts`
- Modify: `src/features/booking/server/bookingProvider.ts`
- Modify: `src/features/booking/server/checkoutService.ts`
- Test: `src/features/booking/__tests__/nuitee-booking-provider.test.ts`

**Interfaces:**
- Consumes: `BookingProvider`, `BookingCandidate`, `BookingSearchRequest`, `CheckoutContext`, `CheckoutResult` from `bookingProviderTypes.ts`; `BookingProviderError` from `bookingProviderErrors.ts`.
- Produces:
  - `BookingProviderId` including `'nuitee'`
  - `NuiteePaymentSdkPayload` (`{ provider: 'nuitee'; prebookId: string; secretKey: string; transactionId: string; environment: 'sandbox' | 'live'; amount: number; currency: string }`) on `CheckoutResult.paymentSdk?: NuiteePaymentSdkPayload | null`
  - `createNuiteeBookingProvider(options?: { env?: BookingProviderEnv; fetchImpl?: typeof fetch }): BookingProvider`
  - `confirmNuiteeBooking(args: { prebookId: string; transactionId: string; guest: { firstName: string; lastName: string; email: string }; env?: BookingProviderEnv; fetchImpl?: typeof fetch }): Promise<{ bookingId: string; status: string; hotelConfirmationCode: string | null }>`

- [ ] **Step 1: Write failing tests in `src/features/booking/__tests__/nuitee-booking-provider.test.ts`**
  - Test 1: `createNuiteeBookingProvider({ env: {} })` is disabled (`isConfigured() === false`, `mode === 'disabled'`).
  - Test 2: Hotel search with `NUITEE_SANDBOX_API_KEY` + `NUITEE_MARGIN_PCT=12` returns normalized `BookingCandidate` with `provider: 'nuitee'`, `vertical: 'hotel'`, `bookingKind: 'acp'`, and `metadata.marginPct === 12`.
  - Test 3: `checkoutUrl(candidate, context)` calls `/rates/prebook` with `usePaymentSdk: true` and returns `mode: 'acp'`, `url: null`, and `paymentSdk` containing `prebookId`, `secretKey`, `transactionId`.
  - Test 4: `createBookingProvider` routes `hotel` to `nuitee` when configured, and falls back to `routestack` when `NUITEE_*` is absent.
  - Test 5: `startCheckout` with a `nuitee` candidate persists `provider: 'affiliate'` in `bookings`, records `sub_provider: 'nuitee'`, and strips `secretKey` from persisted `metadata`.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run src/features/booking/__tests__/nuitee-booking-provider.test.ts`
  - Expected: FAIL (module not found).

- [ ] **Step 3: Implement types, `nuiteeBookingProvider.ts`, router wiring, and `checkoutService.ts` mapping**
  - Update `bookingProviderTypes.ts` with `'nuitee'` and `NuiteePaymentSdkPayload`.
  - Implement `createNuiteeBookingProvider` and `confirmNuiteeBooking` in `nuiteeBookingProvider.ts` (sandbox base `https://sandbox.liteapi.travel/v3.0`, live base `https://api.liteapi.travel/v3.0`, header `X-API-Key`, clamped margin `0..30`, default `12`).
  - Update `bookingProvider.ts` so `nuitee` is selected when configured and takes priority over `routeStack` for `hotel` (while `routeStack` keeps `flight`, `car`, and `hotel` fallback).
  - Update `checkoutService.ts` to map `provider === 'nuitee'` → `'affiliate'` for `bookingCreateSchema` and attach `sub_provider: 'nuitee'` + `mor: 'nuitee'` in `metadata`.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run src/features/booking/__tests__/nuitee-booking-provider.test.ts src/features/booking/__tests__/checkout-service-purity.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add src/features/booking/` && `git commit -m "feat(booking): add fail-closed Nuitée Connect MoR provider and router priority"`

---

### Task 2: Fix Compas V6 Offers & Affiliate Checkout APIs + Nuitée Confirm Route

**Files:**
- Modify: `src/app/api/compas/offers/route.ts`
- Modify: `src/app/api/compas/checkout/route.ts`
- Create: `src/app/api/compas/checkout/confirm/route.ts`
- Test: `src/features/compas/__tests__/compasAffiliateApis.test.ts`

**Interfaces:**
- Consumes: `createBookingProvider`, `confirmNuiteeBooking`, `startCheckout`, `NuiteePaymentSdkPayload` from Task 1.
- Produces:
  - `POST /api/compas/offers` returning `{ success, mode, offers: CompasV6BookingOffer[], fetchedAt }` across `flight`, `hotel`, `car` (unless `carFree: true`), `activity`.
  - `POST /api/compas/checkout` returning `{ success, bookingId, mode, checkoutChannel: 'nuitee_sdk' | 'in_app_sheet' | 'lkdv_shop', checkoutUrl, paymentSdk, provider, morLabel, message }`.
  - `POST /api/compas/checkout/confirm` validating `{ prebookId, transactionId, firstName, lastName, email }` with auth required and calling `confirmNuiteeBooking`.

- [ ] **Step 1: Write failing tests in `src/features/compas/__tests__/compasAffiliateApis.test.ts`**
  - Test 1: `POST /api/compas/offers` reads `.offers` (not `.candidates`) across `flight`, `hotel`, `car`, `activity` and skips `car` when `carFree: true`.
  - Test 2: `POST /api/compas/offers` returns surviving offers when 1 vertical rejects.
  - Test 3: `POST /api/compas/checkout` calls `provider.checkoutUrl` for travel verticals, returns `checkoutChannel: 'nuitee_sdk'` with `paymentSdk` for Nuitée, `checkoutChannel: 'in_app_sheet'` with verified HTTPS URL for RouteStack/Viator, and `checkoutChannel: 'lkdv_shop'` with `/checkout` for `gear`.
  - Test 4: `POST /api/compas/checkout` rejects a non-HTTPS or non-allowlisted fallback URL.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run src/features/compas/__tests__/compasAffiliateApis.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement fixes in `offers/route.ts`, `checkout/route.ts`, and create `checkout/confirm/route.ts`**
  - Fix `res.value?.offers` bug in `offers/route.ts` and fan out across `flight`, `hotel`, `car`, `activity`.
  - Wire real `provider.checkoutUrl(...)` in `checkout/route.ts` with HTTPS allowlist (`*.routestack.ai`, `*.stripe.com`, `*.viator.com`, `*.nuitee.com`, `*.liteapi.travel`) and clear `checkoutChannel` + `morLabel`.
  - Implement `checkout/confirm/route.ts` with strict Zod validation + auth check.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run src/features/compas/__tests__/compasAffiliateApis.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add src/app/api/compas/ src/features/compas/__tests__/compasAffiliateApis.test.ts` && `git commit -m "fix(compas): wire multi-vertical live offers and MoR affiliate checkout"`

---

### Task 3: Liquid Glass In-App Checkout Sheet & Compas V6 Workspace Integration

**Files:**
- Modify: `src/features/compas/v6/types.ts`
- Create: `src/features/compas/v6/components/CompasInAppCheckoutSheet.tsx`
- Modify: `src/features/compas/v6/components/CompasLivingWorkspace.tsx`
- Modify: `src/features/compas/v6/compas-v6.css`
- Test: `src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx`

**Interfaces:**
- Consumes: `POST /api/compas/offers`, `POST /api/compas/checkout`, `POST /api/compas/checkout/confirm` response shapes from Task 2.
- Produces: `CompasInAppCheckoutSheet` component rendered on place inside `CompasLivingWorkspace` (tab `logistique`).

- [ ] **Step 1: Write failing component tests in `src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx`**
  - Test 1: Renders `in_app_sheet` mode with MoR badge, iframe pointing to verified HTTPS checkoutUrl, no redundant `×` close button (uses central drag handle pill), and triggers `onMarkedBooked` when user confirms reservation.
  - Test 2: Renders `nuitee_sdk` mode with guest details + payment container + confirmation state after calling `/api/compas/checkout/confirm`.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement `types.ts`, `CompasInAppCheckoutSheet.tsx`, `CompasLivingWorkspace.tsx`, and Liquid Glass CSS**
  - Extend `CompasV6BookingOffer` with `providerReference`, `checkoutChannel`, `morLabel`.
  - Build `CompasInAppCheckoutSheet.tsx` (100% light mode Liquid Glass, central handle pill to dismiss, zero `×`, zero `#000`).
  - In `CompasLivingWorkspace.tsx`: add live offers refresh in the *Résas* tab (`POST /api/compas/offers`), open `CompasInAppCheckoutSheet` directly on place when `checkoutChannel` is `nuitee_sdk` or `in_app_sheet`, and mark confirmed items with a green `Réservé` chip.
  - Add `.cp6-checkout-sheet*` rules in `compas-v6.css` using only `--cp6-*` tokens.

- [ ] **Step 4: Run tests, lint, and design check**
  - Run: `npx vitest run src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx src/features/compas/__tests__/compasAffiliateApis.test.ts src/features/booking/__tests__/nuitee-booking-provider.test.ts`
  - Run: `npm run design:check`
  - Expected: ALL PASS.

- [ ] **Step 5: Commit**
  - `git add src/features/compas/ && git commit -m "feat(compas): add Liquid Glass in-app MoR checkout sheet"`
