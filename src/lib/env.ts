/**
 * Единая точка чтения серверных переменных окружения.
 *
 * Зачем не просто import.meta.env: Vite подставляет значения import.meta.env
 * на этапе сборки. В Docker/Render сборка и запуск разнесены, поэтому
 * POCKETBASE_URL, SITE_URL и токены должны читаться в рантайме из process.env.
 * Значения со сборки остаются запасным вариантом для локальной разработки.
 */

const BUILD_ENV = {
  SITE_URL: import.meta.env.SITE_URL as string | undefined,
  PUBLIC_SITE_URL: import.meta.env.PUBLIC_SITE_URL as string | undefined,
  POCKETBASE_URL: import.meta.env.POCKETBASE_URL as string | undefined,
  TELEGRAM_BOT_TOKEN: import.meta.env.TELEGRAM_BOT_TOKEN as string | undefined,
  TELEGRAM_CHAT_ID: import.meta.env.TELEGRAM_CHAT_ID as string | undefined,
  SMTP_HOST: import.meta.env.SMTP_HOST as string | undefined,
  SMTP_FROM: import.meta.env.SMTP_FROM as string | undefined,
  ADMIN_EMAIL: import.meta.env.ADMIN_EMAIL as string | undefined,
} as const;

export type EnvKey = keyof typeof BUILD_ENV;

/**
 * process.env без ссылки на глобальный `process`: в клиентских бандлах его нет,
 * а типы Node подключать к проекту ради одного поля не хочется.
 */
function runtimeEnv(): Record<string, string | undefined> | undefined {
  const runtime = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return runtime?.env;
}

/** Значение переменной: сначала рантайм (process.env), затем значение со сборки. */
export function env(key: EnvKey): string | undefined {
  const value = runtimeEnv()?.[key];
  if (value !== undefined && value !== '') return value;
  const fallback = BUILD_ENV[key];
  return fallback === '' ? undefined : fallback;
}

/** Значение с обязательным фолбэком. */
export function envOr(key: EnvKey, fallback: string): string {
  return env(key) ?? fallback;
}
