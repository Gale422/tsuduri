<script setup lang="ts">
import { ref } from "vue";
import { japanTime } from "../common/date";
import { sheetUrl } from "../common/address";
import PopupWindow from "../components/PopupWindow.vue";
import { listVersions, nameVersion } from "./storage";
import { versionNameLimit, versionSearch } from "./versions";
import type { Version } from "./versions";

/**
 * シートの版の一覧を開くボタン。viewed は今見ている版。
 * isAuthor なら viewed に名前を付けられて、付けた後にページを読み込み直す
 */
const { game, id, viewed } = defineProps<{
  game: string;
  id: string;
  viewed: Version;
  isAuthor: boolean;
}>();

/** 新しい順の版。まだ受け取っていなければ空 */
const versions = ref<Version[]>([]);
const name = ref(viewed.name);

const alertReason = (error: Error) => alert(error.message);

async function load() {
  versions.value = (await listVersions(game, id)).toReversed();
}

async function send() {
  await nameVersion(game, id, { savedAt: viewed.savedAt, name: name.value });
  location.reload();
}
</script>

<template>
  <PopupWindow label="過去ログ" title="過去ログ（バックアップ）" @open="load().catch(alertReason)">
    <ul>
      <li v-for="(version, index) in versions" :key="version.savedAt">
        <a
          class="menu-item"
          :href="sheetUrl(game, id, index === 0 ? '' : versionSearch(version.savedAt))"
          :aria-current="version.savedAt === viewed.savedAt && 'page'"
        >
          <b v-if="version.name">{{ version.name }}</b>
          {{ index === 0 ? "最新: " : "" }}{{ japanTime(version.savedAt) }}
        </a>
      </li>
    </ul>
    <details v-if="isAuthor">
      <summary>閲覧中のログ{{ viewed.name ? "の名前をつけなおす" : "に名前をつける" }}</summary>
      <form @submit.prevent="send().catch(alertReason)">
        <input v-model="name" type="text" aria-label="ログの名前" :maxlength="versionNameLimit" />
        <button type="submit" class="plain">命名</button>
      </form>
    </details>
  </PopupWindow>
</template>

<style scoped>
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

[aria-current="page"] {
  background: var(--main);
  color: var(--on-main);
}

details {
  margin-top: var(--gap);
}

summary {
  cursor: pointer;
}

form {
  display: flex;
  align-items: center;
}
</style>
