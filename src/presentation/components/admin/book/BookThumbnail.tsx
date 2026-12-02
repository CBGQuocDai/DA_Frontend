'use client';

import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookThumbnailProps {
  title: string;
  coverImage?: string | null;
  className?: string;
  iconClassName?: string;
}

/** Ảnh bìa sách cỡ nhỏ, hiện icon thay thế khi chưa có ảnh hoặc ảnh không tải được; dùng trong bảng và tiêu đề của admin. */
export const BookThumbnail: React.FC<BookThumbnailProps> = ({
  title,
  coverImage,
  className = 'w-10 h-14 rounded',
  iconClassName = 'w-5 h-5',
}) => {
  // Nhớ theo URL để đổi sang ảnh khác thì thử tải lại
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = coverImage && coverImage !== failedUrl;

  return (
    <div
      className={`bg-bg border border-border overflow-hidden flex-shrink-0 flex items-center justify-center ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={coverImage} alt={title} className="w-full h-full object-cover" onError={() => setFailedUrl(coverImage)} />
      ) : (
        <BookOpen className={`text-text-muted ${iconClassName}`} />
      )}
    </div>
  );
};
