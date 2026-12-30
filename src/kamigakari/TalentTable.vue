<script setup lang="ts">
import "./talents.css";

/** タレントを書く表の、列の幅と見出し。default に行を並べる。effectsShown の間は取得元と効果と参照の見出しも出す */
defineProps<{ effectsShown: boolean }>();

const headings = ["取得", "増", "印", "名称", "タイミング", "距離", "対象", "コスト", "制限"];
</script>

<template>
  <div class="grid-table stacks talent-table">
    <slot></slot>
    <div class="grid-row headings" aria-hidden="true">
      <span v-for="name in headings" :key="name" class="caption">{{ name }}</span>
      <span v-show="effectsShown" class="caption source">取得元</span>
      <span v-show="effectsShown" class="caption effect">効果</span>
      <span v-show="effectsShown" class="caption reference">参照</span>
    </div>
  </div>
</template>
