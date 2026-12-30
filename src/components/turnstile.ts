/** Turnstile のスクリプトが window に置くもののうち、使うもの */
interface Turnstile {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      appearance: "interaction-only";
      callback: (token: string) => void;
      "error-callback": (code: string) => void;
      "unsupported-callback": () => void;
    },
  ): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
    onTurnstileLoad?: () => void;
  }
}

const scriptUrl =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";

/** Turnstile のスクリプトを、まだ読み込んでいなければ読み込む */
async function loadTurnstile(): Promise<Turnstile> {
  if (!window.turnstile) {
    await new Promise<void>((resolve, reject) => {
      window.onTurnstileLoad = resolve;
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.onerror = () => reject(new Error("人間かを確かめる部品を読み込めませんでした。"));
      document.head.append(script);
    });
  }
  return window.turnstile!;
}

/**
 * 利用者が人間かを Turnstile で確かめて、確かめ終えた印を返す。確かめられなければ例外を投げる。
 * 利用者の操作が要る時だけ、確かめの部品を container の中に出す
 */
export async function proveHuman(container: HTMLElement, siteKey: string): Promise<string> {
  const turnstile = await loadTurnstile();
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const widgetId = turnstile.render(container, {
    sitekey: siteKey,
    appearance: "interaction-only",
    callback: resolve,
    "error-callback": (code) => reject(new Error(`人間かを確かめられませんでした（${code}）。`)),
    "unsupported-callback": () => reject(new Error("このブラウザでは人間かを確かめられません。")),
  });
  try {
    return await promise;
  } finally {
    turnstile.remove(widgetId);
  }
}
