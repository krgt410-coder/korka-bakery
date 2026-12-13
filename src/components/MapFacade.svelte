<script lang="ts">
  import { site } from '../lib/site';
  import { COOKIE_EVENT, hasWidgetConsent } from '../lib/consent';

  interface Props {
    title?: string;
    /** Компактный вариант для страницы контактов */
    tall?: boolean;
  }

  let { title = 'Карта', tall = false }: Props = $props();

  // Фасад: внешний iframe грузится только после явного клика или согласия в cookie-баннере.
  let loaded = $state(false);

  function load() {
    loaded = true;
  }

  $effect(() => {
    // Согласие могли дать раньше, до гидратации этого острова.
    if (hasWidgetConsent()) {
      loaded = true;
      return;
    }

    const handler = () => {
      loaded = true;
    };
    window.addEventListener(COOKIE_EVENT, handler);
    return () => window.removeEventListener(COOKIE_EVENT, handler);
  });
</script>

<div class="map-facade" class:tall>
  {#if loaded}
    <iframe
      src={site.mapUrl}
      title={title}
      class="map-frame"
      loading="lazy"
      allowfullscreen
      referrerpolicy="no-referrer-when-downgrade"
    ></iframe>
  {:else}
    <div class="map-stub">
      <!-- Кастомная SVG-схема: улицы, квартал, точка входа. Без внешних запросов. -->
      <svg class="map-art" viewBox="0 0 640 360" role="img" aria-label="Схема расположения: Артплей, Нижняя Сыромятническая, 10, стр. 9">
        <rect width="640" height="360" fill="#F2ECE1" />
        <g stroke="#E3DACD" stroke-width="1.5">
          <path d="M0 120 H640" />
          <path d="M0 250 H640" />
          <path d="M120 0 V360" />
          <path d="M470 0 V360" />
        </g>
        <g fill="#EAE2D3">
          <rect x="140" y="140" width="140" height="90" />
          <rect x="320" y="140" width="120" height="90" />
          <rect x="140" y="268" width="90" height="70" />
        </g>
        <g stroke="#C9BEA9" stroke-width="1" stroke-dasharray="4 6">
          <path d="M30 120 H610" />
          <path d="M30 250 H610" />
        </g>
        <text x="24" y="108" font-family="Inter, sans-serif" font-size="11" fill="#6B625B" letter-spacing="2">НИЖН. СЫРОМЯТНИЧЕСКАЯ</text>
        <text x="616" y="108" text-anchor="end" font-family="Inter, sans-serif" font-size="11" fill="#6B625B" letter-spacing="2">СЫРОМЯТНИЧЕСКАЯ НАБ.</text>

        <g>
          <circle cx="360" cy="196" r="26" fill="#C85A32" opacity="0.12" />
          <circle cx="360" cy="196" r="7" fill="#C85A32" />
          <circle cx="360" cy="196" r="2.5" fill="#FAF7F2" />
        </g>
        <text x="376" y="192" font-family="Inter, sans-serif" font-size="12" fill="#231F1D" font-weight="600">Корка</text>
        <text x="376" y="208" font-family="Inter, sans-serif" font-size="10" fill="#6B625B">10, стр. 9 · цех 9</text>
        <text x="376" y="223" font-family="Inter, sans-serif" font-size="10" fill="#6B625B">вход с набережной</text>

        <g transform="translate(24 280)">
          <rect x="0" y="0" width="148" height="56" fill="#FAF7F2" stroke="#E3DACD" />
          <text x="12" y="20" font-family="Inter, sans-serif" font-size="9" fill="#6B625B" letter-spacing="1.5">ПАРКОВКА</text>
          <text x="12" y="38" font-family="Inter, sans-serif" font-size="11" fill="#231F1D">4 места за корпусом</text>
          <text x="12" y="50" font-family="Inter, sans-serif" font-size="9" fill="#6B625B">+ 4 на набережной после 19:00</text>
        </g>
      </svg>

      <div class="map-overlay">
        <p class="map-stub-title">Артплей, 10с9</p>
        <p class="map-stub-text">
          Карта Яндекса подключится после клика — IP-адрес не передаётся, пока вы не
          согласитесь. Это ускоряет загрузку страницы.
        </p>
        <div class="map-actions">
          <button type="button" class="btn btn-primary map-btn" onclick={load}>
            Показать карту
          </button>
          <a
            class="btn btn-ghost map-btn"
            href={site.mapLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            Открыть в Яндекс.Картах
          </a>
        </div>
      </div>
    </div>
  {/if}

  {#if loaded}
    <div class="map-external">
      <a href={site.mapLink} target="_blank" rel="noopener noreferrer">Открыть в Яндекс.Картах</a>
      <a href={site.gisLink} target="_blank" rel="noopener noreferrer">Открыть в 2ГИС</a>
    </div>
  {/if}
</div>

<style>
  .map-facade {
    position: relative;
    width: 100%;
    border: 1px solid var(--color-line);
    background: var(--color-kraft);
    overflow: hidden;
  }

  .map-frame {
    display: block;
    width: 100%;
    height: 320px;
    border: 0;
  }

  @media (min-width: 768px) {
    .map-frame {
      height: 420px;
    }
  }

  .tall .map-frame {
    height: 360px;
  }

  @media (min-width: 768px) {
    .tall .map-frame {
      height: 480px;
    }
  }

  .map-stub {
    position: relative;
    display: grid;
    min-height: 320px;
  }
  @media (min-width: 768px) {
    .map-stub {
      min-height: 420px;
    }
  }

  .tall .map-stub {
    min-height: 360px;
  }

  .map-art {
    grid-area: 1 / 1;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .map-overlay {
    grid-area: 1 / 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-end;
    gap: 0.75rem;
    padding: 1.5rem;
    /* Градиент на всю ширину — иначе по краю видна резкая граница панели. */
    background: linear-gradient(
      to top,
      color-mix(in srgb, #faf7f2 99%, transparent) 0%,
      color-mix(in srgb, #faf7f2 96%, transparent) 40%,
      color-mix(in srgb, #faf7f2 62%, transparent) 72%,
      transparent 92%
    );
  }

  @media (max-width: 47.9375rem) {
    /* На телефоне схема сверху, текст и кнопки — отдельным блоком снизу:
       так ничего не перекрывается и заглушку не нужно читать поверх рисунка. */
    .map-stub,
    .tall .map-stub {
      display: block;
      min-height: 0;
    }

    .map-art {
      height: 220px;
    }

    .map-overlay {
      padding: 1.25rem;
      background: var(--color-paper);
      justify-content: flex-start;
      gap: 0.625rem;
      border-top: 1px solid var(--color-line);
    }

    .map-stub-text {
      font-size: 0.8125rem;
    }
  }

  @media (min-width: 768px) {
    .map-overlay {
      padding: 2rem 2.25rem;
    }
  }

  .map-stub-title {
    font-family: var(--font-display);
    font-size: 1.375rem;
    letter-spacing: -0.02em;
    color: var(--color-ink);
  }

  .map-stub-text {
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--color-muted);
    max-width: 44ch;
  }

  .map-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    margin-top: 0.25rem;
  }

  .map-btn {
    font-size: 0.8125rem;
    min-height: 2.5rem;
    padding: 0.5rem 0.875rem;
  }

  .map-external {
    display: flex;
    flex-wrap: wrap;
    gap: 1.25rem;
    padding: 0.75rem 1rem;
    border-top: 1px solid var(--color-line);
    background: var(--color-paper);
    font-size: 0.8125rem;
  }

  .map-external a {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 3px;
  }

  .map-external a:hover {
    text-decoration-color: var(--color-terra);
  }
</style>
