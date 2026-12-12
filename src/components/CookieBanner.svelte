<script lang="ts">
  import { onMount } from 'svelte';
  import {
    announceConsent,
    hasCookieChoice,
    saveCookieChoice,
  } from '../lib/consent';

  let visible = $state(false);

  onMount(() => {
    // Баннер нужен только тем, кто ещё не сделал выбор.
    if (hasCookieChoice()) return;

    const timer = setTimeout(() => (visible = true), 1200);
    return () => clearTimeout(timer);
  });

  function choose(choice: 'all' | 'necessary') {
    saveCookieChoice(choice);
    visible = false;

    // «Принять» разрешает внешние виджеты (карта, отзывы) без повторного клика.
    if (choice === 'all') announceConsent();
  }
</script>

{#if visible}
  <div class="cookie-banner" role="region" aria-label="Согласие на использование файлов cookie">
    <div class="cookie-inner">
      <p class="cookie-text">
        Используем технические файлы cookie для работы сайта. Внешние виджеты —
        Яндекс.Карты и отзывы — подключаются только после вашего согласия.
        <a href="/legal/privacy" class="cookie-link">Подробнее</a>
      </p>
      <div class="cookie-actions">
        <button type="button" class="cookie-btn cookie-btn-ghost" onclick={() => choose('necessary')}>
          Только необходимые
        </button>
        <button type="button" class="cookie-btn cookie-btn-solid" onclick={() => choose('all')}>
          Принять
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .cookie-banner {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 70;
    padding: 0.75rem;
  }

  .cookie-inner {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    max-width: 72rem;
    margin: 0 auto;
    padding: 0.875rem 1rem;
    background: var(--color-kraft);
    border: 1px solid var(--color-line);
    box-shadow: 0 18px 40px -28px color-mix(in srgb, var(--color-ink) 50%, transparent);
  }

  @media (min-width: 768px) {
    .cookie-inner {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
      padding: 0.875rem 1.25rem;
    }
  }

  .cookie-text {
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--color-muted);
    max-width: 60ch;
  }

  .cookie-link {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 3px;
    white-space: nowrap;
  }

  .cookie-link:hover {
    text-decoration-color: var(--color-terra);
  }

  .cookie-actions {
    display: flex;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .cookie-btn {
    min-height: 2.375rem;
    padding: 0.5rem 0.875rem;
    font-size: 0.8125rem;
    font-weight: 500;
    border: 1px solid var(--color-line);
    transition: all 300ms var(--ease-craft);
    cursor: pointer;
    white-space: nowrap;
  }

  .cookie-btn-ghost {
    background: transparent;
    color: var(--color-ink);
  }

  .cookie-btn-ghost:hover {
    border-color: var(--color-ink);
  }

  .cookie-btn-solid {
    background: var(--color-ink);
    border-color: var(--color-ink);
    color: var(--color-paper);
  }

  .cookie-btn-solid:hover {
    background: var(--color-terra);
    border-color: var(--color-terra);
  }
</style>
