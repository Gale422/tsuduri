import { ref, watchEffect } from "vue";

/** ページがダークモードか。変えるとページに反映し、ブラウザに記憶する */
export const dark = ref(localStorage.getItem("theme") === "dark");

watchEffect(() => {
  const theme = dark.value ? "dark" : "light";
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem("theme", theme);
});
