# AGENTS.md

## Code Style

- Follow OpenCode style: no `else`, no unnecessary destructuring, no `any`
- Prefer `const` over `let`, ternaries over reassignment
- Inline single-use values

## Effect Conventions

Not applicable — this plugin uses SolidJS signals, not Effect.

## SolidJS Patterns

- Use `createMemo` for derived state
- Use `createResource` for async data
- Use `createSignal` for mutable state
- Components receive `{ api: TuiPluginApi }` as props
- Return `null` when data is unavailable

## Testing

- Test framework: Vitest
- Run: `bun test`
- Mock `TuiPluginApi` for segment tests
- Test adapters with pure function inputs

## File Naming

- `src/segments/*.tsx` — one segment per file
- `src/adapters/*.ts` — one adapter per file
- `src/util/*.ts` — one utility per file
- Tests mirror source structure: `test/**/*.test.ts`
