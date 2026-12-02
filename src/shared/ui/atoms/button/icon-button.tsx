import { Button } from './button';

import type { IconButtonProps } from './type';

export function IconButton({ size = 'icon', ...props }: IconButtonProps) {
  return <Button size={size} {...props} />;
}
