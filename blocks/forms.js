import { auditAttachment, auditFileError } from '../data/audit-file.js';
import { escape, icon, inform, mountDialog } from './shared.js';

export const contactFields = (namePlaceholder = 'Иван Иванов') => [
  { name: 'name', label: 'Имя', autocomplete: 'name', placeholder: namePlaceholder, required: true },
  { name: 'phone', label: 'Телефон', type: 'tel', autocomplete: 'tel', placeholder: '+7-912-000-00-00', required: true },
];
export const telegramNicknameField = {
  name: 'telegram', label: 'Ник в Telegram', placeholder: '@username', hidden: true, disabled: true,
};
const consentLinkText = 'согласие на обработку персональных данных';
const consentField = { name: 'consent', label: `Даю ${consentLinkText}`, type: 'checkbox', required: true };
const demoNote = 'Демонстрационная форма. Данные не отправляются.';

export function choice(option) {
  return typeof option === 'object' ? option : { label: option, value: option };
}

function renderField(field, autofocus = false) {
  const { name, label = name, type = 'text', placeholder, required = false } = field;
  if (type === 'radio') {
    return `<fieldset class="rt-demo-form__radio">
      <legend>${escape(label)}</legend>
      <div>${field.options.map(option => {
        const { value, label } = choice(option);
        return `<label class="rt-demo-form__radio-choice">
          <input class="ym-disable-keys" type="radio" name="${escape(name)}" value="${escape(value)}"${value === field.value ? ' checked' : ''}>
          <span>${escape(label)}</span>
        </label>`;
      }).join('')}</div>
    </fieldset>`;
  }
  const inputAttributes = `name="${escape(name)}" data-demo-control${required ? ' required' : ''}${autofocus ? ' autofocus' : ''}${field.disabled ? ' disabled' : ''}`;
  if (type === 'checkbox') {
    return `<div class="rt-demo-form__field rt-demo-form__consent">
      ${name === 'consent' ? `<div class="rt-demo-form__consent-row">
        <input class="ym-disable-keys" type="checkbox" ${inputAttributes} aria-label="${escape(label)}">
        <span>Даю <a class="rt-demo-form__consent-link" href="consent/" target="_blank" rel="noopener">${escape(consentLinkText)}</a></span>
      </div>` : `<label><input class="ym-disable-keys" type="checkbox" ${inputAttributes}><span>${escape(label)}</span></label>`}
      <span class="rt-demo-form__error" data-demo-error hidden></span>
    </div>`;
  }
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
      <input class="ym-disable-keys" type="file" ${inputAttributes}${field.multiple ? ' multiple' : ''}${field.accept ? ` accept="${escape(field.accept)}"` : ''}>
      <span data-demo-filename aria-hidden="true">${escape(placeholder ?? 'Выбрать файл')}</span>
    </span>`;
  } else if (type === 'textarea') {
    input = `<textarea class="rt-demo-form__control ym-disable-keys" ${inputAttributes}${textAttributes}></textarea>`;
  } else {
    input = `<input class="rt-demo-form__control ym-disable-keys" type="${escape(type)}" ${inputAttributes}${textAttributes}>`;
  }
  return `<div class="rt-demo-form__field"${field.hidden ? ' hidden' : ''}>
    <label>
      <span>${escape(label)}</span>
      ${input}
    </label>
    ${field.hint ? `<small class="rt-demo-form__hint">${escape(field.hint)}</small>` : ''}
    <span class="rt-demo-form__error" data-demo-error hidden></span>
  </div>`;
}

export function demoForm({ kind, fields, button, success, autofocus = false, arrow = true }) {
  return `<form class="rt-demo-form ym-hide-content ym-disable-submit" data-demo-form="${escape(kind)}" data-demo-success="${escape(success)}" novalidate inert>
    ${fields.filter(field => field.name !== 'consent').map((field, index) => renderField(field, autofocus && index === 0)).join('')}
    ${renderField(consentField)}
    <button class="button button--black rt-demo-form__submit" type="submit" disabled>${escape(button)}${arrow ? icon('diagonal') : ''}</button>
    <p class="rt-demo-form__note">${demoNote}</p>
  </form>`;
}

function fieldError(input) {
  if (input.type === 'file' && input.name === auditAttachment.name) {
    const message = auditFileError(input.files);
    if (message) return message;
  }
  if (input.validity.valueMissing || (input.name === 'name' && input.required && !input.value.trim())) {
    if (input.name === 'name') return 'Введите имя.';
    if (input.type === 'tel') return 'Введите телефон.';
    if (input.type === 'checkbox') return 'Подтвердите согласие.';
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

export function mountDemoForm(form, id, onSuccess) {
  const telegram = form.elements.namedItem('telegram');
  const channel = form.elements.namedItem('channel');
  const syncTelegram = () => {
    if (!telegram || !channel) return;
    const visible = channel.value === 'Telegram';
    telegram.closest('.rt-demo-form__field').hidden = !visible;
    telegram.disabled = !visible;
  };
  if (telegram && channel) {
    form.addEventListener('change', event => {
      if (event.target.name === 'channel') syncTelegram();
    });
    form.addEventListener('reset', () => queueMicrotask(syncTelegram));
    syncTelegram();
  }

  const controls = [...form.querySelectorAll('[data-demo-control]')].map((input, index) => {
    const field = input.closest('.rt-demo-form__field');
    const error = field.querySelector('[data-demo-error]');
    error.id = `${id}-error-${index + 1}`;
    const hint = field.querySelector('.rt-demo-form__hint');
    if (hint) {
      hint.id = `${id}-hint-${index + 1}`;
      input.setAttribute('aria-describedby', hint.id);
    }
    const setError = message => {
      error.hidden = !message;
      error.textContent = message;
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', hint ? hint.id + ' ' + error.id : error.id);
      } else {
        input.removeAttribute('aria-invalid');
        if (hint) input.setAttribute('aria-describedby', hint.id);
        else input.removeAttribute('aria-describedby');
      }
    };
    input.addEventListener('input', () => {
      if (!error.hidden) setError(fieldError(input));
    });

    const filename = field.querySelector('[data-demo-filename]');
    const emptyFilename = filename?.textContent;
    if (filename) {
      error.setAttribute('role', 'alert');
      form.addEventListener('reset', () => {
        filename.textContent = emptyFilename;
        setError('');
      });
      input.addEventListener('change', () => {
        const { files } = input;
        filename.textContent = files.length > 1
          ? `Выбрано файлов: ${files.length}`
          : files[0]?.name ?? emptyFilename;
        setError(fieldError(input));
      });
    }
    return { input, setError };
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
    syncTelegram();
    onSuccess?.();
    inform(form.dataset.demoSuccess);
  });
  form.querySelector('button[type="submit"]').disabled = false;
  form.inert = false;
}

export function renderLeadDialog({
  id = 'lead-dialog',
  title = 'Оставить заявку',
  success = 'Демонстрационная заявка принята. Данные не отправлены.',
  description = '',
  fields = contactFields(),
} = {}) {
  return `<dialog class="rt-lead-dialog" id="${escape(id)}" aria-labelledby="${escape(id)}-title"${description ? ` aria-describedby="${escape(id)}-description"` : ''}>
    <button class="rt-lead-dialog__close" type="button" data-dialog-close aria-label="Закрыть окно">×</button>
    <h2 id="${escape(id)}-title">${escape(title)}</h2>
    ${description ? `<p id="${escape(id)}-description">${escape(description)}</p>` : ''}
    ${demoForm({ kind: id, fields, button: 'Отправить', success, autofocus: true })}
  </dialog>`;
}

export function mountLeadDialog(root, { dialog = root.querySelector('.rt-lead-dialog'), triggers } = {}) {
  if (!dialog) return;
  mountDialog(root, { dialog, triggers });
  mountDemoForm(dialog.querySelector('[data-demo-form]'), dialog.id, () => dialog.close());
}
