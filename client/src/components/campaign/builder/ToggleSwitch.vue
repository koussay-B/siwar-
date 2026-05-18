<template>
  <Switch
    :model-value="modelValue"
    :disabled="disabled"
    @update:model-value="!disabled && $emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
import { Switch } from '@/components/ui/switch'

defineProps<{ modelValue: boolean; disabled?: boolean }>()
defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()
</script>
