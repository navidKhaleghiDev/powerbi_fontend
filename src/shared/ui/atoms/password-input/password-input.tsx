import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { IconButton } from '@/shared/ui/atoms/button/icon-button';
import { Input } from '@/shared/ui/atoms/input/input';

import type { PasswordInputProps } from './type';

function PasswordInput({
  showPasswordLabel,
  hidePasswordLabel,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      disabled={disabled}
      endAdornment={
        <IconButton
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute inset-y-0 end-2 my-auto text-zinc-400 hover:text-zinc-100"
          disabled={disabled}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? hidePasswordLabel : showPasswordLabel}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </IconButton>
      }
    />
  );
}

export { PasswordInput };
