<script lang="ts">
  import type { Review } from '../lib/content';
  import { validateReview } from '../lib/validation';
  import { COOKIE_EVENT, hasWidgetConsent } from '../lib/consent';

  interface Props {
    initialReviews: Review[];
    compact?: boolean;
  }

  let { initialReviews, compact = false }: Props = $props();

  type Tab = 'guests' | 'yandex' | 'gis';

  let tab = $state<Tab>('guests');
  let formOpen = $state(false);

  let externalAllowed = $state(false);

  $effect(() => {
    if (hasWidgetConsent()) {
      externalAllowed = true;
      return;
    }

    const handler = () => {
      externalAllowed = true;
    };
    window.addEventListener(COOKIE_EVENT, handler);
    return () => window.removeEventListener(COOKIE_EVENT, handler);
  });

  const externalTabs: Record<Exclude<Tab, 'guests'>, { label: string; href: string; note: string }> = {
    yandex: {
      label: 'Яндекс',
      href: 'https://yandex.ru/maps/?ll=37.6423%2C55.7592&z=17',
      note: 'Отзывы на Яндекс.Картах. Откроются в новой вкладке — виджет на сайте не грузим, чтобы не передавать IP без согласия.',
    },
    gis: {
      label: '2ГИС',
      href: 'https://2gis.ru/moscow',
      note: 'Отзывы в 2ГИС. Откроются в новой вкладке — без встроенных скриптов на странице.',
    },
  };

  // ── Форма отзыва ──
  let author = $state('');
  let text = $state('');
  let rating = $state(5);
  let visitDate = $state('');
  let pdConsent = $state(false);
  let honeypot = $state('');
  let errors = $state<Record<string, string>>({});
  let formStatus = $state<'idle' | 'sending' | 'success' | 'error'>('idle');
  let formMessage = $state('');

  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const maxVisit = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  async function submitReview(event: SubmitEvent) {
    event.preventDefault();
    formMessage = '';

    const result = validateReview({ author, text, rating, visitDate, pdConsent, honeypot });
    errors = Object.fromEntries(
      Object.entries(result.errors).filter(([, value]) => Boolean(value)),
    ) as Record<string, string>;

    if (!result.ok) return;

    formStatus = 'sending';
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        errors?: Record<string, string>;
      };

      if (!response.ok || !data.ok) {
        formStatus = 'error';
        if (data.errors) errors = { ...errors, ...data.errors };
        formMessage = data.message ?? 'Не получилось отправить отзыв. Попробуйте позже.';
        return;
      }

      formStatus = 'success';
      formMessage = data.message ?? 'Спасибо. Отзыв ушёл на модерацию.';
      author = '';
      text = '';
      visitDate = '';
      pdConsent = false;
    } catch {
      formStatus = 'error';
      formMessage = 'Сеть подвела. Попробуйте ещё раз через минуту.';
    }
  }

  function starsLabel(value: number): string {
    return ['', 'плохо', 'так себе', 'нормально', 'хорошо', 'отлично'][value] ?? '';
  }

  function formatDate(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const visibleReviews = $derived(compact ? initialReviews.slice(0, 3) : initialReviews);
</script>

<div class="reviews">
  <div class="tabs" role="tablist" aria-label="Источники отзывов">
    <button
      type="button"
      role="tab"
      class="tab"
      class:active={tab === 'guests'}
      aria-selected={tab === 'guests'}
      onclick={() => (tab = 'guests')}
    >
      Отзывы гостей
    </button>
    {#each Object.entries(externalTabs) as [key, value]}
      <button
        type="button"
        role="tab"
        class="tab"
        class:active={tab === key}
        aria-selected={tab === key}
        onclick={() => (tab = key as Tab)}
      >
        {value.label}
      </button>
    {/each}
  </div>

  {#if tab === 'guests'}
    <div class="review-grid" role="tabpanel">
      {#if visibleReviews.length === 0}
        <p class="review-empty">Пока отзывов нет — станьте первым, кто расскажет.</p>
      {/if}
      {#each visibleReviews as review}
        <article class="review-card">
          <div class="review-stars" aria-label={`Оценка: ${review.rating} из 5`}>
            {#each [1, 2, 3, 4, 5] as star}
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill={star <= review.rating ? 'currentColor' : 'none'}
                stroke="currentColor"
                stroke-width="1.2"
                class:filled={star <= review.rating}
                aria-hidden="true"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            {/each}
          </div>
          <p class="review-text">{review.text}</p>
          <footer class="review-foot">
            <span class="review-author">{review.author}</span>
            {#if review.visitDate}
              <span class="review-date">{formatDate(review.visitDate)}</span>
            {/if}
          </footer>
        </article>
      {/each}
    </div>

    {#if !compact}
      <div class="review-form-toggle">
        {#if !formOpen}
          <button type="button" class="btn btn-ghost" onclick={() => (formOpen = true)}>
            Оставить отзыв
          </button>
        {:else if formStatus === 'success'}
          <div class="form-success" role="status">
            <p>{formMessage}</p>
            <button
              type="button"
              class="text-btn"
              onclick={() => {
                formOpen = false;
                formStatus = 'idle';
              }}>Закрыть</button
            >
          </div>
        {:else}
          <form class="review-form" onsubmit={submitReview} novalidate>
            <p class="form-title">Ваш отзыв</p>

            <div class="form-row">
              <div class="form-field">
                <label class="field-label" for="review-author">Имя</label>
                <input
                  id="review-author"
                  class="field"
                  type="text"
                  maxlength="40"
                  bind:value={author}
                  aria-invalid={errors.author ? 'true' : 'false'}
                  required
                />
                {#if errors.author}<p class="field-error">{errors.author}</p>{/if}
              </div>

              <div class="form-field">
                <label class="field-label" for="review-date">Дата визита</label>
                <input
                  id="review-date"
                  class="field"
                  type="date"
                  max={maxVisit}
                  bind:value={visitDate}
                  aria-invalid={errors.visitDate ? 'true' : 'false'}
                />
                {#if errors.visitDate}<p class="field-error">{errors.visitDate}</p>{/if}
              </div>
            </div>

            <div class="form-field">
              <span class="field-label" id="rating-label">Оценка</span>
              <div class="rating-row" role="radiogroup" aria-labelledby="rating-label">
                {#each [1, 2, 3, 4, 5] as value}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} — ${starsLabel(value)}`}
                    class="rating-star"
                    class:active={value <= rating}
                    onclick={() => (rating = value)}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill={value <= rating ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.2" aria-hidden="true">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                {/each}
                <span class="rating-label">{starsLabel(rating)}</span>
              </div>
            </div>

            <div class="form-field">
              <label class="field-label" for="review-text">Отзыв</label>
              <textarea
                id="review-text"
                class="field review-textarea"
                rows="4"
                maxlength="1200"
                bind:value={text}
                placeholder="Что заказывали, как обслужили, что запомнилось"
                aria-invalid={errors.text ? 'true' : 'false'}
                required
              ></textarea>
              <p class="field-hint">{text.length} / 1200</p>
              {#if errors.text}<p class="field-error">{errors.text}</p>{/if}
            </div>

            <div class="honeypot" aria-hidden="true">
              <label for="review-company">Компания</label>
              <input id="review-company" type="text" tabindex="-1" autocomplete="off" bind:value={honeypot} />
            </div>

            <label class="consent-label" for="review-consent">
              <input
                id="review-consent"
                type="checkbox"
                class="consent-checkbox"
                bind:checked={pdConsent}
                aria-invalid={errors.pdConsent ? 'true' : 'false'}
              />
              <span>
                Согласен на обработку персональных данных согласно
                <a href="/legal/privacy" target="_blank" rel="noopener">Политике</a> и
                <a href="/legal/consent" target="_blank" rel="noopener">Согласию</a>.
              </span>
            </label>
            {#if errors.pdConsent}<p class="field-error">{errors.pdConsent}</p>{/if}

            {#if formMessage && formStatus === 'error'}
              <p class="form-alert" role="alert">{formMessage}</p>
            {/if}

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" disabled={formStatus === 'sending'}>
                {formStatus === 'sending' ? 'Отправляем…' : 'Отправить отзыв'}
              </button>
              <button type="button" class="text-btn" onclick={() => (formOpen = false)}>Отмена</button>
            </div>
            <p class="form-note">
              Отзыв проходит модерацию. Публикуем в течение дня, без правок текста.
            </p>
          </form>
        {/if}
      </div>
    {/if}
  {:else}
    <div class="external-panel" role="tabpanel">
      <p>{externalTabs[tab].note}</p>
      {#if externalAllowed}
        <a class="btn btn-primary" href={externalTabs[tab].href} target="_blank" rel="noopener noreferrer">
          Открыть отзывы
        </a>
      {:else}
        <p class="external-hint">
          Внешний сервис откроется по кнопке — без передачи вашего IP до вашего решения.
        </p>
        <a class="btn btn-ghost" href={externalTabs[tab].href} target="_blank" rel="noopener noreferrer">
          Перейти на {externalTabs[tab].label}
        </a>
      {/if}
    </div>
  {/if}

  {#if compact}
    <a href="/reviews" class="all-reviews-link">Все отзывы и форма</a>
  {/if}
</div>

<style>
  .reviews {
    width: 100%;
  }

  .tabs {
    display: flex;
    gap: 0.25rem;
    border-bottom: 1px solid var(--color-line);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .tabs::-webkit-scrollbar {
    display: none;
  }

  .tab {
    padding: 0.625rem 0.875rem;
    font-size: 0.8125rem;
    color: var(--color-muted);
    background: transparent;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    transition: color 300ms var(--ease-craft), border-color 300ms var(--ease-craft);
    white-space: nowrap;
    cursor: pointer;
  }

  .tab:hover {
    color: var(--color-ink);
  }

  .tab.active {
    color: var(--color-ink);
    border-bottom-color: var(--color-terra);
  }

  .review-grid {
    display: grid;
    gap: 0;
    margin-top: 0;
    border-top: 1px solid var(--color-line);
  }

  @media (min-width: 768px) {
    .review-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 0;
    }
  }

  .review-card {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
    padding: 1.75rem 0;
    border-bottom: 1px solid var(--color-line);
  }

  @media (min-width: 768px) {
    .review-card {
      padding: 2rem 1.5rem;
      border-right: 1px solid var(--color-line);
    }
    .review-card:first-child {
      padding-left: 0;
    }
    .review-card:last-child {
      border-right: 0;
      padding-right: 0;
    }
  }

  .review-stars {
    display: flex;
    gap: 2px;
    color: var(--color-line);
  }

  .review-stars svg.filled {
    color: var(--color-terra);
  }

  .review-text {
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--color-ink);
    flex-grow: 1;
  }

  .review-foot {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding-top: 0.5rem;
  }

  .review-author {
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--color-ink);
  }

  .review-date {
    font-size: 0.75rem;
    color: var(--color-muted);
  }

  .review-empty {
    padding: 2rem 0;
    font-size: 0.9375rem;
    color: var(--color-muted);
  }

  .review-form-toggle {
    margin-top: 1.5rem;
  }

  .review-form {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    max-width: 34rem;
    padding: 1.5rem;
    background: var(--color-kraft);
    border: 1px solid var(--color-line);
  }

  .form-title {
    font-family: var(--font-display);
    font-size: 1.375rem;
    letter-spacing: -0.02em;
  }

  .form-row {
    display: grid;
    gap: 1rem;
  }

  @media (min-width: 560px) {
    .form-row {
      grid-template-columns: 1fr 1fr;
    }
  }

  .field-error {
    margin-top: 0.3rem;
    font-size: 0.75rem;
    color: var(--color-terra-dark);
  }

  .field-hint {
    margin-top: 0.3rem;
    font-size: 0.7rem;
    color: var(--color-muted);
    text-align: right;
  }

  .review-textarea {
    resize: vertical;
    min-height: 5.5rem;
    line-height: 1.5;
  }

  .rating-row {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .rating-star {
    color: var(--color-line);
    background: transparent;
    padding: 0.125rem;
    transition: color 200ms var(--ease-craft), transform 200ms var(--ease-craft);
    cursor: pointer;
  }

  .rating-star:hover {
    transform: scale(1.1);
  }

  .rating-star.active {
    color: var(--color-terra);
  }

  .rating-label {
    margin-left: 0.5rem;
    font-size: 0.75rem;
    color: var(--color-muted);
  }

  .honeypot {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .consent-label {
    display: flex;
    gap: 0.625rem;
    align-items: flex-start;
    font-size: 0.75rem;
    line-height: 1.55;
    color: var(--color-muted);
    cursor: pointer;
  }

  .consent-checkbox {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
    margin-top: 0.15rem;
    accent-color: var(--color-terra);
  }

  .consent-label a {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 2px;
  }

  .form-alert {
    font-size: 0.8125rem;
    color: var(--color-terra-dark);
  }

  .form-actions {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .text-btn {
    font-size: 0.8125rem;
    color: var(--color-muted);
    text-decoration: underline;
    text-underline-offset: 3px;
    background: transparent;
    cursor: pointer;
  }

  .text-btn:hover {
    color: var(--color-ink);
  }

  .form-note {
    font-size: 0.7rem;
    color: var(--color-muted);
  }

  .form-success {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
    background: var(--color-kraft);
    border: 1px solid var(--color-line);
    font-size: 0.875rem;
  }

  .external-panel {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 2rem 0;
    max-width: 46rem;
  }

  .external-panel p {
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--color-muted);
  }

  .external-hint {
    font-size: 0.8125rem;
    color: var(--color-muted);
    opacity: 0.85;
  }

  .all-reviews-link {
    display: inline-block;
    margin-top: 1.5rem;
    font-size: 0.875rem;
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 3px;
  }

  .all-reviews-link:hover {
    text-decoration-color: var(--color-terra);
  }
</style>
