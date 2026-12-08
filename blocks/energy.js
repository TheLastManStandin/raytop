import { escape, picture } from './shared.js';

const whiteTones = [
  [3000, [255, 202, 151]], [4000, [255, 230, 202]], [5000, [255, 245, 231]],
  [6500, [242, 248, 255]], [9000, [195, 221, 255]],
];
const formatNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const formatCurrency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

function whiteColor(temperature) {
  const upper = whiteTones.findIndex(([value]) => value >= temperature);
  const [end, target] = whiteTones[upper];
  const [start, source] = whiteTones[Math.max(0, upper - 1)];
  const fraction = end === start ? 0 : (temperature - start) / (end - start);
  return `rgb(${source.map((channel, index) => Math.round(channel + (target[index] - channel) * fraction)).join(' ')})`;
}

function renderNumberField(id, { name, label, value, placeholder, max, integer, optional }) {
  const inputId = `${id}-${name}`;
  return `<div class="energy-field">
    <label for="${inputId}">${label}</label>
    <input id="${inputId}" name="${name}" type="number" min="0" step="${integer ? '1' : 'any'}"
      ${max === undefined ? '' : `max="${max}"`} ${optional ? '' : 'required'}
      inputmode="${integer ? 'numeric' : 'decimal'}" value="${escape(value)}" placeholder="${escape(placeholder)}"
      aria-describedby="${inputId}-error" data-energy-number>
    <small class="energy-field__error" id="${inputId}-error" hidden></small>
  </div>`;
}

export function renderEnergy({ id, data }) {
  const key = escape(id);
  const { title, image, signText, types, modes, defaults } = data;
  const fields = [
    { name: 'current', label: 'Текущая мощность, Вт', placeholder: 'Например, 400' },
    { name: 'proposed', label: 'Новая мощность, Вт', placeholder: 'Например, 160' },
    { name: 'hours', label: 'Часы работы в день', value: defaults.hours, max: 24 },
    { name: 'days', label: 'Рабочие дни в году', value: defaults.days, max: 366, integer: true },
    { name: 'tariff', label: 'Тариф, ₽/кВт·ч', placeholder: 'Необязательно', optional: true },
  ];

  return `<h2 class="energy-heading wrap" id="${key}-title">${escape(title)}</h2>
    <div class="energy-scene" data-energy-scene role="img" aria-label="Интерьер со световой конструкцией">
      ${picture(image, '', 'energy-scene__photo')}
      <div class="energy-scene__spill" aria-hidden="true"></div>
      <div class="energy-scene__reflection" aria-hidden="true"></div>
      <div class="energy-scene__fixture" aria-hidden="true">
        <span class="energy-scene__face"></span>
        <span class="energy-scene__sign">${escape(signText)}</span>
      </div>
    </div>
    <div class="wrap energy-controls" role="group" aria-labelledby="${key}-title">
      <fieldset class="energy-control energy-control--types">
        <legend class="visually-hidden">Тип конструкции</legend>
        <span class="energy-control__title" aria-hidden="true">Тип конструкции</span>
        <div class="energy-types">
          ${types.map(type => `<label><input type="radio" name="${key}-type" data-energy-type
            value="${escape(type.id)}" ${type.id === defaults.type ? 'checked' : ''}>${escape(type.label)}</label>`).join('')}
        </div>
      </fieldset>
      <div class="energy-control">
        <div class="energy-control__heading">
          <label class="energy-control__title" for="${key}-temperature">Температура свечения</label>
          <span class="energy-control__value" data-energy-temperature-value>${escape(defaults.temperature)} К</span>
        </div>
        <input class="energy-range" type="range" id="${key}-temperature" data-energy-temperature min="3000" max="9000" step="100" value="${escape(defaults.temperature)}">
        <div class="energy-ticks" aria-hidden="true"><span>3000 К</span><span>6000 К</span><span>9000 К</span></div>
      </div>
      <div class="energy-control">
        <div class="energy-control__heading">
          <label class="energy-control__title" for="${key}-brightness">Яркость</label>
        </div>
        <input class="energy-range" type="range" id="${key}-brightness" data-energy-brightness min="0" max="${modes.length - 1}" step="1" value="${escape(defaults.brightness)}">
        <div class="energy-ticks" aria-hidden="true">
          ${modes.map(mode => `<span>${escape(mode.label)}</span>`).join('')}
        </div>
      </div>
      <div class="energy-control energy-control--rgb">
        <div class="energy-control__heading">
          <label class="energy-control__title" for="${key}-hue">Цветная подсветка</label>
          <label class="energy-rgb"><input type="checkbox" data-energy-rgb aria-label="Включить RGB">RGB</label>
        </div>
        <input class="energy-range energy-range--hue" type="range" id="${key}-hue" data-energy-hue min="0" max="360" step="1" value="${escape(defaults.hue)}">
      </div>
    </div>
    <div class="energy-calc wrap" data-energy-calculation aria-labelledby="${key}-calc-title" role="group">
      <div class="energy-calc__heading">
        <h3 id="${key}-calc-title">Сколько можно сэкономить</h3>
        <p>Ориентировочный расчёт по мощности и времени работы двух решений.</p>
      </div>
      <div class="energy-fields">
        ${fields.map(field => renderNumberField(key, field)).join('')}
      </div>
      <dl class="energy-results">
        <div><dt>Текущее потребление</dt><dd data-energy-result="current">—</dd></div>
        <div><dt>Новое потребление</dt><dd data-energy-result="proposed">—</dd></div>
        <div class="energy-results__difference">
          <dt data-energy-difference-label>Экономия за год</dt>
          <dd><span data-energy-result="difference">—</span><small data-energy-result="money" hidden></small></dd>
        </div>
      </dl>
      <p class="visually-hidden" data-energy-status role="status"></p>
    </div>`;
}

function mountLighting(root, { types, modes }) {
  const scene = root.querySelector('[data-energy-scene]');
  const temperature = root.querySelector('[data-energy-temperature]');
  const temperatureValue = root.querySelector('[data-energy-temperature-value]');
  const brightness = root.querySelector('[data-energy-brightness]');
  const hue = root.querySelector('[data-energy-hue]');
  const rgb = root.querySelector('[data-energy-rgb]');

  function updateLighting() {
    const type = root.querySelector('[data-energy-type]:checked');
    const { label, intensity } = modes[brightness.valueAsNumber];
    const temperatureText = `${temperature.value} К`;
    const color = rgb.checked ? `hsl(${hue.value} 88% 62%)` : whiteColor(temperature.valueAsNumber);

    scene.dataset.type = type.value;
    scene.style.setProperty('--energy-light', color);
    scene.style.setProperty('--energy-intensity', intensity);
    scene.style.setProperty('--energy-face-strength', `${intensity * 100}%`);
    scene.setAttribute('aria-label', `Визуализация освещения. ${types.find(option => option.id === type.value).label}`);

    temperatureValue.textContent = temperatureText;
    temperature.setAttribute('aria-valuetext', `${temperature.value} кельвинов`);
    brightness.setAttribute('aria-valuetext', label);
    hue.setAttribute('aria-valuetext', `${hue.value}°`);
    for (const range of [temperature, brightness]) {
      const progress = (range.valueAsNumber - Number(range.min)) / (Number(range.max) - Number(range.min));
      range.style.setProperty('--energy-progress', `${progress * 100}%`);
    }
  }

  root.querySelector('.energy-controls').addEventListener('input', ({ target }) => {
    if (target === hue) rgb.checked = true;
    if (target === temperature) rgb.checked = false;
    updateLighting();
  });
  updateLighting();
}

function mountCalculation(root) {
  const calculator = root.querySelector('[data-energy-calculation]');
  const fields = [...calculator.querySelectorAll('[data-energy-number]')];
  const inputs = Object.fromEntries(fields.map(input => [input.name, input]));
  const results = Object.fromEntries([...calculator.querySelectorAll('[data-energy-result]')]
    .map(result => [result.dataset.energyResult, result]));
  const label = calculator.querySelector('[data-energy-difference-label]');
  const status = calculator.querySelector('[data-energy-status]');

  function setFieldError(input) {
    const error = input.nextElementSibling;
    const { badInput, rangeUnderflow, rangeOverflow, stepMismatch } = input.validity;
    let message = '';
    if (badInput) message = 'Введите число.';
    if (rangeUnderflow) message = 'Минимальное значение — 0.';
    if (rangeOverflow) message = `Максимальное значение — ${input.max}.`;
    if (stepMismatch) message = 'Введите целое число.';
    error.textContent = message;
    error.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function updateResults(announce = false) {
    const { current, proposed, hours, days, tariff } = inputs;
    const valid = [current, proposed, hours, days].every(input => input.validity.valid);
    const annualHours = hours.valueAsNumber * days.valueAsNumber;
    const currentUse = current.valueAsNumber * (annualHours / 1000);
    const proposedUse = proposed.valueAsNumber * (annualHours / 1000);
    const difference = currentUse - proposedUse;
    const hasResult = valid && Number.isFinite(difference);
    const money = Math.abs(difference) * tariff.valueAsNumber;
    const showMoney = hasResult && tariff.validity.valid && Number.isFinite(money);
    const energyText = value => hasResult ? `${formatNumber.format(value)} кВт·ч/год` : '—';

    label.textContent = hasResult && difference < 0 ? 'Перерасход за год' : 'Экономия за год';
    results.current.textContent = energyText(currentUse);
    results.proposed.textContent = energyText(proposedUse);
    results.difference.textContent = energyText(Math.abs(difference));
    results.money.hidden = !showMoney;
    results.money.textContent = showMoney ? `${formatCurrency.format(money)} в год` : '';

    if (announce) {
      status.textContent = hasResult
        ? [label.textContent, results.difference.textContent, results.money.textContent].filter(Boolean).join('. ')
        : 'Введите допустимые значения мощности и времени работы.';
    }
  }

  calculator.addEventListener('input', ({ target }) => {
    setFieldError(target);
    updateResults();
  });
  calculator.addEventListener('change', () => updateResults(true));
  updateResults();
}

export function mountEnergy(root, { data }) {
  mountLighting(root, data);
  mountCalculation(root);
}
