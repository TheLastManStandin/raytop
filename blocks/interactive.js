import { auditAttachment } from '../data/audit-file.js';
import { constructions, getProfile, quote } from '../data/pricing.js';
import { choice, contactFields, demoForm, mountDemoForm, telegramNicknameField } from './forms.js';
import { escape, icon, picture } from './shared.js';

const number = new Intl.NumberFormat('ru-RU');
const priceDefaults = {
  title: 'Рассчитайте стоимость конструкции',
  description: 'Выберите ключевые параметры вашей конструкции. Мы подберём 2–3 варианта исполнения (от базового до премиального) и пришлём расчёт в удобный мессенджер без навязчивых звонков.',
  construction: { label: 'Тип конструкции', ...constructions },
  dimensions: {
    label: 'Размеры',
    unknownLabel: 'Пока не знаю точные размеры (нужен замерщик)',
  },
  urgency: {
    label: 'Срочность',
    value: 'standard',
    options: [
      { value: 'standard', label: 'Стандарт (10–14 дней)' },
      { value: 'urgent', label: 'Срочно (1–3 дня)' },
    ],
  },
  estimate: {
    title: 'Предварительный расчёт',
    description: 'Точная цена зависит от фасада и сложности монтажа.',
    unknown: 'Для расчёта нужны размеры. Оставьте заявку на замер.',
  },
  channels: ['Телефон', 'Telegram', 'WhatsApp'],
  calculation: {
    title: 'Получите точный расчёт и 3D-макет',
    button: 'Запросить расчёт',
    success: 'Заявка принята в демонстрационном режиме. Данные не отправлены.',
  },
  audit: {
    title: 'Уже получили расчёт от другой компании? Проверьте смету на скрытые переплаты',
    description: 'Прикрепите смету или макет от другого подрядчика. Мы бесплатно разберём спецификацию, проверим соответствие материалов и сделаем встречный расчёт напрямую от нашего производства.',
    button: 'Отправить смету на аудит',
    success: 'Форма аудита принята в демонстрационном режиме. Данные и файлы не отправлены.',
  },
};

function priceData(data = {}) {
  const defaults = priceDefaults;
  return {
    ...defaults,
    ...data,
    construction: { ...defaults.construction, ...data.construction },
    urgency: { ...defaults.urgency, ...data.urgency },
    estimate: { ...defaults.estimate, ...data.estimate },
    calculation: { ...defaults.calculation, ...data.calculation },
    audit: { ...defaults.audit, ...data.audit },
    dimensions: { ...defaults.dimensions, ...data.dimensions },
  };
}

function priceChoices(id, key, group) {
  const options = group.options.map(choice);
  const selected = options.find(option => String(option.value) === String(group.value)) ?? options[0];
  if (group.select) {
    return `<label class="rt-price__card">
      <span class="rt-price__caption">${escape(group.label)}</span>
      <select class="rt-price__construction" data-price-construction name="${escape(id)}-${key}">
        ${options.map(option => `<option value="${escape(option.value)}"${option === selected ? ' selected' : ''}>${escape(option.label)}</option>`).join('')}
      </select>
    </label>`;
  }
  const checked = option => group.multiple ? group.value.includes(option.value) : option === selected;
  return `<fieldset class="rt-price__card">
    <legend class="rt-interactive-legend">${escape(group.label)}</legend>
    <div class="rt-price__caption" aria-hidden="true">${escape(group.label)}</div>
    <div class="rt-price__choices rt-price__choices--${key}">
      ${options.map(option => `<label class="rt-price__choice">
        <input type="${group.multiple ? 'checkbox' : 'radio'}" name="${escape(id)}-${key}" value="${escape(option.value)}" data-price-option="${key}"${checked(option) ? ' checked' : ''}>
        <span>${escape(option.label)}</span>
      </label>`).join('')}
    </div>
  </fieldset>`;
}

function rangeProgress(value, min, max) {
  return max > min ? Math.max(0, Math.min(100, (value - min) / (max - min) * 100)) : 0;
}

function priceSlider({ key, label, min, max, step, value }, disabled) {
  const limits = `value="${escape(value)}"${disabled ? ' disabled' : ''}`;
  return `<div class="rt-price__slider">
    <label class="rt-price__slider-heading">
      <span>${escape(label)}</span>
      <input type="text" inputmode="${Number.isInteger(step) ? 'numeric' : 'decimal'}" class="rt-price__slider-value"
        data-price-value="${escape(key)}" required ${limits}>
    </label>
    <input type="range" min="${escape(min)}" max="${escape(max)}" step="${escape(step)}" aria-label="${escape(label)}" ${limits}
      data-price-range="${escape(key)}" style="--range-progress: ${rangeProgress(value, min, max)}%">
    <span class="rt-price__slider-limits" aria-hidden="true"><span>${number.format(min)}</span><span>${number.format(max)}</span></span>
  </div>`;
}

function estimateResult({ type, profile, estimate, values, light, urgency, unknown, invalid }) {
  if (unknown) return ['По запросу', estimate.unknown];
  if (invalid) return ['По запросу', profile.fields.some(field => field.key === 'count')
    ? 'Укажите положительную высоту и целое число букв больше нуля.'
    : 'Введите размеры больше нуля. Дробные значения можно указать через запятую.'];
  const amount = quote(type, values, light, urgency);
  if (!amount) return ['По запросу', 'Рассчитаем стоимость этого исполнения индивидуально.'];
  return [amount, estimate.description];
}

export function renderPrice(block) {
  const { id } = block;
  const data = priceData(block.data);
  const { dimensions, estimate, calculation, audit } = data;
  const type = String(data.construction.value);
  const profile = getProfile(type);
  const initial = Object.fromEntries(profile.fields.map(field => [field.key, field.value]));
  const [amount, hint] = estimateResult({
    type, profile, estimate, values: initial, light: profile.lighting?.value, urgency: data.urgency.value, unknown: dimensions.unknown,
  });
  const channel = {
    name: 'channel',
    label: 'Предпочитаемый способ связи',
    type: 'select',
    placeholder: 'Выбрать мессенджер',
    options: data.channels,
  };
  const fields = [...contactFields(), channel, telegramNicknameField];

  return `<div class="rt-price">
    <div class="wrap">
      <header class="rt-price__intro">
        <h2>${escape(data.title)}</h2>
        <p>${escape(data.description)}</p>
      </header>
      <div class="rt-price__grid" inert>
        <div class="rt-price__settings">
          ${priceChoices(id, 'construction', data.construction)}
          <fieldset class="rt-price__card" data-price-dimensions${profile.fields.length ? '' : ' hidden'}>
            <legend class="rt-interactive-legend">${escape(dimensions.label)}</legend>
            <div class="rt-price__caption" aria-hidden="true">${escape(dimensions.label)}</div>
            <div class="rt-price__dimensions">
              ${profile.fields.map(field => priceSlider(field, dimensions.unknown)).join('')}
            </div>
            <label class="rt-price__choice rt-price__unknown">
              <input type="checkbox" data-price-unknown${dimensions.unknown ? ' checked' : ''}>
              <span>${escape(dimensions.unknownLabel)}</span>
            </label>
          </fieldset>
          <div data-price-lighting${profile.lighting ? '' : ' hidden'}>${profile.lighting ? priceChoices(id, 'lighting', profile.lighting) : ''}</div>
          ${priceChoices(id, 'urgency', data.urgency)}
        </div>
        <div class="rt-price__results">
          <div class="rt-price__estimate">
            <h3 id="${escape(id)}-estimate-title">${escape(estimate.title)}</h3>
            <output class="rt-price__total" data-price-total aria-labelledby="${escape(id)}-estimate-title">${escape(amount)}</output>
            <p data-price-hint${hint ? '' : ' hidden'}>${escape(hint)}</p>
          </div>
          <div class="rt-price__calculation">
            <h3>${escape(calculation.title)}</h3>
            ${demoForm({ ...calculation, kind: 'calculation', fields })}
          </div>
        </div>
      </div>
      ${data.showAudit === false ? '' : `<div class="rt-price__audit">
        <div>
          <h3>${escape(audit.title)}</h3>
          <p>${escape(audit.description)}</p>
        </div>
        ${demoForm({ ...audit, kind: 'audit', fields: [...fields, auditAttachment] })}
      </div>`}
    </div>
  </div>`;
}

export function mountPrice(root, block) {
  const price = root.matches('.rt-price') ? root : root.querySelector('.rt-price');
  if (!price) return;
  const { estimate } = priceData(block.data);
  const settings = price.querySelector('.rt-price__settings');
  const dimensions = settings.querySelector('[data-price-dimensions]');
  const lighting = settings.querySelector('[data-price-lighting]');
  const unknown = settings.querySelector('[data-price-unknown]');
  const total = price.querySelector('[data-price-total]');
  const hint = price.querySelector('[data-price-hint]');
  const selected = key => settings.querySelector(`[data-price-option="${key}"]:checked`)?.value ?? '';
  const construction = () => settings.querySelector('[data-price-construction]')?.value ?? selected('construction');
  let type = construction();
  let profile = getProfile(type);

  function update() {
    const values = {};
    let valid = true;
    for (const slider of dimensions.querySelectorAll('.rt-price__slider')) {
      const exact = slider.querySelector('[data-price-value]');
      const range = slider.querySelector('[data-price-range]');
      exact.disabled = range.disabled = unknown.checked;
      const key = exact.dataset.priceValue;
      const value = Number(exact.value.trim().replace(',', '.'));
      const correct = /^\d+(?:[.,]\d+)?$/.test(exact.value.trim()) && Number.isFinite(value) && value > 0 &&
        (key !== 'count' || Number.isInteger(value));
      exact.setAttribute('aria-invalid', String(!unknown.checked && !correct));
      if (correct) range.value = String(value);
      valid &&= correct;
      values[key] = value;
      range.style.setProperty('--range-progress', `${rangeProgress(range.valueAsNumber, range.min, range.max)}%`);
    }
    const light = profile.lighting?.multiple
      ? Array.from(lighting.querySelectorAll('input:checked'), input => input.value)
      : selected('lighting');
    const [amount, description] = estimateResult({
      type, profile, estimate, values, light, urgency: selected('urgency'), unknown: unknown.checked, invalid: !valid,
    });
    if (total.textContent !== amount) total.textContent = amount;
    hint.hidden = !description;
    if (hint.textContent !== description) hint.textContent = description;
  }
  settings.addEventListener('input', ({ target }) => {
    const slider = target.closest('.rt-price__slider');
    if (!slider) return;
    if (target.matches('[data-price-range]')) {
      slider.querySelector('[data-price-value]').value = target.value;
    }
    update();
  });
  settings.addEventListener('change', () => {
    if (type !== construction()) {
      type = construction();
      profile = getProfile(type);
      dimensions.hidden = !profile.fields.length;
      dimensions.querySelector('.rt-price__dimensions').innerHTML = profile.fields.map(field => priceSlider(field, unknown.checked)).join('');
      lighting.hidden = !profile.lighting;
      lighting.innerHTML = profile.lighting ? priceChoices(block.id, 'lighting', profile.lighting) : '';
    }
    update();
  });
  update();
  for (const form of price.querySelectorAll('[data-demo-form]')) {
    mountDemoForm(form, `${block.id}-${form.dataset.demoForm}`);
  }
  price.querySelector('.rt-price__grid').inert = false;
}

export function renderAccordion({ id, data = {} }) {
  const { label, title, items = [], variant } = data;
  const process = variant === 'process';
  return `<div class="rt-accordion rt-accordion--${process ? 'process' : 'faq'}" data-accordion>
    <div class="wrap rt-accordion__layout">
      <header class="rt-accordion__heading">
        ${label ? `<${title ? 'p' : 'h2'} class="rt-accordion__label">${escape(label)}</${title ? 'p' : 'h2'}>` : ''}
        ${title ? `<h2>${escape(title)}</h2>` : ''}
      </header>
      <div class="rt-accordion__items">
        ${items.map((item, index) => {
          const itemId = `${escape(id)}-item-${index + 1}`;
          const open = index === 0 || data.expandedFallback === true;
          return `<div class="rt-accordion__item">
            <h3>
              <button class="rt-accordion__trigger" type="button" id="${itemId}-button" aria-expanded="${open}" aria-controls="${itemId}-panel">
                ${process ? `<span class="rt-accordion__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>` : ''}
                <span>${escape(item.title)}</span>
                ${icon('diagonal', 'rt-accordion__arrow')}
              </button>
            </h3>
            <div class="rt-accordion__panel" id="${itemId}-panel" aria-hidden="${!open}"${open ? '' : ' inert'}>
              <div class="rt-accordion__clip">
                <div class="rt-accordion__content">
                  ${(item.paragraphs ?? []).map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}
                  ${item.image ? picture(item.image, item.imageAlt ?? '', 'rt-accordion__image') : ''}
                  ${item.note ? `<p class="rt-accordion__note">${escape(item.note)}</p>` : ''}
                </div>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
  </div>`;
}

export function mountAccordion(root, _block) {
  const accordion = root.matches('[data-accordion]') ? root : root.querySelector('[data-accordion]');
  if (!accordion) return;
  const entries = [...accordion.querySelectorAll('.rt-accordion__item')].map(item => ({
    button: item.querySelector('.rt-accordion__trigger'),
    panel: item.querySelector('.rt-accordion__panel'),
  }));
  const setOpen = ({ button, panel }, open) => {
    button.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;
  };
  // Server-rendered pages can expose all answers until controls are available.
  entries.slice(1).filter(({ panel }) => !panel.inert).forEach(entry => setOpen(entry, false));
  let active = entries[0];
  entries.forEach((entry, index) => {
    entry.button.addEventListener('click', () => {
      const next = active === entry ? undefined : entry;
      if (active) {
        if (active.panel.contains(document.activeElement)) entry.button.focus();
        setOpen(active, false);
      }
      if (next) setOpen(next, true);
      active = next;
    });
    entry.button.addEventListener('keydown', event => {
      let destination;
      switch (event.key) {
        case 'ArrowDown': destination = (index + 1) % entries.length; break;
        case 'ArrowUp': destination = (index - 1 + entries.length) % entries.length; break;
        case 'Home': destination = 0; break;
        case 'End': destination = entries.length - 1; break;
        default: return;
      }
      event.preventDefault();
      entries[destination].button.focus();
    });
  });
}
