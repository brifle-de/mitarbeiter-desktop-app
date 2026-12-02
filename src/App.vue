<template>
  <router-view />
  <!-- MA/Toast: top right, below the title bar; moves down when the stack actions show.
       The no-op mouse handlers make OpenVue pause a toast's timer while it is hovered. -->
  <ToastStackActions ref="stackActions" />
  <Toast
    position="top-right"
    :pt="{ root: { style: `top: ${stackActions?.visible ? 100 : 56}px` } }"
    :on-mouse-enter="() => {}"
    :on-mouse-leave="() => {}"
    @close="forgetToast($event.message)"
    @life-end="forgetToast($event.message)"
  />
  <ConfirmDialog :style="{ width: '440px', maxWidth: '90vw' }" />
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import hotkeys from 'hotkeys-js';
import Toast from 'openvue/toast';
import ConfirmDialog from 'openvue/confirmdialog';
import ToastStackActions from 'components/shell/ToastStackActions.vue';
import { forgetToast } from 'src/composables/useNotify';

const stackActions = useTemplateRef<InstanceType<typeof ToastStackActions>>('stackActions');

onMounted(() => {
  // open the developer tools with F12
  hotkeys('f12', () => {
    void window.electronApi.showDevTools();
  });
});
</script>
