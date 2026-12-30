<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { homeUrl } from "../common/address";
import type { GameInfo } from "../common/game-info";
import ActionForm from "../components/ActionForm.vue";
import LabeledInput from "../components/LabeledInput.vue";
import NoticeBar from "../components/NoticeBar.vue";
import SectionBox from "../components/SectionBox.vue";
import SectionFrame from "../components/SectionFrame.vue";
import { playerNameLimit } from "./api";
import type { AccountOpening } from "./api";
import NewPasswordFields from "./NewPasswordFields.vue";
import PlainPage from "./PlainPage.vue";
import { spacedCode } from "./recovery-code";
import { changePassword, deleteAccount, renameAccount } from "./storage";

/**
 * アカウント設定画面。game は、初めてユーザー名を決めた後とアカウントを消した後に一覧画面を開くゲーム。
 * なければサイトのトップページを開く
 */
const { opening, game } = defineProps<{ opening: AccountOpening; game?: GameInfo }>();
const goHome = () => location.assign(homeUrl(game?.game));

const notice = useTemplateRef("notice");
const notify = (text: string) => notice.value!.notify(text);

const shownCode = spacedCode(opening.recoveryCode);
const copyCode = () =>
  navigator.clipboard.writeText(shownCode).then(
    () => notify("番号を写しました。"),
    () => notify("番号を写せませんでした。番号を選んで写してください。"),
  );

const playerName = ref(opening.playerName);
async function rename() {
  playerName.value = playerName.value.trim();
  await renameAccount(playerName.value);
  if (opening.playerName === "") goHome();
  else notify("ユーザー名を変えました。");
}

const currentPassword = ref("");
const newPassword = ref("");
/** パスワードの欄の組の番号。変えると欄を空から作り直す */
const passwordForm = ref(0);
async function replacePassword() {
  await changePassword(opening.loginId, currentPassword.value, newPassword.value);
  currentPassword.value = newPassword.value = "";
  passwordForm.value++;
  notify("パスワードを変えました。ほかの端末はログアウトしました。");
}

const deletionPassword = ref("");
async function remove() {
  await deleteAccount(opening.loginId, deletionPassword.value);
  goHome();
}
</script>

<template>
  <PlainPage title="アカウント設定" :return-to="game">
    <SectionFrame id="recovery-code" title="復旧用の番号">
      <p>ID かパスワードを忘れた時に使います。必ず控えてください。</p>
      <p class="code">
        <b>{{ shownCode }}</b>
        <button type="button" class="plain" @click="copyCode">番号を写す</button>
      </p>
      <ul>
        <li>見間違えやすいので、写真ではなくメモ帳などに文字のまま保存してください。</li>
        <li>保存した番号が、この画面の番号と同じかを確かめてください。</li>
      </ul>
    </SectionFrame>

    <SectionFrame id="player-name" title="ユーザー名">
      <ActionForm :button="opening.playerName ? '変える' : '決める'" :action="rename">
        <LabeledInput
          v-model="playerName"
          label="ユーザー名"
          note="この名前が、プレイヤー名としてシートと一覧に出ます。"
          :problem="playerName.trim() ? '' : 'ユーザー名を入力してください。'"
          type="text"
          autocomplete="nickname"
          :maxlength="playerNameLimit"
          required
        />
      </ActionForm>
    </SectionFrame>

    <SectionFrame id="password" title="パスワード">
      <ActionForm :key="passwordForm" button="変える" :action="replacePassword">
        <LabeledInput
          :model-value="opening.loginId"
          label="ID"
          type="text"
          autocomplete="username"
          readonly
        />
        <LabeledInput
          v-model="currentPassword"
          label="今のパスワード"
          type="password"
          autocomplete="current-password"
          required
        />
        <NewPasswordFields v-model="newPassword" />
        <p class="note">変えると、ほかの端末はログアウトします。</p>
      </ActionForm>
    </SectionFrame>

    <SectionBox id="deletion" title="アカウントの削除" :open="false">
      <p>あなたが作ったシートも全部削除します。削除したものは元に戻せません。</p>
      <ActionForm button="アカウントを削除" :action="remove">
        <LabeledInput
          :model-value="opening.loginId"
          label="ID"
          type="text"
          autocomplete="username"
          readonly
        />
        <LabeledInput
          v-model="deletionPassword"
          label="パスワード"
          type="password"
          autocomplete="current-password"
          required
        />
      </ActionForm>
    </SectionBox>

    <div class="notices"><NoticeBar ref="notice" /></div>
  </PlainPage>
</template>

<style scoped>
.code {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space);
  align-items: center;

  b {
    font: bold 1.4rem var(--mono);
    letter-spacing: 0.08em;
    user-select: all;
  }
}

ul {
  margin: 0;
  padding-left: 1.4em;
}

/* お知らせを、画面の下の端に出す */
.notices {
  position: fixed;
  inset: auto 0 0;
}
</style>
