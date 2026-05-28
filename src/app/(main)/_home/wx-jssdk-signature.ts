/**
 * 微信 JS-SDK 签名负载。本次仅作为契约 stub,后续阶段从测试环境取签名 URL。
 */
type WxJsSdkSignaturePayload = {
  appId: string;
  timestamp: number;
  nonceStr: string;
  signature: string;
};

/**
 * 微信 JS-SDK 签名接口的契约 stub。本次始终返回 `null`,即视为微信路径不可用。
 *
 * 后续阶段将由 `getWxJsSdkSignature` 在内部完成「拉取签名 + `wx.config` 注入 +
 * `wx.ready` 等待」三件事;在那之前 `requestLocation` 看到 `null` 就走浏览器兜底
 * 或返回 `'failed'`,不会触发任何真实的微信调用。
 *
 * 本函数被独立放置于此文件,以便在 `home-location.test.ts` 中通过 `vi.mock` 拦截
 * 微信路径的签名结果(同模块内的 lexical 引用无法被 ESM 模块 mock 拦截)。
 * @returns 始终为 `null`,表示当前环境无可用的微信 JS-SDK 签名。
 */
export async function getWxJsSdkSignature(): Promise<WxJsSdkSignaturePayload | null> {
  // 微信签名 stub:本次始终返回 `null`。`await null` 让函数体内有真实的 await 表达式,
  // 同时满足 `require-await` 与 `promise-function-async` 两条规则。
  await Promise.resolve();
  return null;
}
