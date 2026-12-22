import { asset, escape, picture } from './shared.js';

const whiteTones = [
  [3000, [255, 202, 151]], [4000, [255, 230, 202]], [5000, [255, 245, 231]],
  [6500, [242, 248, 255]], [9000, [195, 221, 255]],
];

function whiteColor(temperature) {
  const upper = whiteTones.findIndex(([value]) => value >= temperature);
  const [end, target] = whiteTones[upper];
  const [start, source] = whiteTones[Math.max(0, upper - 1)];
  const fraction = end === start ? 0 : (temperature - start) / (end - start);
  return `rgb(${source.map((channel, index) => Math.round(channel + (target[index] - channel) * fraction)).join(' ')})`;
}

export function renderLight({ id, data }) {
  const key = escape(id);
  const { title, image, signText, types, defaults } = data;

  return `<h2 class="light-heading wrap" id="${key}-title">${escape(title)}</h2>
    <div class="light-scene" data-light-scene role="img" aria-label="Интерьер со световой конструкцией">
      ${picture(image, '', 'light-scene__photo')}
      <div class="light-scene__spill" aria-hidden="true"></div>
      <div class="light-scene__reflection" aria-hidden="true"></div>
      <div class="light-scene__fixture" aria-hidden="true">
        <span class="light-scene__face"></span>
        <span class="light-scene__sign">${escape(signText)}</span>
      </div>
      <div class="light-scene__raster light-scene__raster--spill" aria-hidden="true"></div>
      <div class="light-scene__raster light-scene__raster--body" aria-hidden="true"></div>
      <div class="light-scene__raster light-scene__raster--light" aria-hidden="true">
        <div class="light-scene__raster--surface"></div>
        <div class="light-scene__raster--neutral"></div>
      </div>
    </div>
    <div class="wrap light-controls" role="group" aria-labelledby="${key}-title">
      <fieldset class="light-control light-control--types">
        <legend class="visually-hidden">Тип конструкции</legend>
        <span class="light-control__title" aria-hidden="true">Тип конструкции</span>
        <div class="light-types">
          ${types.map(type => `<label><input type="radio" name="${key}-type" data-light-type
            value="${escape(type.id)}" ${type.id === defaults.type ? 'checked' : ''}>${escape(type.label)}</label>`).join('')}
        </div>
      </fieldset>
      <div class="light-control">
        <div class="light-control__heading">
          <label class="light-control__title" for="${key}-temperature">Температура свечения</label>
          <span class="light-control__value" data-light-temperature-value>${escape(defaults.temperature)} К</span>
        </div>
        <input class="light-range" type="range" id="${key}-temperature" data-light-temperature min="3000" max="9000" step="100" value="${escape(defaults.temperature)}">
        <div class="light-ticks" aria-hidden="true"><span>3000 К</span><span>6000 К</span><span>9000 К</span></div>
      </div>
      <div class="light-control">
        <div class="light-control__heading">
          <label class="light-control__title" for="${key}-brightness">Яркость</label>
          <span class="light-control__value" data-light-brightness-value>${escape(defaults.brightness)}%</span>
        </div>
        <input class="light-range" type="range" id="${key}-brightness" data-light-brightness min="0" max="100" step="1" value="${escape(defaults.brightness)}">
        <div class="light-ticks" aria-hidden="true"><span>0%</span><span>100%</span></div>
      </div>
      <div class="light-control light-control--palette">
        <div class="light-control__heading">
          <label class="light-control__title" for="${key}-hue">Цветовая палитра</label>
        </div>
        <input class="light-range light-range--hue" type="range" id="${key}-hue" data-light-hue min="0" max="360" step="1" value="${escape(defaults.hue)}">
      </div>
    </div>`;
}

export function mountLight(root, { data: { types, defaults } }) {
  const scene = root.querySelector('[data-light-scene]');
  const temperature = root.querySelector('[data-light-temperature]');
  const temperatureValue = root.querySelector('[data-light-temperature-value]');
  const brightness = root.querySelector('[data-light-brightness]');
  const brightnessValue = root.querySelector('[data-light-brightness-value]');
  const hue = root.querySelector('[data-light-hue]');
  let palette = false;

  const requested = new URLSearchParams(location.search).get(root.id);
  const option = [...root.querySelectorAll('[data-light-type]')].find(input => input.value === requested);
  if (option) option.checked = true;
  const requestedType = types.find(type => type.id === requested);
  if (option && requestedType?.layers?.neutral) {
    brightness.value = brightness.max;
    temperature.value = requestedType.photoTemperature ?? defaults.temperature;
  }

  function updateType(type) {
    scene.dataset.type = type.id;
    scene.setAttribute('aria-label', `Визуализация освещения. ${type.label}`);
    scene.toggleAttribute('data-raster', Boolean(type.layers?.surface));
    scene.toggleAttribute('data-photo', Boolean(type.layers?.neutral));
    for (const layer of ['body', 'surface', 'spill', 'neutral']) {
      const file = type.layers?.[layer];
      const url = file ? new URL(asset(file), document.baseURI).href : '';
      scene.style.setProperty(`--light-raster-${layer}`, url ? `url(${JSON.stringify(url)})` : '');
    }
  }

  function updateLighting() {
    const selected = root.querySelector('[data-light-type]:checked').value;
    const type = types.find(option => option.id === selected);
    const percent = brightness.value + '%';
    const temperatureText = `${temperature.value} К`;
    const color = palette ? `hsl(${hue.value} 100% 50%)` : whiteColor(temperature.valueAsNumber);

    if (scene.dataset.type !== selected) updateType(type);
    scene.toggleAttribute('data-palette', palette);
    scene.style.setProperty('--light-color', color);
    scene.style.setProperty('--light-intensity', brightness.valueAsNumber / 100);
    // Blend the original photo towards the tinted mask away from its own white point.
    const kelvin = temperature.valueAsNumber;
    const reference = type.photoTemperature ?? defaults.temperature;
    const limit = Number(kelvin < reference ? temperature.min : temperature.max);
    const distance = kelvin === reference ? 0 : (kelvin - reference) / (limit - reference);
    scene.style.setProperty('--light-neutral', palette ? 0 : 1 - distance);

    temperatureValue.textContent = temperatureText;
    temperature.setAttribute('aria-valuetext', `${temperature.value} кельвинов`);
    brightnessValue.textContent = percent;
    brightness.setAttribute('aria-valuetext', percent);
    hue.setAttribute('aria-valuetext', `${hue.value}°`);
    for (const range of [temperature, brightness]) {
      const progress = (range.valueAsNumber - Number(range.min)) / (Number(range.max) - Number(range.min));
      range.style.setProperty('--light-progress', `${progress * 100}%`);
    }
  }

  function selectControl({ target }) {
    if (target === hue) palette = true;
    if (target === temperature) palette = false;
    updateLighting();
  }
  root.querySelector('.light-controls').addEventListener('input', selectControl);
  // A click on a slider's existing value doesn't fire an input event.
  for (const range of [temperature, hue]) range.addEventListener('click', selectControl);
  updateLighting();
}
