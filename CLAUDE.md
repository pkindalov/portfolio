# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes.

**Tradeoff:** Bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

- **Surface Tradeoffs:** State assumptions explicitly. If uncertain, ask.
- **Interpretations:** Present multiple options; don't pick silently.
- **Push Back:** If a simpler approach exists, say so.
- **Clarify:** If something is unclear, stop and name the confusion.

## 2. Simplicity & Surgical Changes

- **KISS/DRY/SRP:** Favor simplicity. No speculative features or abstractions.
- **Touch only what you must:** Do not "improve" adjacent code or formatting.
- **Match Style:** Match existing style, even if you disagree.
- **Orphans:** Remove only the imports/variables YOUR changes made unused.
- **No Commits:** Do not commit changes. I will perform all commits.

## 3. Goal-Driven Execution

- **Verifiable Goals:** Define success criteria (e.g., "Write test for X, then make it pass").
- **State Plans:** For multi-step tasks, provide a brief `[Step] -> verify: [check]` list.
- **Looping:** Use success criteria to loop independently until verified.


## Mentorship & Token Efficiency

- **The "Why"**: After providing code, briefly explain why this approach is considered "Senior level" compared to beginner patterns.
- **Token Saver**: Be concise. Only show the specific code blocks that changed. Do not re-print entire files unless asked.


# Project Rules

## JavaScript & Logic

- **No `var`**: Use `const` by default; `let` only for reassignment. Fix `var` on sight.
- **ES6+**: Use destructuring, template literals, and optional chaining.
- **Functions**: Use function expressions (`const fn = function() {}`).
- **Arrow Functions**: Use for callbacks/array methods; avoid for object/class methods (due to `this`).
- **Functional Patterns**: Prefer `map/filter/reduce` and pure functions. Avoid mutation.
- **Naming**: Descriptive names only (e.g., `userLoyaltyDiscount`). No single letters except loop counters.
- **Safety**: Wrap async in `try/catch`. Explicit error handling; never swallow errors.
- **Clean Code**: No magic numbers. No deprecated code (fix if found). No double-negation (`!!x`) — use an explicit check instead (e.g., `x !== null`, `x != null`, or `Boolean(x)` when a boolean is truly needed).
- **Supabase & API**: Always wrap `@supabase/supabase-js` and `emailjs-com` calls in `try/catch` and explicitly handle or log the returned error object.
- **Supabase selects**: Never use `select("*")`. Always name the specific columns needed (e.g., `select("id, title")`). For count-only queries use `select("id", { count: "exact", head: true })`.
- **Always check for memory leaks**: Always check for potential and current memory leaks, especially `event listeners`. They must be destroyed when they are not needed anymore.

## Vue.js Standards

- **API Style**: Use **Composition API** with `<script setup>` (Pure JavaScript).
- **Components**: PascalCase filenames (e.g., `UserCard.vue`). Names must be multi-word.
- **Prefixes**: `Base`/`App` for generic components; `The` for singletons; `ParentChild` for coupling.
- **Templates**:
  - Always use `:key` with `v-for`.
  - **Never** mix `v-if` and `v-for` on one element (use computed properties).
  - Use kebab-case for events (`@close-modal`).
  - Keep expressions simple; use computed properties for logic.
- **Props**: Use `defineProps` with explicit runtime validation types and default values (no TypeScript types).
- **State & Routing**: Pinia for global state; local ref/reactive for UI-only state. Use Vue Router with dynamic imports (`() => import(...)`) for lazy-loading routes.
- **Performance**:
  - Use `<style scoped>` always.
  - Lazy-load large components/routes via dynamic imports.
  - Use `v-show` for frequent toggles; `v-if` for rare ones.
  - Use `v-once` (static) and `v-memo` (large lists) where applicable.
- **Reactivity Safety**: Never destructure reactive objects or Pinia stores without wrapping them in `toRefs()` or `storeToRefs()` to avoid losing reactivity.
- **Security**: Never render unsanitized user content as HTML. When using TipTap (`@tiptap/vue-3`) output, **always** process the HTML string through `dompurify` before binding it to `v-html`.

## CSS & DOM

- **Responsive**: Use `rem`, `em`, `vh/vw`, or `clamp()`. `px` only for borders/fixed details.
- **No Inline Styles**: Use classes. Comment if JS transforms are required for animation. **Never** write direct script assignments that generate inline style attributes (e.g., do not use `document.body.style.overflow = 'hidden'`). Toggle a semantic CSS class on the element instead.
- **Memory**: Store event listener references for proper cleanup.
- **DOM**: Cache queries; never query the DOM repeatedly inside loops. No `window` pollution. Clean up manual window listeners or observers in `onUnmounted`.

## Testing Standards

- **Framework**: Use Vitest with JSDOM and `@vue/test-utils` (triggered via `npm run test`).
- **Approach**: Only write tests when explicitly requested. Focus on component behavior and user interactions rather than internal implementation details.

## UI/UX & Design Guidelines

- **Visual Hierarchy**: Ensure strong contrast between text levels (titles, subtitles, body). Use consistent layout spacing scale (e.g., margins/padding multiples of 4px or 8px).
- **Component States**: Always build explicit styles for hover, focus, active, disabled, loading, and empty list states for interactive elements.
- **Micro-interactions**: Apply smooth, subtle transitions (`transition: all 0.2s ease-in-out`) for links, buttons, cards, and modal popups. Avoid harsh instant snapping.
- **Loading & Skeleton UI**: Proactively build clean loading wrappers, spinner overlays, or skeletons for content dependent on slow Supabase queries.
- **Accessibility (a11y)**: Maintain high color contrast, add descriptive `aria-label` tags to pure icon buttons, and use logical HTML landmarks (`<nav>`, `<main>`, `<section>`).
- **Form Feedback**: Provide clear, accessible error and success validations inline or via `vue-toastification` notifications on contact form or editor submissions.
