import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { fieldClasses, labelClasses } from './field-styles';
import { FloatingPanel } from './FloatingPanel';
import { cn } from '../../lib/cn';

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: ReactNode;
  dot?: string;
}

export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
  className?: string;
  containerClassName?: string;
  'aria-label'?: string;
}

/**
 * Reusable, accessible searchable dropdown with sticky live search,
 * optional option icons/badges/dots, clear button, keyboard navigation,
 * and glassmorphic light/dark styling.
 */
export function SearchableSelect({
  value,
  onChange,
  options,
  label,
  placeholder = 'Select an option…',
  searchPlaceholder = 'Search options…',
  error,
  hint,
  icon,
  required,
  disabled,
  clearable = false,
  id,
  className,
  containerClassName,
  'aria-label': ariaLabel,
}: SearchableSelectProps) {
  const autoId = useId();
  const buttonId = id ?? autoId;
  const listId = `${buttonId}-list`;
  const messageId = `${buttonId}-message`;
  const message = error || hint;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q)) ||
        (o.badge && o.badge.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const openList = () => {
    if (disabled) return;
    setQuery('');
    const idx = options.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };

  const choose = (option: SearchableSelectOption | undefined) => {
    if (!option) return;
    onChange(option.value);
    close();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!containerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        close(false);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    const raf = requestAnimationFrame(() => searchRef.current?.focus());
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const handleKeys = (e: KeyboardEvent) => {
    const last = Math.max(0, visible.length - 1);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(last, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(last);
        break;
      case 'Enter':
        e.preventDefault();
        choose(visible[activeIndex]);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        close(false);
        break;
    }
  };

  const handleButtonKeys = (e: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', containerClassName)}>
      {label && (
        <label htmlFor={buttonId} className={labelClasses}>
          {label}
          {required && (
            <span className="ml-0.5 text-rose-500" aria-hidden>
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 z-[1] -translate-y-1/2 text-slate-400 dark:text-zinc-500">
            {icon}
          </span>
        )}
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          onClick={() => (open ? close() : openList())}
          onKeyDown={handleButtonKeys}
          className={fieldClasses({
            invalid: !!error,
            hasIcon: !!icon,
            className: cn(
              'flex items-center justify-between gap-2 pr-3 text-left',
              open && 'border-brand-600 ring-2 ring-brand-500/30 dark:border-brand-400',
              className,
            ),
          })}
        >
          <span
            className={cn(
              'flex min-w-0 flex-1 items-center gap-2',
              !selected && 'text-slate-400 dark:text-zinc-500',
            )}
          >
            {selected?.dot && (
              <span className={cn('h-2 w-2 shrink-0 rounded-full', selected.dot)} aria-hidden />
            )}
            {selected?.icon && <span className="shrink-0 text-brand-600 dark:text-brand-400">{selected.icon}</span>}
            <span className="truncate">{selected ? selected.label : placeholder}</span>
            {selected?.badge && (
              <span className="shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                {selected.badge}
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {clearable && value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                }}
                className="rounded-md p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
              >
                <X size={14} />
              </span>
            )}
            <ChevronDown
              size={16}
              aria-hidden
              className={cn('text-slate-400 transition-transform duration-200', open && 'rotate-180')}
            />
          </span>
        </button>
      </div>

      {open && (
        <FloatingPanel
          ref={panelRef}
          anchorRef={buttonRef}
          matchWidth
          className="w-max min-w-[14rem] overflow-hidden rounded-2xl p-0"
        >
          <div className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/95 p-2 backdrop-blur-md dark:border-zinc-700/70 dark:bg-slate-900/95">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeys}
                placeholder={searchPlaceholder}
                aria-label="Filter options"
                aria-controls={listId}
                aria-activedescendant={visible[activeIndex] ? `${listId}-${activeIndex}` : undefined}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-500/25 dark:border-zinc-700 dark:bg-zinc-950/70 dark:text-zinc-100 dark:focus:border-brand-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={label ? buttonId : undefined}
            aria-label={label ? undefined : ariaLabel}
            aria-activedescendant={visible[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            onKeyDown={handleKeys}
            className="custom-scrollbar max-h-64 overflow-y-auto p-1.5 outline-none"
          >
            {visible.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-slate-500 dark:text-zinc-400">
                No matching options
              </li>
            )}
            {visible.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onPointerEnter={() => setActiveIndex(index)}
                  onClick={() => choose(option)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-brand-600/10 text-brand-900 dark:bg-brand-500/20 dark:text-white'
                      : 'text-slate-700 dark:text-zinc-300',
                    isSelected && 'font-semibold',
                  )}
                >
                  {option.dot && (
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', option.dot)} aria-hidden />
                  )}
                  {option.icon && (
                    <span className="shrink-0 text-slate-500 dark:text-zinc-400">{option.icon}</span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-xs font-normal text-slate-500 dark:text-zinc-400">
                        {option.description}
                      </span>
                    )}
                  </span>
                  {option.badge && (
                    <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {option.badge}
                    </span>
                  )}
                  {isSelected && (
                    <Check size={16} className="shrink-0 text-brand-600 dark:text-brand-400" aria-hidden />
                  )}
                </li>
              );
            })}
          </ul>
        </FloatingPanel>
      )}

      {message && (
        <p
          id={messageId}
          className={cn(
            'mt-1.5 text-xs',
            error ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-zinc-400',
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
