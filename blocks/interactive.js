import { escape, icon, inform, mountDialog, picture } from './shared.js';

export { demoForm, mountDemoForm };

const number = new Intl.NumberFormat('ru-RU');
const contactFields = [
  { name: 'name', label: 'Имя', autocomplete: 'name', placeholder: 'Иван Иванов', required: true },
  { name: 'phone', label: 'Телефон', type: 'tel', autocomplete: 'tel', placeholder: '+7-912-000-00-00', required: true },
];
const demoNote = 'Демонстрационная форма. Данные не отправляются.';
const priceDefaults = {
  title: 'Рассчитайте стоимость вывески под ваш бюджет за 1 минуту',
  description: 'Выберите ключевые параметры вашей конструкции. Мы подберём 2–3 варианта исполнения (от базового до премиального) и пришлём расчёт в удобный мессенджер без навязчивых звонков.',
  construction: {
    label: 'Тип конструкции',
    value: 'bracket',
    options: [
      { value: 'letters', label: 'Объёмные буквы' },
      { value: 'bracket', label: 'Панель-кронштейн' },
      { value: 'lightbox', label: 'Лайтбокс' },
      { value: 'ceiling', label: 'Световой потолок' },
    ],
  },
  dimensions: {
    label: 'Размеры',
    length: { label: 'Длина, метр', min: 1, max: 20, step: 1, value: 14 },
    height: { label: 'Высота, метр', min: 1, max: 20, step: 1, value: 11 },
    unknownLabel: 'Пока не знаю точные размеры (нужен замерщик)',
  },
  lighting: {
    label: 'Тип подсветки',
    value: 'halo',
    options: [
      { value: 'front', label: 'Лицевая' },
      { value: 'halo', label: 'Контражур' },
      { value: 'none', label: 'Без подсветки' },
    ],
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
    description: 'Демонстрационная вилка. Точная цена зависит от фасада и сложности монтажа.',
    unknown: 'Размеры уточнит замерщик',
    min: 17500,
    max: 36000,
  },
  channels: ['Телефон', 'Telegram', 'WhatsApp'],
  calculation: {
    title: 'Зафиксируйте вилку цен и получите 3D-макет',
    button: 'Зафиксировать расчёт',
    success: 'Расчёт зафиксирован в демонстрационном режиме. Данные не отправлены.',
  },
  audit: {
    title: 'Уже получили расчёт от другой компании? Проверьте смету на скрытые переплаты',
    description: 'Прикрепите PDF или фото коммерческого предложения от другого подрядчика и мы бесплатно разберём спецификацию, проверим соответствие материалов и сделаем встречный расчёт напрямую от нашего цеха.',
    button: 'Отправить смету на аудит',
    success: 'Форма аудита принята в демонстрационном режиме. Данные и файл не отправлены.',
  },
};

function priceData(data = {}) {
  const defaults = priceDefaults;
  return {
    ...defaults,
    ...data,
    construction: { ...defaults.construction, ...data.construction },
    lighting: { ...defaults.lighting, ...data.lighting },
    urgency: { ...defaults.urgency, ...data.urgency },
    estimate: { ...defaults.estimate, ...data.estimate },
    calculation: { ...defaults.calculation, ...data.calculation },
    audit: { ...defaults.audit, ...data.audit },
    dimensions: {
      ...defaults.dimensions,
      ...data.dimensions,
      length: { ...defaults.dimensions.length, ...data.dimensions?.length },
      height: { ...defaults.dimensions.height, ...data.dimensions?.height },
    },
  };
}

function choice(option) {
  return typeof option === 'object' ? option : { label: option, value: option };
}

function priceChoices(id, key, group) {
  const options = group.options.map(choice);
  const selected = options.find(option => String(option.value) === String(group.value)) ?? options[0];
  return `<fieldset class="rt-price__card">
    <legend class="rt-interactive-legend">${escape(group.label)}</legend>
    <div class="rt-price__caption" aria-hidden="true">${escape(group.label)}</div>
    <div class="rt-price__choices rt-price__choices--${key}">
      ${options.map(option => `<label class="rt-price__choice">
        <input type="radio" name="${escape(id)}-${key}" value="${escape(option.value)}"${option === selected ? ' checked' : ''}>
        <span>${escape(option.label)}</span>
      </label>`).join('')}
    </div>
  </fieldset>`;
}

function rangeProgress(value, min, max) {
  return max > min ? Math.max(0, Math.min(100, (value - min) / (max - min) * 100)) : 0;
}

function priceSlider(key, { label, min, max, step, value }, disabled) {
  return `<label class="rt-price__slider">
    <span class="rt-price__slider-heading">
      <span>${escape(label)}</span>
      <span class="rt-price__slider-value" data-price-value aria-hidden="true">${number.format(value)}</span>
    </span>
    <input type="range" min="${escape(min)}" max="${escape(max)}" step="${escape(step)}" value="${escape(value)}"
      data-price-range="${key}" style="--range-progress: ${rangeProgress(value, min, max)}%"${disabled ? ' disabled' : ''}>
    <span class="rt-price__slider-limits" aria-hidden="true"><span>${number.format(min)}</span><span>${number.format(max)}</span></span>
  </label>`;
}

function priceRange(estimate, factor = 1) {
  const min = number.format(Math.round(estimate.min * factor));
  const max = number.format(Math.round(estimate.max * factor));
  return `от ${min} до ${max} ₽`;
}

function renderField(field, autofocus = false) {
  const { name, label = name, type = 'text', placeholder, required = false } = field;
  const inputAttributes = `name="${escape(name)}" data-demo-control${required ? ' required' : ''}${autofocus ? ' autofocus' : ''}`;
  const textAttributes = ` placeholder="${escape(placeholder)}"${field.autocomplete ? ` autocomplete="${escape(field.autocomplete)}"` : ''}`;
  let input;
  if (type === 'select') {
    input = `<select class="rt-demo-form__control" ${inputAttributes}>
      ${placeholder ? `<option value="">${escape(placeholder)}</option>` : ''}
      ${(field.options ?? []).map(option => {
        const { value, label } = choice(option);
        return `<option value="${escape(value)}">${escape(label)}</option>`;
      }).join('')}
    </select>`;
  } else if (type === 'file') {
    input = `<span class="rt-demo-form__control rt-demo-form__file">
      <input type="file" ${inputAttributes}${field.accept ? ` accept="${escape(field.accept)}"` : ''}>
      <span data-demo-filename aria-hidden="true">${escape(placeholder ?? 'Выбрать файл')}</span>
    </span>`;
  } else if (type === 'textarea') {
    input = `<textarea class="rt-demo-form__control" ${inputAttributes}${textAttributes}></textarea>`;
  } else {
    input = `<input class="rt-demo-form__control" type="${escape(type)}" ${inputAttributes}${textAttributes}>`;
  }
  return `<div class="rt-demo-form__field">
    <label>
      <span>${escape(label)}</span>
      ${input}
    </label>
    <span class="rt-demo-form__error" data-demo-error hidden></span>
  </div>`;
}

function demoForm({ kind, fields, button, success, autofocus = false }) {
  return `<form class="rt-demo-form" data-demo-form="${escape(kind)}" data-demo-success="${escape(success)}" novalidate>
    ${fields.map((field, index) => renderField(field, autofocus && index === 0)).join('')}
    <button class="button button--black rt-demo-form__submit" type="submit">${escape(button)}${icon('diagonal')}</button>
    <p class="rt-demo-form__note">${demoNote}</p>
  </form>`;
}

export function renderPrice(block) {
  const { id } = block;
  const data = priceData(block.data);
  const { dimensions, estimate, calculation, audit } = data;
  const channel = {
    name: 'channel',
    label: 'Предпочитаемый способ связи',
    type: 'select',
    placeholder: 'Выбрать мессенджер',
    options: data.channels,
  };
  const fields = [...contactFields, channel];
  const attachment = { name: 'attachment', label: 'Прикрепите смету', type: 'file', accept: '.pdf,image/*' };

  return `<div class="rt-price">
    <div class="wrap">
      <header class="rt-price__intro">
        <h2>${escape(data.title)}</h2>
        <p>${escape(data.description)}</p>
      </header>
      <div class="rt-price__grid">
        <div class="rt-price__settings">
          ${priceChoices(id, 'construction', data.construction)}
          <fieldset class="rt-price__card">
            <legend class="rt-interactive-legend">${escape(dimensions.label)}</legend>
            <div class="rt-price__caption" aria-hidden="true">${escape(dimensions.label)}</div>
            <div class="rt-price__dimensions">
              ${priceSlider('length', dimensions.length, dimensions.unknown)}
              ${priceSlider('height', dimensions.height, dimensions.unknown)}
            </div>
            <label class="rt-price__choice rt-price__unknown">
              <input type="checkbox" data-price-unknown${dimensions.unknown ? ' checked' : ''}>
              <span>${escape(dimensions.unknownLabel)}</span>
            </label>
          </fieldset>
          ${priceChoices(id, 'lighting', data.lighting)}
          ${priceChoices(id, 'urgency', data.urgency)}
        </div>
        <div class="rt-price__results">
          <div class="rt-price__estimate">
            <h3 id="${escape(id)}-estimate-title">${escape(estimate.title)}</h3>
            <output class="rt-price__total" data-price-total aria-labelledby="${escape(id)}-estimate-title">${escape(dimensions.unknown ? estimate.unknown : priceRange(estimate))}</output>
            <p>${escape(estimate.description)}</p>
          </div>
          <div class="rt-price__calculation">
            <h3>${escape(calculation.title)}</h3>
            ${demoForm({ ...calculation, kind: 'calculation', fields })}
          </div>
        </div>
      </div>
      <div class="rt-price__audit">
        <div>
          <h3>${escape(audit.title)}</h3>
          <p>${escape(audit.description)}</p>
        </div>
        ${demoForm({ ...audit, kind: 'audit', fields: [...fields, attachment] })}
      </div>
    </div>
  </div>`;
}

function fieldError(input) {
  if (input.validity.valueMissing || (input.name === 'name' && input.required && !input.value.trim())) {
    if (input.name === 'name') return 'Введите имя.';
    if (input.type === 'tel') return 'Введите телефон.';
    return 'Заполните это поле.';
  }
  if (input.type === 'tel' && input.value) {
    const phone = input.value.trim();
    if (!/^\+?[0-9() .-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))) {
      return 'Введите телефон из 10–15 цифр.';
    }
  }
  return input.validationMessage;
}

function mountDemoForm(form, id, onSuccess) {
  const controls = [...form.querySelectorAll('[data-demo-control]')].map((input, index) => {
    const field = input.closest('.rt-demo-form__field');
    const error = field.querySelector('[data-demo-error]');
    error.id = `${id}-error-${index + 1}`;
    const setError = message => {
      error.hidden = !message;
      error.textContent = message;
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', error.id);
      } else {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    };
    input.addEventListener('input', () => {
      if (!error.hidden) setError(fieldError(input));
    });

    const filename = field.querySelector('[data-demo-filename]');
    const emptyFilename = filename?.textContent;
    if (filename) {
      input.addEventListener('change', () => {
        filename.textContent = input.files[0]?.name ?? emptyFilename;
      });
    }
    return { input, setError, filename, emptyFilename };
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    let firstInvalid;
    for (const { input, setError } of controls) {
      const message = fieldError(input);
      setError(message);
      if (message) firstInvalid ??= input;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    form.reset();
    for (const { filename, emptyFilename } of controls) {
      if (filename) filename.textContent = emptyFilename;
    }
    onSuccess?.();
    inform(form.dataset.demoSuccess);
  });
}

export function mountPrice(root, block) {
  const price = root.matches('.rt-price') ? root : root.querySelector('.rt-price');
  if (!price) return;
  const { estimate, dimensions } = priceData(block.data);
  const ranges = [...price.querySelectorAll('[data-price-range]')].map(input => ({
    input,
    label: input.closest('label').querySelector('[data-price-value]'),
  }));
  const unknown = price.querySelector('[data-price-unknown]');
  const total = price.querySelector('[data-price-total]');
  const baseSize = Number(dimensions.length.value) + Number(dimensions.height.value);

  const update = () => {
    let size = 0;
    for (const { input, label } of ranges) {
      const value = input.valueAsNumber;
      size += value;
      label.textContent = number.format(value);
      input.style.setProperty('--range-progress', `${rangeProgress(value, input.min, input.max)}%`);
      input.disabled = unknown.checked;
    }
    const value = unknown.checked ? estimate.unknown : priceRange(estimate, size / (baseSize || 1));
    if (total.textContent !== value) total.textContent = value;
  };
  ranges.forEach(({ input }) => input.addEventListener('input', update));
  unknown.addEventListener('change', update);
  update();
  for (const form of price.querySelectorAll('[data-demo-form]')) {
    mountDemoForm(form, `${block.id}-${form.dataset.demoForm}`);
  }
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
          const open = index === 0;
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

export function renderLeadDialog({
  id = 'lead-dialog',
  title = 'Оставить заявку',
  success = 'Демонстрационная заявка принята. Данные не отправлены.',
  description = '',
  fields = contactFields,
} = {}) {
  return `<dialog class="rt-lead-dialog" id="${escape(id)}" aria-labelledby="${escape(id)}-title"${description ? ` aria-describedby="${escape(id)}-description"` : ''}>
    <button class="rt-lead-dialog__close" type="button" data-dialog-close aria-label="Закрыть окно">×</button>
    <h2 id="${escape(id)}-title">${escape(title)}</h2>
    ${description ? `<p id="${escape(id)}-description">${escape(description)}</p>` : ''}
    ${demoForm({ kind: id, fields, button: 'Отправить', success, autofocus: true })}
  </dialog>`;
}

export function mountLeadDialog(root) {
  const dialog = root.querySelector('.rt-lead-dialog');
  if (!dialog) return;
  mountDialog(root);
  mountDemoForm(dialog.querySelector('[data-demo-form]'), dialog.id, () => dialog.close());
}
