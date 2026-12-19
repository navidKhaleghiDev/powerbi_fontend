import { Check, ChevronDown, Search } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { Input } from '@/shared/ui/atoms/input/input';

type Props = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  emptyText: string;
};

export function LocalColumnCombobox({
  value,
  options,
  onChange,
  label,
  placeholder,
  emptyText,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const [popup, setPopup] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    direction: 'ltr' | 'rtl';
  }>();

  const controlRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const listId = useId();

  useLayoutEffect(() => {
    if (!open) return;

    const update = () => {
      const control = controlRef.current;

      if (!control) return;

      const rect = control.getBoundingClientRect();

      const direction = control.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';

      const availableBelow = window.innerHeight - rect.bottom - 12;
      const availableAbove = rect.top - 12;

      const placeAbove = availableBelow < 150 && availableAbove > availableBelow;

      const maxHeight = Math.max(100, Math.min(208, placeAbove ? availableAbove : availableBelow));

      setPopup({
        top: placeAbove ? Math.max(8, rect.top - maxHeight - 3) : rect.bottom + 3,
        left: rect.left,
        width: rect.width,
        maxHeight,
        direction,
      });
    };

    update();

    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open]);

  useOutsideClick(
    controlRef,
    () => {
      setOpen(false);
      setQuery('');
    },
    open,
    listRef,
  );

  const filtered = options.filter((option) =>
    option.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );

  const choose = (option: string) => {
    onChange(option);
    setQuery('');
    setOpen(false);
  };

  return (
    <div
      className="relative z-50 min-w-0"
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !listRef.current?.contains(event.relatedTarget)
        ) {
          setOpen(false);
          setQuery('');
        }
      }}
    >
      <div
        ref={controlRef}
        className="flex min-h-[1.9rem] rounded-[0.25rem] border border-[#b9c3d0] bg-white"
      >
        <Input
          className="min-h-[1.8rem] min-w-0 flex-1 border-0 text-start [direction:ltr] rtl:text-right rtl:[direction:rtl] [.nb-mart-config_&]:border-0!"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          value={open ? query : value}
          placeholder={value || placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              setQuery('');
            }

            if (event.key === 'Enter' && open && filtered.length) {
              event.preventDefault();
              choose(filtered[0]);
            }
          }}
        />

        <button
          type="button"
          className="grid w-[1.9rem] flex-none cursor-pointer place-items-center border-0 bg-transparent text-[#66748a]"
          aria-label={label}
          onClick={() => {
            setOpen((current) => !current);
            setQuery('');
          }}
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {open &&
        popup &&
        createPortal(
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className="fixed right-auto z-10000 overflow-auto rounded-[0.25rem] border border-[#b9c3d0] bg-white shadow-[0_0.35rem_0.8rem_#22304733]"
            dir={popup.direction}
            style={{
              top: popup.top,
              left: popup.left,
              width: popup.width,
              maxHeight: popup.maxHeight,
            }}
          >
            <div className="flex items-center gap-[0.3rem] px-2 py-[0.4rem] text-[#66748a]">
              <Search size={13} />

              {query || placeholder}
            </div>

            {filtered.length ? (
              filtered.map((option) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={option === value}
                  key={option}
                  className="flex w-full cursor-pointer items-center justify-between border-0 bg-white px-2 py-[0.4rem] text-start text-[#223047] [direction:ltr] hover:bg-[#edf3fb] aria-selected:bg-[#edf3fb]"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span>{option}</span>

                  {option === value && <Check size={14} />}
                </button>
              ))
            ) : (
              <p className="px-2 py-[0.4rem] text-[#66748a]">{emptyText}</p>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
