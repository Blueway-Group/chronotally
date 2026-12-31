<!--
Copyright (c) 2026 Blueway Consulting LLC.
Licensed under the LGPL-3.0 License. See LICENSE file for details.
-->

<script setup>
defineProps({
  running: { type: Boolean, required: true },
  loading: { type: Boolean, default: false },
  elapsed: { type: String, required: true },
  showErrors: { type: Boolean, default: false },
  missingLabels: { type: Array, default: () => [] }
})

defineEmits(['toggle'])
</script>

<template>
  <div class="flex flex-col items-end gap-1 text-right">
    <button
      type="button"
      class="btn btn-sm gap-1"
      :class="running ? 'btn-success' : 'btn-primary btn-outline'"
      :disabled="loading"
      @click="$emit('toggle')"
    >
      <span v-if="loading && running" class="loading loading-spinner loading-sm"></span>
      <span v-else class="material-symbols-rounded text-lg">
        {{ running ? 'check_circle' : 'timer' }}
      </span>
      {{ running ? 'Complete' : 'Start Timer' }}
    </button>
    <span v-if="running" class="font-mono text-sm tabular-nums" aria-live="off">
      {{ elapsed }}
    </span>
    <p v-if="showErrors" class="text-xs text-error max-w-64" role="alert">
      {{ missingLabels.join(', ') }} {{ missingLabels.length === 1 ? 'is' : 'are' }} mandatory to start the timer.
    </p>
  </div>
</template>
