<script lang="ts">
  import { Dialog } from 'bits-ui';
  import BookingForm from './BookingForm.svelte';
  import { onMount } from 'svelte';

  let open = $state(false);

  // Модалка открывается глобальным событием из любых кнопок («Забронировать стол»).
  // bits-ui сам держит focus-trap, Escape и возврат фокуса.
  onMount(() => {
    const handler = () => {
      open = true;
    };
    window.addEventListener('booking:open', handler);
    if (window.location.hash === '#booking') open = true;
    return () => window.removeEventListener('booking:open', handler);
  });
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="modal-overlay" />
    <Dialog.Content class="modal-content" aria-describedby="booking-modal-desc">
      <div class="modal-head">
        <div>
          <p class="modal-eyebrow">Бронирование стола</p>
          <Dialog.Title class="modal-title">Оставьте заявку</Dialog.Title>
        </div>
        <Dialog.Close class="modal-close" aria-label="Закрыть окно бронирования">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </Dialog.Close>
      </div>

      <Dialog.Description id="booking-modal-desc" class="modal-desc">
        Позвоним и подтвердим. Стол держим пятнадцать минут после забронированного времени.
      </Dialog.Description>

      <div class="modal-body">
        <BookingForm variant="modal" onSuccess={() => { /* оставляем открытой — там экран успеха */ }} />
      </div>

      <p class="modal-foot">
        Или позвоните: <a href="tel:+74951204518">+7 (495) 120-45-18</a>
      </p>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  /* bits-ui рендерит портал вне Svelte-скоупа, поэтому корневые
     элементы стилизуем через :global. */
  :global(.modal-overlay) {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: color-mix(in srgb, var(--color-ink) 62%, transparent);
    transition: opacity 250ms var(--ease-craft);
  }

  :global(.modal-overlay[data-state='closed']) {
    opacity: 0;
  }

  :global(.modal-content) {
    position: fixed;
    left: 50%;
    top: 50%;
    z-index: 81;
    width: min(100% - 1.5rem, 34rem);
    max-height: min(92vh, 46rem);
    overflow-y: auto;
    transform: translate(-50%, -50%);
    background: var(--color-paper);
    border: 1px solid var(--color-line);
    padding: 1.5rem 1.25rem 1.25rem;
    box-shadow: 0 24px 60px -32px color-mix(in srgb, var(--color-ink) 45%, transparent);
  }

  @media (min-width: 640px) {
    :global(.modal-content) {
      padding: 2rem 1.75rem 1.5rem;
    }
  }

  .modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }

  .modal-eyebrow {
    font-size: 0.625rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-muted);
    margin-bottom: 0.375rem;
  }

  :global(.modal-title) {
    font-family: var(--font-display);
    font-size: 1.75rem;
    line-height: 1.08;
    letter-spacing: -0.02em;
  }

  :global(.modal-close) {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border: 1px solid var(--color-line);
    color: var(--color-muted);
    background: transparent;
    transition: color 300ms var(--ease-craft), border-color 300ms var(--ease-craft);
  }

  :global(.modal-close:hover) {
    color: var(--color-ink);
    border-color: var(--color-ink);
  }

  :global(.modal-desc) {
    margin-top: 0.625rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--color-muted);
    max-width: 44ch;
  }

  .modal-body {
    margin-top: 1.5rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--color-line);
  }

  .modal-foot {
    margin-top: 1.25rem;
    font-size: 0.75rem;
    color: var(--color-muted);
  }

  .modal-foot a {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 3px;
  }
</style>
