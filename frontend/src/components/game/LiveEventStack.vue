<script setup lang="ts">
defineProps<{
  events: { id: string; text: string }[];
}>();
</script>

<template>
  <view v-if="events.length" class="event-stack">
    <wd-tag
      v-for="evt in events"
      :key="evt.id"
      type="primary"
      plain
      round
      custom-class="event-tag"
    >
      {{ evt.text }}
    </wd-tag>
  </view>
</template>

<style scoped>
.event-stack {
  position: absolute;
  right: 10px;
  top: 86px;
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  pointer-events: none;
  max-width: min(240px, 70vw);
}
:deep(.event-tag) {
  animation: eventIn 0.22s ease-out;
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.35);
  border-color: rgba(125, 211, 252, 0.45) !important;
  color: #dbeafe !important;
  background: rgba(15, 23, 42, 0.88) !important;
  white-space: normal;
  text-align: right;
  line-height: 1.35;
}
@keyframes eventIn {
  from {
    transform: translateY(-5px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
