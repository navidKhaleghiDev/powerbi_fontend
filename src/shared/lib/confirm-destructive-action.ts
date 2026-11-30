export const confirmDestructiveAction = (message: string): boolean => {
  // Native confirmation keeps the destructive action blocked until the user decides.
  // eslint-disable-next-line no-alert
  return window.confirm(message);
};
