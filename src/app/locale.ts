export const readWorkspaceLocale = () =>
  window.localStorage.getItem('control-center.locale') === 'en' ? 'en' : 'fa';

export const setWorkspaceLocale = (locale: 'en' | 'fa') => {
  window.localStorage.setItem('control-center.locale', locale);
  window.dispatchEvent(new Event('control-center:locale-change'));
};
