/**
 * Согласие на внешние виджеты (карта, отзывы).
 * Хранится в localStorage, чтобы фасады могли загрузиться сразу при монтировании,
 * даже если событие `pd:cookie-accepted` было отправлено раньше (AGENTS.md, п.4).
 */

export const COOKIE_STORAGE_KEY = 'pd_cookie_choice';
export const COOKIE_EVENT = 'pd:cookie-accepted';

/** Пользователь разрешил внешние виджеты (нажал «Принять»). */
export function hasWidgetConsent(): boolean {
  try {
    return localStorage.getItem(COOKIE_STORAGE_KEY) === 'all';
  } catch {
    return false;
  }
}

/** Выбор сохранён (любой из двух вариантов) — баннер больше не показываем. */
export function hasCookieChoice(): boolean {
  try {
    return localStorage.getItem(COOKIE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveCookieChoice(choice: 'all' | 'necessary'): void {
  try {
    localStorage.setItem(COOKIE_STORAGE_KEY, choice);
  } catch {
    // приватный режим: без хранилища выбор живёт до перезагрузки
  }
}

/** Сообщить фасадам, что согласие выдано в этой сессии. */
export function announceConsent(): void {
  window.dispatchEvent(new CustomEvent(COOKIE_EVENT));
}
