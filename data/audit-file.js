const extensions = ['pdf', 'svg', 'eps', 'cdr', 'jpg', 'jpeg', 'png'];
const maxFiles = 5;
const perFileMB = 25;
const totalMB = 50;
const mb = 1_000_000;
const formats = extensions.join(', ').toUpperCase();

export const auditAttachment = {
  name: 'attachment',
  label: 'Прикрепите смету',
  type: 'file',
  multiple: true,
  accept: extensions.map(extension => '.' + extension).join(','),
  hint: `${formats}. До ${maxFiles} файлов по ${perFileMB} МБ, всего до ${totalMB} МБ.`,
  placeholder: 'Выбрать файлы',
};

export function auditFileError(files) {
  if (files.length > maxFiles) return `Выберите не более ${maxFiles} файлов.`;
  let total = 0;
  for (const file of files) {
    const dot = file.name.lastIndexOf('.');
    if (dot <= 0 || !extensions.includes(file.name.slice(dot + 1).toLowerCase())) {
      return `Файл «${file.name}» не подходит. Допустимые форматы — ${formats}.`;
    }
    if (file.size > perFileMB * mb) return `Размер файла «${file.name}» превышает ${perFileMB} МБ.`;
    total += file.size;
  }
  return total > totalMB * mb ? `Общий размер файлов превышает ${totalMB} МБ.` : '';
}
