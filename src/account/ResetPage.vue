<script setup lang="ts">
import { ref } from "vue";
import type { GameInfo } from "../common/game-info";
import ActionForm from "../components/ActionForm.vue";
import LabeledInput from "../components/LabeledInput.vue";
import SectionFrame from "../components/SectionFrame.vue";
import { loginUrl } from "./login";
import NewPasswordFields from "./NewPasswordFields.vue";
import PlainPage from "./PlainPage.vue";
import { resetPassword } from "./storage";

/** パスワードを再設定する画面。game は、ログインした後に一覧画面を開くゲーム */
const { loginId, recoveryCode, game } = defineProps<{
  loginId: string;
  recoveryCode: string;
  game?: GameInfo;
}>();

const password = ref("");
async function reset() {
  await resetPassword({ loginId, recoveryCode }, password.value);
  location.assign(loginUrl(game?.game));
}
</script>

<template>
  <PlainPage title="パスワードの再設定" :return-to="game">
    <SectionFrame id="reset" title="パスワードの再設定">
      <ActionForm button="再設定する" :action="reset">
        <LabeledInput
          :model-value="loginId"
          label="ID"
          type="text"
          autocomplete="username"
          readonly
        />
        <NewPasswordFields v-model="password" />
        <p class="note">再設定すると、このアカウントのすべての端末がログアウトします。</p>
      </ActionForm>
    </SectionFrame>
  </PlainPage>
</template>
