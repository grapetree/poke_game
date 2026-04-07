<script setup lang="ts">
defineProps<{
  allyTeamScore: number;
  enemyTeamScore: number;
  myPlayedCards: number;
}>();
</script>

<template>
  <view class="score-panel">
    <wd-card title="我方分" type="rectangle" custom-class="score-card">
      <text class="score-num">{{ allyTeamScore }}</text>
    </wd-card>
    <wd-card title="对方分" type="rectangle" custom-class="score-card">
      <text class="score-num">{{ enemyTeamScore }}</text>
    </wd-card>
    <wd-card title="我已出墩" type="rectangle" custom-class="score-card">
      <text class="score-num">{{ myPlayedCards }}</text>
    </wd-card>
  </view>
</template>

<style scoped>
.score-panel {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 8px;
}
.score-num {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(180deg, #fefce8 0%, #fde68a 45%, #f59e0b 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
}
:deep(.score-card) {
  background: linear-gradient(165deg, rgba(30, 41, 59, 0.82) 0%, rgba(15, 23, 42, 0.92) 100%) !important;
  border: 1px solid rgba(212, 175, 55, 0.16) !important;
  border-radius: 14px !important;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.04) inset !important;
}
:deep(.score-card .wd-card__title-content) {
  background: rgba(2, 6, 23, 0.35) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
}
:deep(.score-card .wd-card__title) {
  color: #94a3b8 !important;
  font-size: 10px !important;
  font-weight: 600 !important;
  letter-spacing: 0.06em !important;
}
:deep(.score-card .wd-card__content) {
  padding: 8px 10px 12px !important;
  text-align: center;
}
</style>
