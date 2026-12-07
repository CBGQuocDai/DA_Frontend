'use client';

import React, { useMemo, useState } from 'react';
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';

interface SingleSelectComboboxOption {
  id: number;
  name: string;
}

interface SingleSelectComboboxProps {
  id?: string;
  options: SingleSelectComboboxOption[];
  /** null hoặc id không có trong danh sách = chưa chọn */
  value: number | null;
  onChange: (id: number) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  'aria-describedby'?: string;
}

/** Bỏ dấu tiếng Việt để gõ "giong nu" vẫn khớp "Giọng nữ" */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

/** Ô chọn một giá trị, gõ để lọc danh sách */
export const SingleSelectCombobox: React.FC<SingleSelectComboboxProps> = ({
  id,
  options,
  value,
  onChange,
  onBlur,
  placeholder = 'Tìm kiếm hoặc chọn...',
  disabled = false,
  invalid = false,
  'aria-describedby': describedBy,
}) => {
  const [query, setQuery] = useState('');

  const selected = options.find((o) => o.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return options;
    return options.filter((o) => normalize(o.name).includes(q));
  }, [options, query]);

  return (
    <Combobox
      value={selected}
      onChange={(opt: SingleSelectComboboxOption | null) => {
        if (opt) onChange(opt.id);
      }}
      onClose={() => setQuery('')}
      disabled={disabled}
      by="id"
      immediate
    >
      <div className="relative">
        <ComboboxInput
          id={id}
          displayValue={(opt: SingleSelectComboboxOption | null) => opt?.name ?? ''}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          autoComplete="off"
          className={`w-full rounded-lg border bg-surface py-2 pl-3 pr-9 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 ${
            invalid
              ? 'border-error focus:border-error focus:ring-error'
              : 'border-border focus:border-accent focus:ring-accent'
          }`}
        />
        <ComboboxButton
          aria-label="Mở danh sách"
          className="group absolute inset-y-0 right-0 flex items-center px-2.5 text-text-muted hover:text-text-secondary"
        >
          <ChevronDown className="h-4 w-4 transition-transform group-data-[open]:rotate-180" />
        </ComboboxButton>
      </div>

      <ComboboxOptions
        anchor={{ to: 'bottom start', gap: 4 }}
        className="z-[60] max-h-52! w-[var(--input-width)] overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface py-1 text-sm shadow-lg focus:outline-none empty:invisible"
      >
        {filtered.length === 0 ? (
          <div className="px-3 py-2.5 text-center text-xs text-text-muted">
            {options.length === 0 ? 'Không có dữ liệu' : 'Không tìm thấy kết quả phù hợp'}
          </div>
        ) : (
          filtered.map((opt) => (
            <ComboboxOption
              key={opt.id}
              value={opt}
              className="group flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5 text-text-primary data-[focus]:bg-accent-light data-[focus]:text-accent data-[selected]:font-medium"
            >
              <span className="min-w-0 truncate">{opt.name}</span>
              <Check className="invisible h-4 w-4 flex-shrink-0 text-accent group-data-[selected]:visible" />
            </ComboboxOption>
          ))
        )}
      </ComboboxOptions>
    </Combobox>
  );
};
