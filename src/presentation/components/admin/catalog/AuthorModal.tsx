'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FileDropzone, Modal, toast } from '@/src/presentation/components/common';
import { authorService, uploadService } from '@/src/infrastructure/api/services';
import type { Author } from '@/src/shared/types';
import { getApiErrorMessage, resolveMediaUrl, shrinkImage } from '@/src/shared/utils';
import { CATALOG_LIMITS, CatalogField, CatalogFormFooter, inputClass } from './catalogForm';

const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';
const AVATAR_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

interface AuthorModalProps {
  /** Tác giả cần sửa; bỏ trống để tạo mới. Modal được mount lại mỗi lần mở. */
  author?: Author | null;
  /** Điền sẵn tên khi tạo mới, vd: chữ đã gõ ở ô tìm tác giả của form sách */
  initialName?: string;
  onClose: () => void;
  onSuccess: (saved: Author) => void;
}

const validateAvatar = (file: File | null) => {
  if (!file) return undefined;
  if (!AVATAR_EXTENSIONS.test(file.name)) return 'Ảnh phải là định dạng JPG, PNG hoặc WebP';
  if (file.size > CATALOG_LIMITS.avatarBytes) return 'Ảnh không được lớn hơn 5 MB';
  return undefined;
};

export const AuthorModal: React.FC<AuthorModalProps> = ({ author, initialName = '', onClose, onSuccess }) => {
  const isEdit = Boolean(author);
  const [fullName, setFullName] = useState(author?.fullName ?? initialName);
  const [bio, setBio] = useState(author?.bio ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const fileUrl = useMemo(() => (avatarFile ? URL.createObjectURL(avatarFile) : null), [avatarFile]);
  useEffect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  const currentAvatar = author?.avatar ?? null;
  const previewUrl = fileUrl ?? (currentAvatar ? resolveMediaUrl(currentAvatar.url) : null);

  const nameError = !fullName.trim() ? 'Nhập tên tác giả' : undefined;
  const bioError = !bio.trim() ? 'Nhập tiểu sử tác giả' : undefined;
  // File không hợp lệ thì báo ngay; thiếu file thì chỉ báo sau lần submit đầu tiên
  const fileError = validateAvatar(avatarFile);
  const missingAvatarError = !avatarFile && !currentAvatar ? 'Chọn ảnh tác giả' : undefined;
  const avatarError = fileError ?? (submitAttempted ? missingAvatarError : undefined);
  const shownNameError = submitAttempted ? nameError : undefined;
  const shownBioError = submitAttempted ? bioError : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Không để form sách bên dưới submit theo khi modal này đang nằm chồng lên
    e.stopPropagation();
    if (isSubmitting) return;
    setSubmitAttempted(true);
    setServerError(null);
    if (nameError || bioError || fileError || missingAvatarError) return;

    setIsSubmitting(true);
    try {
      // Ảnh mới được thu nhỏ rồi đưa thẳng lên cloud storage; tác giả chỉ lưu đường dẫn
      const avatar = avatarFile
        ? await uploadService.uploadFile(await shrinkImage(avatarFile), 'IMAGE')
        : currentAvatar?.path ?? '';
      const payload = { fullName: fullName.trim(), bio: bio.trim(), avatar };
      const saved = author
        ? await authorService.updateAuthor(author.id, payload)
        : await authorService.createAuthor(payload);
      toast.success(`Đã ${isEdit ? 'cập nhật' : 'thêm'} tác giả “${payload.fullName}”`);
      onSuccess(saved);
      onClose();
    } catch (error) {
      console.error('Error saving author:', error);
      setServerError(
        getApiErrorMessage(error, isEdit ? 'Không lưu được tác giả, thử lại sau' : 'Không tạo được tác giả, thử lại sau'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Sửa tác giả' : 'Thêm tác giả'} onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[10rem_1fr]">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-text-primary">
              Ảnh<span className="text-error">*</span>
            </span>
            <FileDropzone
              id="author-avatar"
              accept={AVATAR_ACCEPT}
              file={avatarFile}
              onChange={(file) => {
                setServerError(null);
                setAvatarFile(file);
              }}
              previewUrl={previewUrl}
              prompt="Chọn ảnh"
              hint="Tối đa 5 MB"
              hasError={Boolean(avatarError)}
              disabled={isSubmitting}
              className="aspect-square w-40"
            />
            {avatarError && (
              <p role="alert" className="mt-1.5 text-xs text-error">
                {avatarError}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <CatalogField id="author-name" label="Tên tác giả" required error={shownNameError}>
              <input
                id="author-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setServerError(null);
                  setFullName(e.target.value);
                }}
                maxLength={CATALOG_LIMITS.name}
                aria-invalid={Boolean(shownNameError)}
                aria-describedby={shownNameError ? 'author-name-error' : undefined}
                disabled={isSubmitting}
                className={inputClass(Boolean(shownNameError))}
                placeholder="VD: Nguyễn Nhật Ánh"
                autoFocus
              />
            </CatalogField>

            <CatalogField
              id="author-bio"
              label="Tiểu sử"
              required
              error={shownBioError}
              hint={`${bio.length} ký tự`}
            >
              <textarea
                id="author-bio"
                value={bio}
                onChange={(e) => {
                  setServerError(null);
                  setBio(e.target.value);
                }}
                rows={10}
                aria-invalid={Boolean(shownBioError)}
                aria-describedby={shownBioError ? 'author-bio-error' : undefined}
                disabled={isSubmitting}
                className={`${inputClass(Boolean(shownBioError))} min-h-40 resize-y leading-relaxed`}
                placeholder="Giới thiệu tác giả: tiểu sử, tác phẩm tiêu biểu, giải thưởng..."
              />
            </CatalogField>
          </div>
        </div>

        <CatalogFormFooter
          serverError={serverError}
          isSubmitting={isSubmitting}
          isEdit={isEdit}
          createLabel="Thêm tác giả"
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
};
