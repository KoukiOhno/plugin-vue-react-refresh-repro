import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import react from '@vitejs/plugin-react'

// Minimal repro: Vue and React share a single Vite instance.
// plugin-react sets `jsx.refresh: true` on the global `config.oxc`, and
// plugin-vue spreads that global config when transforming `<script setup lang="ts">`,
// so React Fast Refresh runtime leaks into Vue SFCs.
export default defineConfig({
  plugins: [
    vue(),
    // Scope React to .jsx/.tsx so it never touches the Vue SFC directly —
    // the leak happens purely through the global oxc config, not file matching.
    react({ include: [/\.(jsx|tsx)$/] }),
  ],
})
