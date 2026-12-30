<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { homeUrl } from "../common/address";
import type { GameInfo } from "../common/game-info";
import ActionForm from "../components/ActionForm.vue";
import LabeledInput from "../components/LabeledInput.vue";
import SectionBox from "../components/SectionBox.vue";
import SectionFrame from "../components/SectionFrame.vue";
import { proveHuman } from "../components/turnstile";
import { loginIdPattern } from "./api";
import { accountUrl, loginIdUrl, resetUrl } from "./login";
import NewPasswordFields from "./NewPasswordFields.vue";
import PlainPage from "./PlainPage.vue";
import { tidiedCode } from "./recovery-code";
import { checkRecovery, findLoginId, logIn, register, turnstileSiteKey } from "./storage";

/** ログイン画面。game は、ログインした後に一覧画面を開くゲーム。なければサイトのトップページを開く */
const { game } = defineProps<{ game?: GameInfo }>();

/** ログイン ID とパスワードと復旧用の番号の、それぞれを書く欄の属性 */
const idField = {
  label: "ID",
  type: "text",
  autocomplete: "username",
  autocapitalize: "off",
  required: true,
};
const passwordField = {
  label: "パスワード",
  type: "password",
  autocomplete: "current-password",
  required: true,
};
const codeField = {
  label: "復旧用の番号",
  type: "text",
  autocomplete: "off",
  autocapitalize: "characters",
  class: "code",
  required: true,
};

const loginId = ref("");
const password = ref("");
async function startLogin() {
  const playerName = await logIn(loginId.value, password.value);
  location.assign(playerName === "" ? accountUrl(game?.game) : homeUrl(game?.game));
}

const idRule = "半角の英数字と「-」と「_」で 3 文字から 32 文字";
const newId = ref("");
const newPassword = ref("");
const humanCheck = useTemplateRef("human-check");
async function createAccount() {
  const token = await proveHuman(humanCheck.value!, await turnstileSiteKey());
  await register(newId.value, newPassword.value, token);
  location.assign(accountUrl(game?.game));
}

const code = ref("");
const forgottenPasswordId = ref("");
/** 確かめ終えた後に出す、パスワードを再設定する画面のアドレス */
const resetLink = ref("");
async function checkCode() {
  resetLink.value = "";
  const recovery = { loginId: forgottenPasswordId.value, recoveryCode: tidiedCode(code.value) };
  await checkRecovery(recovery);
  resetLink.value = resetUrl(recovery.loginId, recovery.recoveryCode, game?.game);
}

const forgottenIdCode = ref("");
const forgottenIdPassword = ref("");
/** 確かめ終えた後に出す、ログイン ID を確かめる画面のアドレス */
const idLink = ref("");
async function checkPassword() {
  idLink.value = "";
  const found = await findLoginId(tidiedCode(forgottenIdCode.value), forgottenIdPassword.value);
  idLink.value = loginIdUrl(found, game?.game);
}
</script>

<template>
  <PlainPage title="ログイン" :return-to="game">
    <SectionFrame id="login" title="ログイン">
      <ActionForm button="ログイン" :action="startLogin">
        <LabeledInput v-model="loginId" v-bind="idField" />
        <LabeledInput v-model="password" v-bind="passwordField" />
      </ActionForm>
    </SectionFrame>

    <SectionBox id="register" title="アカウントを作る" :open="false">
      <ActionForm button="アカウントを作る" :action="createAccount">
        <LabeledInput
          v-model="newId"
          v-bind="idField"
          :note="idRule"
          :pattern="loginIdPattern"
          :title="idRule"
        />
        <NewPasswordFields v-model="newPassword" />
        <div ref="human-check"></div>
      </ActionForm>
    </SectionBox>

    <SectionBox id="forgotten-password" title="パスワードを忘れた" :open="false">
      <ActionForm button="確かめる" :action="checkCode">
        <LabeledInput v-model="code" v-bind="codeField" />
        <LabeledInput v-model="forgottenPasswordId" v-bind="idField" />
      </ActionForm>
      <p v-if="resetLink"><a :href="resetLink">パスワードを再設定する</a></p>
    </SectionBox>

    <SectionBox id="forgotten-id" title="ID を忘れた" :open="false">
      <ActionForm button="確かめる" :action="checkPassword">
        <LabeledInput v-model="forgottenIdCode" v-bind="codeField" />
        <LabeledInput v-model="forgottenIdPassword" v-bind="passwordField" />
      </ActionForm>
      <p v-if="idLink"><a :href="idLink">ID を確かめる</a></p>
    </SectionBox>
  </PlainPage>
</template>

<style scoped>
a {
  color: var(--main-text);
}
</style>
