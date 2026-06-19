<script setup lang="ts">
import { computed, useSlots } from 'vue'

// composable (`use*`) 呼び出しが oxc の React Refresh ヒューリスティックを誤って発火させる
const slots = useSlots()
const message = computed<string>(() => 'Hello from a Vue SFC')
</script>

<template>
  <p>{{ message }}<slot /></p>
</template>
