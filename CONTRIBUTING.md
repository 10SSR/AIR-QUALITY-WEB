# Contributing to SaansSaathi

Thank you for contributing to SaansSaathi! We uphold rigorous standards for code quality, accessibility, security, and air data integrity.

## Prerequisites

- Node.js >= 20.0.0 (enforced via `.nvmrc` and `package.json` engines)
- npm >= 10.0.0

## Getting Started

1. Clone repository and install dependencies:
   ```bash
   git clone <repo-url>
   cd "hawa  hawai"
   npm ci
   ```
2. Set up environment variables:
   ```bash
   cp .env.example .env.local
   ```
3. Run local development server:
   ```bash
   npm run dev
   ```

## Development Workflow & Verification

Before submitting pull requests, run the full validation suite:

```bash
npm run validate
```

This runs in sequence:
- `npm run lint` (must pass with 0 errors and 0 warnings)
- `npm run typecheck` (strict TypeScript validation)
- `npm test` (Vitest unit tests)
- `npm run build` (Next.js production compilation)

## Rules of Engagement

1. **No Direct Native Dependencies**: Never add platform-specific native binaries (e.g. `@rolldown/binding-*`, `@esbuild/linux-*`) to `package.json`.
2. **Lazy Initialization**: Outbound API clients (like GoogleGenAI) must be instantiated lazily at request time, never at build/module load time.
3. **Data Grounding**: Never allow the GenAI layer to output arbitrary air quality numbers.
4. **Accessibility**: All UI changes must comply with WCAG 2.2 AA standards (keyboard navigability, contrast, touch targets, screen reader labels).
