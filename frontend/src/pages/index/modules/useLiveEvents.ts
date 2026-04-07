import { ref } from "vue";

export const useLiveEvents = () => {
  const liveEvents = ref<{ id: string; text: string }[]>([]);

  const pushLiveEvent = (text: string) => {
    if (!text) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    liveEvents.value = [{ id, text }, ...liveEvents.value].slice(0, 3);
    setTimeout(() => {
      liveEvents.value = liveEvents.value.filter((x) => x.id !== id);
    }, 3200);
  };

  return { liveEvents, pushLiveEvent };
};
