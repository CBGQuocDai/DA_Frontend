'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import {
  Button,
  FileDropzone,
  Modal,
  MultiSelectCombobox,
  SingleSelectCombobox,
  Spinner,
  showConfirm,
} from '@/src/presentation/components/common';
import { AuthorModal, CategoryModal } from '@/src/presentation/components/admin/catalog';
import { invalidateBookFormOptions } from '@/src/presentation/hooks/admin/useBookFormOptions';
import type { Book, Category, Author, Voice } from '@/src/shared/types';
import { formatVnd } from '@/src/shared/utils';
import {
  COVER_ACCEPT,
  FIELD_ORDER,
  LIMITS,
  getServerMessage,
  validateBookForm,
  type FieldName,
  type FormState,
} from './bookFormValidation';
import {
  getBookAuthorIds,
  getBookCategoryIds,
  getBookPriceInput,
} from './bookFormValues';

export interface BookFormValues {
  title: string;
  description: string;
  price: number;
  voiceId: number;
  categoryIds: number[];
  authorIds: number[];
  /** Luôn có ở chế độ tạo; ở chế độ sửa chỉ có khi đổi ảnh bìa */
  coverFile: File | null;
  /** Luôn có ở chế độ tạo; ở chế độ sửa chỉ có khi đổi file PDF */
  pdfFile: File | null;
}

interface BookFormModalProps {
  mode: 'create' | 'edit';
  /** Bắt buộc khi mode là "edit" */
  book?: Book;
  categories: Category[];
  authors: Author[];
  voices: Voice[];
  onClose: () => void;
  /** Ném lỗi (reject) để giữ modal mở và hiển thị lỗi ngay bên trong */
  onSubmit: (values: BookFormValues) => Promise<void>;
}

const inputClass = (hasError: boolean) =>
  `w-full px-3 py-2 bg-bg border rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${hasError
    ? 'border-error focus:border-error focus:ring-error'
    : 'border-border focus:border-accent focus:ring-accent'
  }`;

interface FieldProps {
  name: FieldName;
  label: string;
  htmlFor?: string;
  optional?: boolean;
  error?: string;
  hint?: React.ReactNode;
  /** Hiển thị ở cuối dòng nhãn, vd: nút "tạo mới" */
  action?: React.ReactNode;
  children: React.ReactNode;
}

const Field = ({ name, label, htmlFor, optional, error, hint, action, children }: FieldProps) => (
  <div data-field={name}>
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-text-primary"
      >
        {label}
        {!optional && <span className="text-error">*</span>}
      </label>
      {action}
    </div>
    {children}
    {error ? (
      <p
        id={`${name}-error`}
        role="alert"
        className="mt-1.5 text-xs text-error"
      >
        {error}
      </p>
    ) : (
      hint && <p className="mt-1.5 text-xs text-text-muted">{hint}</p>
    )}
  </div>
);

const CreateOptionButton = ({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-accent hover:bg-accent-light cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
  >
    <Plus className="h-3.5 w-3.5" />
    {label}
  </button>
);

/** Gộp các mục vừa tạo ngay trong form vào danh sách do trang truyền xuống. */
const withCreated = <T extends { id: number }>(base: T[], created: T[]) =>
  created.length === 0 ? base : [...base, ...created.filter((c) => !base.some((b) => b.id === c.id))];

type CreatingOption = { kind: 'author' | 'category'; name: string } | null;

export const BookFormModal: React.FC<BookFormModalProps> = ({
  mode,
  book,
  categories,
  authors,
  voices,
  onClose,
  onSubmit,
}) => {
  const isEdit = mode === 'edit';

  const [form, setForm] = useState<FormState>(() => ({
    title: book?.title ?? '',
    description: book?.description ?? '',
    price: getBookPriceInput(book),
    voiceId: book?.voice?.id ?? 0,
    categoryIds: getBookCategoryIds(book),
    authorIds: getBookAuthorIds(book),
  }));
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>(
    {},
  );
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  // Tác giả/thể loại tạo từ form, dùng tạm cho tới khi danh sách của trang tải lại
  const [createdAuthors, setCreatedAuthors] = useState<Author[]>([]);
  const [createdCategories, setCreatedCategories] = useState<Category[]>([]);
  const [creating, setCreating] = useState<CreatingOption>(null);

  const authorOptions = useMemo(() => withCreated(authors, createdAuthors), [authors, createdAuthors]);
  const categoryOptions = useMemo(
    () => withCreated(categories, createdCategories),
    [categories, createdCategories],
  );

  // Object URL của ảnh bìa đã chọn; được thu hồi khi đổi ảnh hoặc khi unmount
  const coverUrl = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : null),
    [coverFile],
  );
  useEffect(() => {
    return () => {
      if (coverUrl) URL.revokeObjectURL(coverUrl);
    };
  }, [coverUrl]);

  const hasExistingCover = isEdit && !!book?.coverImage;
  // Đổi PDF sẽ OCR lại; trong lúc OCR đang chạy thì server từ chối
  const pdfLocked = isEdit && book?.status === 'PROCESSING';
  const currentPdf =
    isEdit && book?.contentFile
      ? {
          name: book.contentFile.path.split('/').pop() || 'original.pdf',
          url: book.contentFile.url,
        }
      : null;
  const errors = useMemo(
    () =>
      validateBookForm({
        form,
        coverFile,
        pdfFile,
        hasExistingCover,
        requirePdf: !isEdit,
      }),
    [form, coverFile, pdfFile, hasExistingCover, isEdit],
  );
  const shown = (name: FieldName) =>
    submitAttempted || touched[name] ? errors[name] : undefined;
  const touch = (name: FieldName) =>
    setTouched((t) => ({ ...t, [name]: true }));
  const update = (patch: Partial<FormState>) => {
    setServerError(null);
    setForm((f) => ({ ...f, ...patch }));
  };

  const previewUrl =
    coverUrl ?? (hasExistingCover ? (book?.coverImage?.url ?? null) : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitAttempted(true);
    setServerError(null);

    const firstInvalid = FIELD_ORDER.find((name) => errors[name]);
    if (firstInvalid) {
      const el = document.querySelector<HTMLElement>(
        `[data-field="${firstInvalid}"]`,
      );
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el?.querySelector<HTMLElement>('input, textarea, select, button')?.focus({
        preventScroll: true,
      });
      return;
    }

    if (isEdit && pdfFile) {
      const confirmed = await showConfirm({
        title: 'Thay file PDF và OCR lại?',
        message:
          book?.status === 'PUBLISHED'
            ? 'Toàn bộ chương hiện có, kể cả nội dung đã sửa và audio đã tạo, sẽ bị xóa rồi tạo lại từ file mới. Sách sẽ bị gỡ khỏi cửa hàng cho đến khi bạn tạo audio và xuất bản lại.'
            : 'Toàn bộ chương hiện có, kể cả nội dung đã sửa và audio đã tạo, sẽ bị xóa rồi tạo lại từ file mới.',
        confirmText: 'Thay và OCR lại',
      });
      if (!confirmed) return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        voiceId: form.voiceId,
        categoryIds: form.categoryIds,
        authorIds: form.authorIds,
        coverFile,
        pdfFile,
      });
    } catch (error) {
      console.error(`Error ${isEdit ? 'updating' : 'creating'} book:`, error);
      setServerError(getServerMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorCount = Object.keys(errors).length;
  const price = form.price === '' ? null : Number(form.price);
  const comboboxWrap = (name: FieldName) =>
    `rounded-lg ${shown(name) ? 'ring-1 ring-error' : ''}`;

  // Tác giả/thể loại mới được thêm vào danh sách lựa chọn và chọn luôn
  const handleAuthorCreated = (author: Author) => {
    invalidateBookFormOptions();
    setCreatedAuthors((list) => [...list, author]);
    setForm((f) => ({ ...f, authorIds: [...f.authorIds, author.id] }));
    touch('authorIds');
  };
  const handleCategoryCreated = (category: Category) => {
    invalidateBookFormOptions();
    setCreatedCategories((list) => [...list, category]);
    setForm((f) => ({ ...f, categoryIds: [...f.categoryIds, category.id] }));
    touch('categoryIds');
  };

  return (
    <>
    <Modal
      title={isEdit ? 'Chỉnh sửa thông tin sách' : 'Thêm sách mới'}
      onClose={onClose}
      size="xl"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[13rem_1fr]">
          {/* File đính kèm */}
          <div
            className={`grid items-start gap-4 md:grid-cols-1 ${isEdit ? 'max-w-[13rem] grid-cols-1' : 'grid-cols-2'
              }`}
          >
            <Field
              name="coverFile"
              label="Ảnh bìa"
              error={shown('coverFile')}
              hint="JPG, PNG, WebP · tối đa 5 MB"
            >
              <FileDropzone
                id="book-cover"
                accept={COVER_ACCEPT}
                file={coverFile}
                onChange={(f) => {
                  setServerError(null);
                  setCoverFile(f);
                  touch('coverFile');
                }}
                previewUrl={previewUrl}
                prompt="Chọn ảnh bìa"
                hint="hoặc kéo thả vào đây"
                hasError={!!shown('coverFile')}
                disabled={isSubmitting}
                className="aspect-[3/4]"
              />
            </Field>

            <Field
              name="pdfFile"
              label="File PDF"
              optional={isEdit}
              error={shown('pdfFile')}
              hint={
                pdfLocked
                  ? 'Đang xử lý nội dung, chưa đổi được file PDF'
                  : isEdit
                    ? 'Chọn file mới sẽ xóa các chương cũ và OCR lại · tối đa 100 MB'
                    : 'Tối đa 100 MB'
              }
            >
              <FileDropzone
                id="book-pdf"
                accept=".pdf,application/pdf"
                file={pdfFile}
                onChange={(f) => {
                  setServerError(null);
                  setPdfFile(f);
                  touch('pdfFile');
                }}
                prompt="Chọn file PDF"
                currentFile={currentPdf}
                hasError={!!shown('pdfFile')}
                disabled={isSubmitting || pdfLocked}
                className="h-24"
              />
            </Field>
          </div>

          {/* Thông tin chi tiết */}
          <div className="space-y-4">
            <Field
              name="title"
              label="Tiêu đề"
              htmlFor="book-title"
              error={shown('title')}
            >
              <input
                id="book-title"
                type="text"
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                onBlur={() => touch('title')}
                maxLength={LIMITS.title}
                aria-invalid={!!shown('title')}
                aria-describedby={shown('title') ? 'title-error' : undefined}
                disabled={isSubmitting}
                className={inputClass(!!shown('title'))}
                placeholder="Nhập tiêu đề sách"
              />
            </Field>

            <Field
              name="description"
              label="Mô tả"
              htmlFor="book-description"
              error={shown('description')}
              hint={`${form.description.length}/${LIMITS.description} ký tự`}
            >
              <textarea
                id="book-description"
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
                onBlur={() => touch('description')}
                maxLength={LIMITS.description}
                rows={8}
                aria-invalid={!!shown('description')}
                aria-describedby={
                  shown('description') ? 'description-error' : undefined
                }
                disabled={isSubmitting}
                className={`${inputClass(!!shown('description'))} min-h-40 resize-y`}
                placeholder="Tóm tắt nội dung sách"
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                name="price"
                label="Giá (VNĐ)"
                htmlFor="book-price"
                error={shown('price')}
                hint={
                  price === null
                    ? 'Nhập 0 nếu sách miễn phí'
                    : price === 0
                      ? 'Miễn phí'
                      : formatVnd(price)
                }
              >
                <input
                  id="book-price"
                  type="text"
                  inputMode="numeric"
                  value={form.price}
                  onChange={(e) =>
                    update({
                      price: e.target.value.replace(/\D/g, '').slice(0, 10),
                    })
                  }
                  onBlur={() => touch('price')}
                  aria-invalid={!!shown('price')}
                  aria-describedby={shown('price') ? 'price-error' : undefined}
                  disabled={isSubmitting}
                  className={inputClass(!!shown('price'))}
                  placeholder="Ví dụ: 99000"
                />
              </Field>

              <Field
                name="voiceId"
                label="Giọng đọc"
                htmlFor="book-voice"
                error={shown('voiceId')}
              >
                <SingleSelectCombobox
                  id="book-voice"
                  options={voices.map((v) => ({ id: v.id, name: v.name }))}
                  value={form.voiceId || null}
                  onChange={(id) => update({ voiceId: id })}
                  onBlur={() => touch('voiceId')}
                  invalid={!!shown('voiceId')}
                  aria-describedby={
                    shown('voiceId') ? 'voiceId-error' : undefined
                  }
                  disabled={isSubmitting}
                  placeholder="Tìm và chọn giọng đọc..."
                />
              </Field>
            </div>

            <Field
              name="categoryIds"
              label="Thể loại"
              error={shown('categoryIds')}
              action={
                <CreateOptionButton
                  label="Thể loại mới"
                  onClick={() => setCreating({ kind: 'category', name: '' })}
                  disabled={isSubmitting}
                />
              }
            >
              <div className={comboboxWrap('categoryIds')}>
                <MultiSelectCombobox
                  options={categoryOptions.map((c) => ({ id: c.id, name: c.name }))}
                  selectedIds={form.categoryIds}
                  onChange={(ids) => {
                    update({ categoryIds: ids });
                    touch('categoryIds');
                  }}
                  placeholder="Tìm kiếm và chọn thể loại..."
                  disabled={isSubmitting}
                  onCreate={(name) => setCreating({ kind: 'category', name })}
                  createLabel="Thêm thể loại"
                />
              </div>
            </Field>

            <Field
              name="authorIds"
              label="Tác giả"
              error={shown('authorIds')}
              action={
                <CreateOptionButton
                  label="Tác giả mới"
                  onClick={() => setCreating({ kind: 'author', name: '' })}
                  disabled={isSubmitting}
                />
              }
            >
              <div className={comboboxWrap('authorIds')}>
                <MultiSelectCombobox
                  options={authorOptions.map((a) => ({
                    id: a.id,
                    name: a.fullName || `Tác giả #${a.id}`,
                  }))}
                  selectedIds={form.authorIds}
                  onChange={(ids) => {
                    update({ authorIds: ids });
                    touch('authorIds');
                  }}
                  placeholder="Tìm kiếm và chọn tác giả..."
                  disabled={isSubmitting}
                  onCreate={(name) => setCreating({ kind: 'author', name })}
                  createLabel="Thêm tác giả"
                />
              </div>
            </Field>
          </div>
        </div>

        <div className="sticky -bottom-4 -mb-4 mt-8 border-t border-border bg-surface pb-4 pt-4">
          {serverError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-sm text-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{serverError}</span>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <p className="text-xs text-error" aria-live="polite">
              {submitAttempted && errorCount > 0
                ? `Còn ${errorCount} trường chưa hợp lệ.`
                : ''}
            </p>
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Spinner />
                    <span>{isEdit ? 'Đang lưu...' : 'Đang tạo...'}</span>
                  </>
                ) : (
                  <span>{isEdit ? 'Lưu thay đổi' : 'Tạo sách'}</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>

    {/* Nằm ngang hàng chứ không nằm trong modal sách: xếp chồng lên trên và ở ngoài form của nó */}
    {creating?.kind === 'author' && (
      <AuthorModal
        initialName={creating.name}
        onClose={() => setCreating(null)}
        onSuccess={handleAuthorCreated}
      />
    )}
    {creating?.kind === 'category' && (
      <CategoryModal
        initialName={creating.name}
        onClose={() => setCreating(null)}
        onSuccess={handleCategoryCreated}
      />
    )}
    </>
  );
};
