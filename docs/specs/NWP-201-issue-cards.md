# SPEC · NWP-201 — Issue virtual cards from the console

**Ticket:** [NWP-201](../tickets/NWP-201.md)
**Author:** Loknath, with Claude Code
**Status:** built

## Problem

Ops issues virtual cards by messaging the platform team. It takes hours, happens twelve to twenty times a week, and two cards were created with the wrong spend limit.

## Current state

All paths under `build-battle/merchant-console/src/`.

- No card model, route or screen exists. `data/types.ts` has no `Card`.
- `data/store.ts` holds the in-memory store on `globalThis`; `data/generate.ts` seeds payments from a fixed PRNG.
- `lib/money.ts` already has `formatMoney` and `parseAmountToMinorUnits`; `lib/dates.ts` has `formatInZone`.
- `data/merchants.ts` has `merchants` and `merchantById`; each merchant has a currency and timezone.
- `components/Drawer.tsx` is the only dialog primitive (`components.md` mentions a `Dialog` that does not exist).
- Navigation lives in `app/siteConfig.ts` and `components/ui/navigation/AppSidebar.tsx`.
- The ticket says the store is "seeded from JSON"; it is generated in TypeScript.

## Domain rules

| Rule | Source | What breaks if ignored |
| --- | --- | --- |
| "Money is integer minor units. A `$250.00` limit is `25000`." | ticket, `CLAUDE.md` | Wrong spend limits |
| "The full number is returned exactly once, in the creation response. After that, last four only." | `CLAUDE.md` | Card data leaks |
| "Generated numbers use the `4242` test BIN and a valid Luhn check digit." | `CLAUDE.md` | Could resemble a real PAN |
| "`active ⇄ frozen`, either to `cancelled`, and `cancelled` is terminal." | `CLAUDE.md` | Dead cards come back |
| "Validate everything from the client against an allowlist" | `.claude/rules/api-routes.md` | Bad cards created |

## Approach

Rules are pure functions in `lib/` (number generation, validation, transitions). `data/cards.ts` is the only writer. Route handlers validate and call it. Pages read `data/cards.ts` directly, as other pages do; client components call the routes and `router.refresh()`. The `Card` type has no field that could hold a full number.

**Considered and rejected:** server actions. The codebase uses route handlers, and routes can be checked with curl and tests.

## File map

| File | Add or change | Why |
| --- | --- | --- |
| `data/types.ts` | change | `Card` and related types |
| `lib/card-number.ts` (+test) | add | `4242` + Luhn |
| `lib/card-rules.ts` (+test) | add | Validation and state machine |
| `data/cards.ts`, `data/store.ts` | add / change | Create, list, status changes |
| `data/seed-cards.ts` | add | Three fixed cards, one above 80% spent, one frozen |
| `app/api/cards/route.ts`, `app/api/cards/[id]/route.ts` (+test) | add | Issue, list, read, change status |
| `app/cards/**` | add | List, issue drawer, detail, empty/error/not-found |
| `components/ui/cards/**` | add | Status badge and status actions |
| `app/siteConfig.ts`, `AppSidebar.tsx` | change | Navigation |
| `components/Drawer.tsx` | change | Accessible name on the close button |

## Plan

1. **Model and rules** — done when: unit tests pass.
2. **Routes** — done when: route tests and curl show the six rejections.
3. **UI** — done when: issue, reveal once, freeze, cancel work in the browser.
4. **Review** — done when: standards audit and `/ship-ready` are read and acted on.

## Verification

| Acceptance criterion | How it is proven |
| --- | --- |
| Issue a card | Route test; browser |
| Card list | Browser: six columns |
| Card detail | Browser: record and spend against limit |
| Generated numbers | `card-number.test.ts` |
| Reveal once | Route test: no other response holds the number; browser |
| Server validation | `card-rules.test.ts`, route test, curl |
| Freeze, bar, category, tests, states | Browser; `npm test` |

## Risks

- A dev server started before this change holds a store with no cards. Restart it.
- Double submit could issue two cards: idempotency key and disabled button.

## Out of scope

Persistence (NWP-203), limit edits (NWP-202), auth, card networks, spend simulation.

## Open questions

- Should a card's currency have to match the merchant's? The ticket does not say; the form warns and allows it.
