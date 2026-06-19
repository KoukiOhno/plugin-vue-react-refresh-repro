# plugin-vue injects React Fast Refresh runtime into Vue SFCs

Minimal reproduction for: when `@vitejs/plugin-vue` and `@vitejs/plugin-react`
share a single Vite instance, Vue SFCs with `<script setup lang="ts">` get the
React Fast Refresh runtime (`$RefreshSig$` / `$RefreshReg$`) injected into them.

## Versions

- vite `8.0.16`
- @vitejs/plugin-vue `6.0.6`
- @vitejs/plugin-react `6.0.2`

## Root cause

`@vitejs/plugin-react` sets `jsx.refresh: true` on the **global** `config.oxc`.
In `transformMain` (`@vitejs/plugin-vue/dist/index.mjs`), the
`<script setup lang="ts">` branch spreads that global config unconditionally:

```js
const { code, map } = await transformWithOxc(resolvedCode, filename, {
  ...options.devServer?.config.oxc,   // <- carries jsx.refresh: true
  lang: 'ts',
  sourcemap: options.sourceMap,
}, resolvedMap)
```

plugin-vue does not consult plugin-react's `jsxRefreshInclude/Exclude` filters,
so the refresh transform runs on Vue SFCs. oxc's refresh transform only emits
the signature when it finds something it treats as a hook/component — a `use*`
composable call in `<script setup>` (e.g. `useSlots()`) is enough to trip it,
which is why `src/HelloWorld.vue` here calls `useSlots()`.

Related: https://github.com/vitejs/vite/issues/21949 (oxc options can't be scoped per file)

## Steps to reproduce

```sh
pnpm install
pnpm dev
# in another terminal (adjust the port to the one vite prints):
curl -s 'http://localhost:5173/src/HelloWorld.vue' | grep -c '\$RefreshSig\$'
```

**Actual:** the transformed Vue SFC module contains `$RefreshSig$`
(`var _s = $RefreshSig$();`). On any page that does not load the React Fast
Refresh preamble (e.g. a server-rendered page without `@viteReactRefresh`),
this throws at runtime in dev:

```
Uncaught ReferenceError: $RefreshSig$ is not defined
```

**Expected:** Vue SFCs never contain React Fast Refresh runtime (count == 0).

To confirm the cause, remove `react(...)` from `vite.config.js`, restart, and
re-run the curl — `$RefreshSig$` is gone (count == 0).

## Suggested fix

Disable jsx refresh for the SFC oxc transform in `transformMain`:

```js
const { code, map } = await transformWithOxc(resolvedCode, filename, {
  ...options.devServer?.config.oxc,
  jsx: { ...options.devServer?.config.oxc?.jsx, refresh: false },
  lang: 'ts',
  sourcemap: options.sourceMap,
}, resolvedMap)
```
