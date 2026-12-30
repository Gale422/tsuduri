<script setup lang="ts">
import SidePanel from "../components/SidePanel.vue";
import { standardDesign } from "./design";
import type { SheetDesign } from "./design";

/** シートの装飾設定のパネル */
const open = defineModel<boolean>("open", { required: true });
const design = defineModel<SheetDesign>("design", { required: true });

const colors = [
  {
    name: "メインカラー",
    ranges: [
      { key: "mainHue", label: "色相", max: 360 },
      { key: "mainSaturation", label: "彩度", max: 100 },
      { key: "mainLightness", label: "輝度", max: 100 },
    ],
  },
  {
    name: "サブカラー",
    ranges: [
      { key: "subHue", label: "色相", max: 360 },
      { key: "subSaturation", label: "色の濃さ", max: 100 },
    ],
  },
] as const;

const samples = [
  { name: "ライトモード", scheme: "light" },
  { name: "ダークモード", scheme: "dark" },
];

const reset = () => (design.value = standardDesign());
</script>

<template>
  <SidePanel v-model:open="open" title="シートデザインカスタム">
    <section v-for="{ name, ranges } in colors" :key="name">
      <h3>{{ name }}</h3>
      <label v-for="{ key, label, max } in ranges" :key="key" class="grid-row">
        <span>{{ label }}</span>
        <input v-model.number="design[key]" type="range" min="0" :max />
        <output>{{ design[key] }}</output>
      </label>
    </section>
    <button type="button" class="plain" @click="reset">色をデフォルトに戻す</button>
    <section>
      <h3>見本</h3>
      <div
        v-for="{ name, scheme } in samples"
        :key="name"
        class="sample full"
        :style="{ colorScheme: scheme }"
      >
        <p class="name">{{ name }}</p>
        <div class="box">
          <b>見出し</b>
          <p class="sum">総計 <span class="calculated">12</span></p>
          <input type="text" readonly value="入力欄" tabindex="-1" :aria-label="`${name}の入力欄の見本`" />
        </div>
      </div>
    </section>
  </SidePanel>
</template>

<style scoped>
section {
  display: grid;
  grid-template-columns: auto 1fr 3em;
  gap: 0.6rem;
  align-items: center;

  & + section,
  .plain + & {
    margin-top: calc(var(--space) * 1.5);
  }
}

.plain {
  margin-top: var(--space);
}

h3 {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 0.875rem;
}

input[type="range"] {
  width: 100%;
  accent-color: var(--main-text);
}

output {
  text-align: right;
}

.sample {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--page);
  color: var(--ink);
}

.name {
  margin: 0;
  padding: var(--gap) var(--space);
  background: var(--main);
  color: var(--on-main);
  font: bold 1.125rem/1.6 var(--serif);
}

.box {
  display: grid;
  gap: var(--gap);
  margin: var(--space);
  padding: var(--gap) var(--space) var(--space);

  b {
    color: var(--main-text);
  }
}

.sum {
  margin: 0;
  padding: 0 0.5em;
}
</style>
