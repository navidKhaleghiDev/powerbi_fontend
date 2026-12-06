import { Check, ChevronDown, Search } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useOutsideClick } from '@/shared/hooks/useOutsideClick';

type Props = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  emptyText: string;
};

export const LocalColumnCombobox = ({
  value,
  options,
  onChange,
  label,
  placeholder,
  emptyText,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const controlRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useOutsideClick(
    controlRef,
    () => {
      setOpen(false);
      setQuery('');
    },
    open,
    listRef,
  );
  const [popup, setPopup] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    direction: 'ltr' | 'rtl';
  }>();
  const listId = useId();
  const filtered = options.filter((option) =>
    option.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const choose = (option: string) => {
    onChange(option);
    setQuery('');
    setOpen(false);
  };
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
  return (
    <div
      className="nb-local-combobox"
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
      <div ref={controlRef} className="nb-local-combobox-control">
        <input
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
          aria-label={label}
          onClick={() => {
            setOpen(!open);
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
            className="nb-local-combobox-list"
            dir={popup.direction}
            style={{
              position: 'fixed',
              zIndex: 10000,
              top: popup.top,
              left: popup.left,
              right: 'auto',
              width: popup.width,
              maxHeight: popup.maxHeight,
            }}
          >
            <div className="nb-local-combobox-search">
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
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span>{option}</span>
                  {option === value && <Check size={14} />}
                </button>
              ))
            ) : (
              <p>{emptyText}</p>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};
