<script lang="ts">
  import { validateBooking, formatPhone, normalizePhone } from '../lib/validation';

  interface Props {
    /** modal — компактный вариант для модалки, page — широкий для /booking */
    variant?: 'modal' | 'page';
    /** Колбэк после успешной отправки */
    onSuccess?: () => void;
  }

  let { variant = 'page', onSuccess }: Props = $props();

  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const minDate = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const maxDateObj = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);
  const maxDate = `${maxDateObj.getFullYear()}-${pad(maxDateObj.getMonth() + 1)}-${pad(maxDateObj.getDate())}`;

  // Слоты раз в полчаса в рамках часов работы (грубая сетка, точное время уточняем по телефону)
  const timeSlots = (() => {
    const slots: string[] = [];
    for (let hour = 9; hour <= 22; hour++) {
      slots.push(`${pad(hour)}:00`);
      if (hour < 22) slots.push(`${pad(hour)}:30`);
    }
    return slots;
  })();

  let name = $state('');
  let phone = $state('');
  let date = $state(minDate);
  let time = $state('19:00');
  let guests = $state(2);
  let comment = $state('');
  let pdConsent = $state(false);
  let honeypot = $state('');

  let errors = $state<Record<string, string>>({});
  let status = $state<'idle' | 'sending' | 'success' | 'error'>('idle');
  let serverMessage = $state('');

  let touched = $state<Record<string, boolean>>({});

  // Форматирование телефона по мере ввода
  function handlePhoneInput(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    const digits = target.value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 1) {
      phone = digits;
      return;
    }
    // 10 цифр, начиная с 9, — это номер без кода страны: дописываем 7.
    const normalized = digits.startsWith('8')
      ? `7${digits.slice(1)}`
      : digits.length === 10 && digits.startsWith('9')
        ? `7${digits}`
        : digits;
    if (normalized.length === 11) {
      phone = formatPhone(normalized);
    } else {
      phone = target.value;
    }
  }

  const guestsOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20];

  function validateField(field: string) {
    if (!touched[field]) return;
    const result = validateBooking({
      name,
      phone,
      date,
      time,
      guests,
      comment,
      pdConsent,
      honeypot,
    });
    errors = { ...errors, [field]: result.errors[field as keyof typeof result.errors] ?? '' };
  }

  function markTouched(field: string) {
    touched = { ...touched, [field]: true };
    validateField(field);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    serverMessage = '';

    const payload = {
      name,
      phone,
      date,
      time,
      guests,
      comment,
      pdConsent,
      honeypot,
    };

    const result = validateBooking(payload);
    touched = { name: true, phone: true, date: true, time: true, guests: true, pdConsent: true };
    errors = Object.fromEntries(
      Object.entries(result.errors).filter(([, value]) => Boolean(value)),
    ) as Record<string, string>;

    if (!result.ok) {
      // Honeypot сработал (автозаполнение или бот): поле скрыто, поэтому
      // не подсвечиваем его, а показываем нейтральное сообщение.
      if (result.errors.honeypot) {
        status = 'error';
        serverMessage =
          'Форма не отправилась. Обновите страницу и попробуйте ещё раз — или позвоните нам.';
        return;
      }

      // Фокус на первое поле с ошибкой
      const firstField = Object.keys(result.errors)[0];
      if (firstField) {
        const el = document.getElementById(`booking-${firstField}`);
        el?.focus();
      }
      return;
    }

    status = 'sending';
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: result.data!.name,
          phone: normalizePhone(result.data!.phone),
          date: result.data!.date,
          time: result.data!.time,
          guests: result.data!.guests,
          comment: result.data!.comment,
          pdConsent: true,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        errors?: Record<string, string>;
      };

      if (response.status === 429) {
        status = 'error';
        serverMessage =
          data.message ?? 'Слишком много заявок с одного адреса. Попробуйте через десять минут.';
        return;
      }

      if (!response.ok || !data.ok) {
        status = 'error';
        if (data.errors) {
          errors = { ...errors, ...data.errors };
        }
        serverMessage =
          data.message ?? 'Не получилось отправить заявку. Позвоните нам — примем по телефону.';
        return;
      }

      status = 'success';
      serverMessage = 'Заявка принята. Подтвердим по телефону в течение 15 минут.';
      phone = '';
      name = '';
      comment = '';
      pdConsent = false;
      onSuccess?.();
    } catch {
      status = 'error';
      serverMessage =
        'Сеть подвела. Заявка не ушла — попробуйте ещё раз или позвоните: +7 (495) 120-45-18.';
    }
  }

  const isCompact = $derived(variant === 'modal');
</script>

<div class="booking-form" data-variant={variant}>
  {#if status === 'success'}
    <div class="success-panel" role="status" aria-live="polite">
      <div class="success-mark" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <h3 class="success-title">Заявка у нас</h3>
      <p class="success-text">
        {serverMessage}
      </p>
      <p class="success-note">
        Если планы поменяются — позвоните, скорректируем бронь без штрафов.
      </p>
      <button
        type="button"
        class="btn btn-ghost mt-6"
        onclick={() => {
          status = 'idle';
          serverMessage = '';
        }}>Оставить ещё одну заявку</button
      >
    </div>
  {:else}
    <form class="booking-form-inner" onsubmit={handleSubmit} novalidate>
      <div class="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div class="sm:col-span-1">
          <label class="field-label" for="booking-name">Имя</label>
          <input
            id="booking-name"
            class="field"
            type="text"
            name="name"
            autocomplete="name"
            bind:value={name}
            onblur={() => markTouched('name')}
            aria-invalid={errors.name ? 'true' : 'false'}
            aria-describedby={errors.name ? 'booking-name-error' : undefined}
            required
            maxlength="60"
          />
          {#if errors.name}
            <p class="field-error" id="booking-name-error">{errors.name}</p>
          {/if}
        </div>

        <div class="sm:col-span-1">
          <label class="field-label" for="booking-phone">Телефон</label>
          <input
            id="booking-phone"
            class="field"
            type="tel"
            name="phone"
            inputmode="tel"
            autocomplete="tel"
            placeholder="+7 (___) ___-__-__"
            value={phone}
            oninput={handlePhoneInput}
            onblur={() => markTouched('phone')}
            aria-invalid={errors.phone ? 'true' : 'false'}
            aria-describedby={errors.phone ? 'booking-phone-error' : undefined}
            required
          />
          {#if errors.phone}
            <p class="field-error" id="booking-phone-error">{errors.phone}</p>
          {/if}
        </div>

        <div>
          <label class="field-label" for="booking-date">Дата</label>
          <input
            id="booking-date"
            class="field"
            type="date"
            name="date"
            min={minDate}
            max={maxDate}
            bind:value={date}
            onchange={() => markTouched('date')}
            aria-invalid={errors.date ? 'true' : 'false'}
            aria-describedby={errors.date ? 'booking-date-error' : undefined}
            required
          />
          {#if errors.date}
            <p class="field-error" id="booking-date-error">{errors.date}</p>
          {/if}
        </div>

        <div>
          <label class="field-label" for="booking-time">Время</label>
          <div class="select-wrap">
            <select
              id="booking-time"
              class="field select-field"
              name="time"
              bind:value={time}
              onchange={() => markTouched('time')}
              aria-invalid={errors.time ? 'true' : 'false'}
            >
              {#each timeSlots as slot}
                <option value={slot}>{slot}</option>
              {/each}
            </select>
          </div>
          {#if errors.time}
            <p class="field-error">{errors.time}</p>
          {/if}
        </div>

        <div class="sm:col-span-2">
          <span class="field-label">Гостей</span>
          <div class="guest-row" role="group" aria-label="Количество гостей">
            <div class="stepper">
              <button
                type="button"
                class="stepper-btn"
                onclick={() => (guests = Math.max(1, guests - 1))}
                aria-label="Меньше гостей"
                disabled={guests <= 1}>−</button
              >
              <output class="stepper-value" aria-live="polite">{guests}</output>
              <button
                type="button"
                class="stepper-btn"
                onclick={() => (guests = Math.min(20, guests + 1))}
                aria-label="Больше гостей"
                disabled={guests >= 20}>+</button
              >
            </div>
            <div class="quick-guests">
              {#each guestsOptions.slice(0, 6) as option}
                <button
                  type="button"
                  class="guest-chip"
                  class:active={guests === option}
                  onclick={() => (guests = option)}
                >
                  {option}
                </button>
              {/each}
            </div>
          </div>
          {#if guests > 10}
            <p class="field-hint">Для компании больше десяти гостей позвоните — соберём стол вручную.</p>
          {/if}
          {#if errors.guests}
            <p class="field-error">{errors.guests}</p>
          {/if}
        </div>

        <div class="sm:col-span-2">
          <label class="field-label" for="booking-comment">Комментарий</label>
          <textarea
            id="booking-comment"
            class="field textarea-field"
            name="comment"
            rows={isCompact ? 2 : 3}
            maxlength="600"
            bind:value={comment}
            placeholder="Повод, аллергии, нужен ли детский стул"
          ></textarea>
          <p class="field-hint">{comment.length} / 600</p>
        </div>
      </div>

      <!-- Honeypot: скрыт от людей, боты заполняют -->
      <div class="honeypot" aria-hidden="true">
        <label for="booking-company">Компания</label>
        <input
          id="booking-company"
          type="text"
          name="company"
          tabindex="-1"
          autocomplete="off"
          bind:value={honeypot}
        />
      </div>

      <div class="consent-block">
        <label class="consent-label" for="booking-consent">
          <input
            id="booking-consent"
            type="checkbox"
            class="consent-checkbox"
            bind:checked={pdConsent}
            onchange={() => markTouched('pdConsent')}
            aria-invalid={errors.pdConsent ? 'true' : 'false'}
            aria-describedby={errors.pdConsent ? 'booking-consent-error' : undefined}
          />
          <span>
            Согласен на обработку персональных данных в соответствии с
            <a href="/legal/privacy" target="_blank" rel="noopener">Политикой</a> и
            <a href="/legal/consent" target="_blank" rel="noopener">Согласием</a>.
          </span>
        </label>
        {#if errors.pdConsent}
          <p class="field-error" id="booking-consent-error">{errors.pdConsent}</p>
        {/if}
      </div>

      {#if serverMessage && status === 'error'}
        <div class="form-alert" role="alert">{serverMessage}</div>
      {/if}

      <div class="submit-row">
        <button type="submit" class="btn btn-primary submit-btn" disabled={status === 'sending'}>
          {#if status === 'sending'}
            Отправляем…
          {:else}
            Забронировать
          {/if}
        </button>
        <p class="submit-note">
          Подтвердим звонком в течение 15 минут. Без предоплаты.
        </p>
      </div>
    </form>
  {/if}
</div>

<style>
  .booking-form-inner {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .field-error {
    margin-top: 0.375rem;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--color-terra-dark);
  }

  .field-hint {
    margin-top: 0.375rem;
    font-size: 0.75rem;
    color: var(--color-muted);
  }

  .select-wrap {
    position: relative;
  }

  .select-field {
    appearance: none;
    padding-right: 1.5rem;
    cursor: pointer;
  }

  .select-wrap::after {
    content: '';
    position: absolute;
    right: 0.25rem;
    top: 50%;
    width: 7px;
    height: 7px;
    border-right: 1px solid var(--color-muted);
    border-bottom: 1px solid var(--color-muted);
    transform: translateY(-70%) rotate(45deg);
    pointer-events: none;
  }

  .textarea-field {
    resize: vertical;
    min-height: 3.5rem;
    line-height: 1.5;
  }

  .guest-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 1.5rem;
  }

  .stepper {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--color-line);
    background: var(--color-paper);
  }

  .stepper-btn {
    width: 2.5rem;
    height: 2.5rem;
    display: grid;
    place-items: center;
    font-size: 1.125rem;
    color: var(--color-ink);
    background: transparent;
    transition: background-color 300ms var(--ease-craft);
  }

  .stepper-btn:hover:not(:disabled) {
    background: var(--color-kraft);
  }

  .stepper-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .stepper-value {
    min-width: 2.75rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
  }

  .quick-guests {
    display: flex;
    gap: 0.375rem;
  }

  .guest-chip {
    min-width: 2rem;
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--color-line);
    font-size: 0.8125rem;
    color: var(--color-muted);
    background: transparent;
    transition: all 300ms var(--ease-craft);
  }

  .guest-chip:hover {
    border-color: var(--color-ink);
    color: var(--color-ink);
  }

  .guest-chip.active {
    background: var(--color-ink);
    border-color: var(--color-ink);
    color: var(--color-paper);
  }

  .honeypot {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .consent-block {
    padding-top: 0.25rem;
  }

  .consent-label {
    display: flex;
    gap: 0.625rem;
    align-items: flex-start;
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--color-muted);
    cursor: pointer;
  }

  .consent-checkbox {
    flex-shrink: 0;
    width: 1.0625rem;
    height: 1.0625rem;
    margin-top: 0.125rem;
    accent-color: var(--color-terra);
  }

  .consent-label a {
    color: var(--color-ink);
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 2px;
  }

  .consent-label a:hover {
    text-decoration-color: var(--color-terra);
  }

  .form-alert {
    padding: 0.75rem 0.875rem;
    border: 1px solid var(--color-terra);
    background: color-mix(in srgb, var(--color-terra) 6%, transparent);
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--color-terra-dark);
  }

  .submit-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.25rem;
    padding-top: 0.25rem;
  }

  .submit-btn {
    min-width: 11rem;
  }

  .submit-note {
    font-size: 0.75rem;
    color: var(--color-muted);
    max-width: 15rem;
    line-height: 1.45;
  }

  .success-panel {
    padding: 1rem 0;
  }

  .success-mark {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border: 1px solid var(--color-sage);
    border-radius: 50%;
    color: var(--color-sage);
    margin-bottom: 1.25rem;
  }

  .success-title {
    font-family: var(--font-display);
    font-size: 1.75rem;
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin-bottom: 0.75rem;
  }

  .success-text {
    color: var(--color-ink);
    font-size: 0.9375rem;
    max-width: 32ch;
  }

  .success-note {
    margin-top: 0.5rem;
    font-size: 0.8125rem;
    color: var(--color-muted);
    max-width: 38ch;
  }
</style>
