<template>
  <wd-popup
    :model-value="true"
    position="center"
    :root-portal="true"
    :close-on-click-modal="false"
    :z-index="12000"
    custom-class="offline-popup"
  >
    <view class="offline-inner">
      <wd-loading type="ring" />
      <view class="offline-title">网络重连中</view>
      <view class="offline-desc">正在恢复与服务器连接，暂时无法操作</view>
    </view>
  </wd-popup>
</template>

<style scoped>
.offline-inner {
  min-width: 240px;
  padding: 20px 22px;
  text-align: center;
  background: rgba(15, 23, 42, 0.96);
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.offline-title {
  font-size: 15px;
  font-weight: 700;
  color: #dbeafe;
}
.offline-desc {
  font-size: 12px;
  color: #cbd5e1;
  line-height: 1.45;
}
</style>
