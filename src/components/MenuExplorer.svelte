<script lang="ts">
  import type { MenuItem, MenuCategory } from '../lib/content';
  import { categoryLabels } from '../lib/content';

  interface Props {
    items: MenuItem[];
  }

  let { items }: Props = $props();

  type Filter = 'all' | MenuCategory;

  let filter = $state<Filter>('all');
  let query = $state('');

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Всё' },
    { key: 'seasonal', label: 'Сезонное' },
    { key: 'main', label: 'Основное' },
    { key: 'coffee', label: 'Кофе' },
    { key: 'dessert', label: 'Десерты' },
  ];

  const normalized = (value: string) => value.toLowerCase().replace(/ё/g, 'е').trim();

  const filtered = $derived.by(() => {
    const q = normalized(query);
    return items.filter((item) => {
      if (!item.available) return false;
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      const haystack = normalized(
        [item.title, item.description, ...item.composition, ...item.allergens].join(' '),
      );
      return haystack.includes(q);
    });
  });

  const counts = $derived.by(() => {
    const base: Record<string, number> = { all: items.filter((i) => i.available).length };
    for (const item of items) {
      if (!item.available) continue;
      base[item.category] = (base[item.category] ?? 0) + 1;
    }
    return base;
  });

  // Группировка по категориям для журнальной подачи «как в бумажной карте»
  const grouped = $derived.by(() => {
    const order: MenuCategory[] = ['seasonal', 'main', 'coffee', 'dessert'];
    const map = new Map<MenuCategory, MenuItem[]>();
    for (const item of filtered) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return order
      .filter((category) => map.has(category))
      .map((category) => ({ category, items: map.get(category)! }));
  });

  function reset() {
    filter = 'all';
    query = '';
  }
</script>

<div class="menu-explorer">
  <div class="menu-controls">
    <div class="filter-row" role="group" aria-label="Фильтр по разделу меню">
      {#each filters as f}
        <button
          type="button"
          class="filter-btn"
          class:active={filter === f.key}
          aria-pressed={filter === f.key}
          onclick={() => (filter = f.key)}
        >
          {f.label}
          <span class="filter-count">{counts[f.key] ?? 0}</span>
        </button>
      {/each}
    </div>

    <div class="search-row">
      <label class="search-label" for="menu-search">Поиск по составу и аллергенам</label>
      <div class="search-wrap">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          id="menu-search"
          class="search-input"
          type="search"
          placeholder="грибы, молоко, тыква…"
          bind:value={query}
          autocomplete="off"
        />
        {#if query}
          <button type="button" class="search-clear" aria-label="Очистить поиск" onclick={() => (query = '')}>
            ×
          </button>
        {/if}
      </div>
    </div>
  </div>

  <p class="result-count" aria-live="polite">
    {#if filtered.length === 0}
      Ничего не нашли. Попробуйте другой запрос или сбросьте фильтры.
    {:else}
      {filtered.length}
      {filtered.length === 1 ? 'позиция' : filtered.length < 5 ? 'позиции' : 'позиций'}
      {query ? `по запросу «${query}»` : ''}
    {/if}
  </p>

  {#if filtered.length === 0}
    <button type="button" class="btn btn-ghost reset-btn" onclick={reset}>Сбросить фильтры</button>
  {:else}
    <div class="menu-sections">
      {#each grouped as group}
        <section class="menu-section" aria-labelledby={`cat-${group.category}`}>
          <div class="section-head">
            <h2 id={`cat-${group.category}`} class="section-title">{categoryLabels[group.category]}</h2>
            <span class="section-count">{group.items.length}</span>
          </div>

          <ul class="dish-list">
            {#each group.items as item}
              <li class="dish-row">
                <a href={`/menu/${item.slug}`} class="dish-link">
                  <div class="dish-main">
                    <div class="dish-title-row">
                      <h3 class="dish-title">{item.title}</h3>
                      {#if item.isSeasonal}
                        <span class="dish-tag">сезон</span>
                      {/if}
                      {#if item.isHit}
                        <span class="dish-tag dish-tag-hit">часто берут</span>
                      {/if}
                    </div>
                    <p class="dish-desc">{item.description}</p>
                    <p class="dish-composition">
                      {item.weight}
                      {#if item.composition.length > 0}
                        <span> · {item.composition.join(' · ')}</span>
                      {/if}
                    </p>
                    {#if item.allergens.length > 0}
                      <p class="dish-allergens">Аллергены: {item.allergens.join(', ')}</p>
                    {/if}
                  </div>
                  <div class="dish-price">{item.price} ₽</div>
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
  {/if}
</div>

<style>
  .menu-controls {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--color-line);
  }

  @media (min-width: 900px) {
    .menu-controls {
      flex-direction: row;
      align-items: flex-end;
      justify-content: space-between;
      gap: 2rem;
    }
  }

  .filter-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .filter-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.5rem 0.75rem;
    font-size: 0.8125rem;
    color: var(--color-muted);
    border: 1px solid var(--color-line);
    background: transparent;
    transition: all 300ms var(--ease-craft);
    cursor: pointer;
  }

  .filter-btn:hover {
    border-color: var(--color-ink);
    color: var(--color-ink);
  }

  .filter-btn.active {
    background: var(--color-ink);
    border-color: var(--color-ink);
    color: var(--color-paper);
  }

  .filter-count {
    font-size: 0.625rem;
    opacity: 0.6;
    font-variant-numeric: tabular-nums;
  }

  .search-row {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    width: 100%;
  }

  @media (min-width: 900px) {
    .search-row {
      width: 20rem;
      flex-shrink: 0;
    }
  }

  .search-label {
    font-size: 0.625rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-muted);
  }

  .search-wrap {
    position: relative;
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--color-line);
  }

  .search-wrap svg {
    color: var(--color-muted);
    flex-shrink: 0;
  }

  .search-input {
    width: 100%;
    padding: 0.5rem 0.5rem;
    background: transparent;
    border: 0;
    font-size: 0.875rem;
  }

  .search-input:focus {
    outline: none;
  }

  .search-wrap:focus-within {
    border-bottom-color: var(--color-terra);
  }

  .search-clear {
    font-size: 1.125rem;
    color: var(--color-muted);
    background: transparent;
    padding: 0 0.25rem;
    cursor: pointer;
  }

  .result-count {
    padding: 0.875rem 0;
    font-size: 0.75rem;
    letter-spacing: 0.02em;
    color: var(--color-muted);
  }

  .reset-btn {
    margin-top: 0.5rem;
  }

  .menu-sections {
    display: flex;
    flex-direction: column;
    gap: 3rem;
  }

  @media (min-width: 1024px) {
    .menu-sections {
      gap: 4rem;
    }
  }

  .section-head {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--color-ink);
  }

  .section-title {
    font-size: 1.5rem;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }

  .section-count {
    font-size: 0.75rem;
    color: var(--color-muted);
    font-variant-numeric: tabular-nums;
  }

  .dish-list {
    list-style: none;
  }

  .dish-row {
    border-bottom: 1px solid var(--color-line);
  }

  .dish-link {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1.5rem;
    padding: 1.25rem 0;
    text-decoration: none;
    transition: background-color 300ms var(--ease-craft);
  }

  .dish-link:hover {
    background: color-mix(in srgb, var(--color-kraft) 55%, transparent);
  }

  @media (min-width: 768px) {
    .dish-link {
      padding: 1.5rem 0.5rem;
    }
  }

  .dish-main {
    display: grid;
    gap: 0.375rem;
    flex: 1;
    min-width: 0;
  }

  .dish-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem 0.75rem;
  }

  .dish-title {
    font-family: var(--font-display);
    font-size: 1.1875rem;
    line-height: 1.25;
    letter-spacing: -0.015em;
  }

  @media (min-width: 768px) {
    .dish-title {
      font-size: 1.375rem;
    }
  }

  .dish-tag {
    font-size: 0.5625rem;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-sage);
    border: 1px solid color-mix(in srgb, var(--color-sage) 35%, transparent);
    padding: 0.125rem 0.375rem;
    white-space: nowrap;
  }

  .dish-tag-hit {
    color: var(--color-terra);
    border-color: color-mix(in srgb, var(--color-terra) 35%, transparent);
  }

  .dish-desc {
    font-size: 0.875rem;
    line-height: 1.55;
    color: var(--color-muted);
    max-width: 64ch;
  }

  .dish-composition {
    font-size: 0.75rem;
    line-height: 1.5;
    color: var(--color-muted);
    opacity: 0.85;
  }

  .dish-allergens {
    font-size: 0.6875rem;
    letter-spacing: 0.02em;
    color: var(--color-terra-dark);
    opacity: 0.8;
  }

  .dish-price {
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-ink);
    white-space: nowrap;
    padding-top: 0.125rem;
  }
</style>
