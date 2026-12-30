/** Turnstile の部品が渡した token が、人間かを確かめ終えた印か。違えば理由を記録に残す */
export async function isHuman(secret: string, token: string): Promise<boolean> {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret, response: token }),
  });
  const result = await response.json<{ success: boolean; "error-codes"?: string[] }>();
  if (!result.success) console.error("Turnstile:", result["error-codes"]);
  return result.success;
}
