<template>
  <!-- MA/Taube: decorative, hidden from screen readers -->
  <img
    :src="PIGEONS[motif]"
    alt=""
    aria-hidden="true"
    draggable="false"
    class="pointer-events-none shrink-0 select-none object-contain"
    :style="{ width: `${size}px`, height: `${size}px` }"
  />
</template>

<script setup lang="ts">
import { PIGEONS, type PigeonMotif } from './pigeons';

withDefaults(defineProps<{ motif: PigeonMotif; size?: number }>(), { size: 96 });
</script>
