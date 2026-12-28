// crypto.randomUUID only exists on https and localhost, so it's missing over Wi-Fi and in the phone app.
export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
