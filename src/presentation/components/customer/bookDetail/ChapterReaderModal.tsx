'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { isAxiosError } from 'axios';
import { chapterService } from '@/src/infrastructure/api/services';
import { Spinner } from '@/src/presentation/components/common';
import {
  paginateChapterBlocks,
  parseChapterBlocks,
  type ReaderBlock,
  type ReaderTextNode,
} from '@/src/presentation/utils/customer/chapterReader';
import type { Chapter } from '@/src/shared/types';

interface ChapterReaderModalProps {
  bookId: number;
  bookTitle: string;
  chapters: Chapter[];
  chapterIndex: number;
  isChapterUnlocked: (index: number) => boolean;
  onSelectChapter: (index: number) => void;
  onBuy: () => void;
  onClose: () => void;
}

type LoadedState =
  | { status: 'ready'; raw: string }
  | { status: 'error'; message: string; locked?: boolean };
type ReaderState = { status: 'loading' } | LoadedState;

const TWO_PAGE_MEDIA_QUERY = '(min-width: 900px)';
const LEFT_TAP_RATIO = 0.35;
const RIGHT_TAP_RATIO = 0.65;

const ALIGN_CLASS: Record<string, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  justify: 'text-justify',
};

function renderInline(nodes: ReaderTextNode[]) {
  return nodes.map((node, index) => {
    const text = node.text ?? '';
    if (!text) return null;
    const marks = new Set((node.marks ?? []).map((mark) => mark.type));
    const classes = [
      marks.has('bold') ? 'font-bold' : '',
      marks.has('italic') ? 'italic' : '',
      marks.has('underline') ? 'underline' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return classes ? (
      <span key={index} className={classes}>
        {text}
      </span>
    ) : (
      <React.Fragment key={index}>{text}</React.Fragment>
    );
  });
}

const ReaderImage: React.FC<{ src?: string; caption?: string }> = ({ src, caption }) => {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="my-3 flex flex-col items-center">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={caption || 'Hình minh họa'}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-[45vh] w-auto max-w-full rounded-xl border border-slate-200 bg-white object-contain"
        />
      ) : (
        <div className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-100 px-4 py-5 text-center text-xs text-slate-500">
          Không hiển thị được ảnh.
        </div>
      )}
      {caption && <figcaption className="mt-1.5 text-center text-xs text-slate-500">{caption}</figcaption>}
    </figure>
  );
};

const ReaderPageView: React.FC<{
  blocks: ReaderBlock[];
  chapterId?: number;
  pageNumber: number;
  isEmptyChapter?: boolean;
}> = ({ blocks, chapterId, pageNumber, isEmptyChapter }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [chapterId, pageNumber]);

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto px-5 py-4 text-[15px] leading-[25px] text-slate-800 sm:px-8 sm:py-5">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'title':
            return (
              <h1 key={`t:${index}`} className="mb-4 text-xl font-bold leading-snug text-slate-900">
                {block.text}
              </h1>
            );
          case 'paragraph': {
            const align = ALIGN_CLASS[block.align ?? ''] ?? 'text-justify';
            return (
              <p key={`p:${index}`} className={`mb-3.5 whitespace-pre-wrap ${align}`}>
                {renderInline(block.content)}
              </p>
            );
          }
          case 'image':
            return (
              <ReaderImage
                key={`i:${chapterId ?? ''}:${pageNumber}:${index}:${block.src ?? ''}`}
                src={block.src}
                caption={block.caption}
              />
            );
          case 'table':
            return (
              <figure key={`tb:${index}`} className="my-3">
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    {block.headerRows > 0 && (
                      <thead className="bg-slate-100 text-slate-800">
                        {block.rows.slice(0, block.headerRows).map((row, rowIndex) => (
                          <tr key={rowIndex} className="border-b border-slate-200">
                            {row.map((cell, cellIndex) => (
                              <th key={cellIndex} className="border-r border-slate-200 px-2.5 py-1.5 font-semibold last:border-r-0">
                                {cell}
                              </th>
                            ))}
                          </tr>
                        ))}
                      </thead>
                    )}
                    <tbody>
                      {block.rows.slice(block.headerRows).map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-b border-slate-100 last:border-b-0">
                          {row.map((cell, cellIndex) => (
                            <td key={cellIndex} className="border-r border-slate-100 px-2.5 py-1.5 align-top text-slate-700 last:border-r-0">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {block.caption && <figcaption className="mt-1.5 text-center text-xs text-slate-500">{block.caption}</figcaption>}
              </figure>
            );
        }
      })}
      {isEmptyChapter && <p className="text-sm text-slate-500">Chương này chưa có nội dung để đọc.</p>}
    </div>
  );
};

/**
 * Trình đọc phân trang dùng chung chuẩn chia trang với Mobile (tổng số trang và nội dung từng trang khớp 100%).
 * Hiển thị 2 trang song song trên desktop, 1 trang trên màn nhỏ; lật trang bằng click trái/phải hoặc phím ← / →.
 */
export const ChapterReaderModal: React.FC<ChapterReaderModalProps> = ({
  bookId,
  bookTitle,
  chapters,
  chapterIndex,
  isChapterUnlocked,
  onSelectChapter,
  onBuy,
  onClose,
}) => {
  const chapter = chapters[chapterIndex];
  const chapterId = chapter?.id;
  const chapterTitle = chapter?.title || `Chương ${chapterIndex + 1}`;
  const chapterKey = `${bookId}:${chapterId ?? ''}`;

  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${chapterKey}:${reloadTick}`;
  const [result, setResult] = useState<{ key: string; state: LoadedState } | null>(null);
  const state: ReaderState = result?.key === requestKey ? result.state : { status: 'loading' };

  const [isTwoPage, setIsTwoPage] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(TWO_PAGE_MEDIA_QUERY).matches : true,
  );
  const [pageState, setPageState] = useState<{ key: string; index: number } | null>(null);
  const [pendingEdge, setPendingEdge] = useState<'start' | 'end'>('start');

  const closeRef = useRef<HTMLButtonElement>(null);
  const actionsRef = useRef({
    isReady: false,
    onClose,
    goPrev: () => {},
    goNext: () => {},
  });

  useEffect(() => {
    const query = window.matchMedia(TWO_PAGE_MEDIA_QUERY);
    const update = () => setIsTwoPage(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (chapterId == null) return;
    let cancelled = false;
    chapterService
      .getChapterContent(bookId, chapterId)
      .then((raw) => {
        if (!cancelled) setResult({ key: requestKey, state: { status: 'ready', raw } });
      })
      .catch((error) => {
        if (cancelled) return;
        const status = isAxiosError(error) ? error.response?.status : undefined;
        setResult({
          key: requestKey,
          state: {
            status: 'error',
            locked: status === 403,
            message:
              status === 403
                ? 'Mua sách để đọc chương này.'
                : status === 404
                  ? 'Không tìm thấy nội dung chương này.'
                  : 'Không tải được nội dung chương. Vui lòng thử lại.',
          },
        });
      });
    return () => {
      cancelled = true;
    };
  }, [bookId, chapterId, requestKey]);

  const rawContent = state.status === 'ready' ? state.raw : null;
  const blocks = useMemo(() => (rawContent == null ? [] : parseChapterBlocks(rawContent)), [rawContent]);
  const pages = useMemo(() => paginateChapterBlocks(blocks, chapterTitle), [blocks, chapterTitle]);

  const step = isTwoPage ? 2 : 1;
  const activePageIndex = useMemo(() => {
    const last = Math.max(0, pages.length - 1);
    if (pageState?.key === chapterKey) {
      return Math.min(Math.max(0, pageState.index), last);
    }
    return pendingEdge === 'end' ? last : 0;
  }, [chapterKey, pageState, pages.length, pendingEdge]);

  // Ở chế độ 2 trang, trang trái luôn bắt đầu ở chỉ số chẵn (0, 2, 4, ...)
  const leftIndex = isTwoPage ? activePageIndex - (activePageIndex % 2) : activePageIndex;
  const rightIndex = isTwoPage && leftIndex + 1 < pages.length ? leftIndex + 1 : null;
  const hasPrevChapter = chapterIndex > 0;
  const hasNextChapter = chapterIndex + 1 < chapters.length;
  const nextLocked = hasNextChapter && !isChapterUnlocked(chapterIndex + 1);
  const isLastView = leftIndex + step >= pages.length;

  const goPrev = () => {
    if (state.status !== 'ready') return;
    if (leftIndex > 0) {
      setPendingEdge('start');
      setPageState({ key: chapterKey, index: Math.max(0, leftIndex - step) });
      return;
    }
    if (!hasPrevChapter) return;
    if (isChapterUnlocked(chapterIndex - 1)) {
      setPendingEdge('end');
      onSelectChapter(chapterIndex - 1);
    } else {
      onBuy();
    }
  };

  const goNext = () => {
    if (state.status !== 'ready') return;
    if (leftIndex + step < pages.length) {
      setPendingEdge('start');
      setPageState({ key: chapterKey, index: leftIndex + step });
      return;
    }
    if (!hasNextChapter) return;
    if (isChapterUnlocked(chapterIndex + 1)) {
      setPendingEdge('start');
      onSelectChapter(chapterIndex + 1);
    } else {
      onBuy();
    }
  };

  useEffect(() => {
    actionsRef.current = {
      isReady: state.status === 'ready',
      onClose,
      goPrev,
      goNext,
    };
  });

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        actionsRef.current.onClose();
      } else if (event.key === 'ArrowLeft' && actionsRef.current.isReady) {
        event.preventDefault();
        actionsRef.current.goPrev();
      } else if (event.key === 'ArrowRight' && actionsRef.current.isReady) {
        event.preventDefault();
        actionsRef.current.goNext();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!chapter) return null;

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.getSelection()?.toString().trim()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = event.clientX - rect.left;
    if (relX < rect.width * LEFT_TAP_RATIO) {
      goPrev();
    } else if (relX > rect.width * RIGHT_TAP_RATIO) {
      goNext();
    }
  };

  const pageLabel =
    rightIndex !== null
      ? `Trang ${leftIndex + 1}–${rightIndex + 1} / ${pages.length}`
      : `Trang ${leftIndex + 1} / ${pages.length}`;
  const footerHint =
    isLastView && hasNextChapter
      ? nextLocked
        ? 'Click phải để mua sách'
        : 'Click phải sang chương tiếp'
      : 'Click trái / phải hoặc phím ← → để lật trang';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Đọc ${chapterTitle}`}
      className="fixed inset-0 z-[60] flex flex-col bg-slate-100"
    >
      <header className="flex flex-shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 sm:px-6">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-accent-light hover:text-accent"
          aria-label="Đóng trình đọc"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-slate-500">{bookTitle}</p>
          <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base" title={chapterTitle}>
            {chapterTitle}
          </h2>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 justify-center px-3 py-2.5 sm:px-6 sm:py-4">
        <div className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          {state.status === 'loading' && (
            <div className="flex flex-1 items-center justify-center">
              <Spinner />
            </div>
          )}

          {state.status === 'error' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <p className="text-sm text-slate-600">{state.message}</p>
              {state.locked ? (
                <button
                  type="button"
                  onClick={onBuy}
                  className="rounded-full bg-accent px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-accent-hover"
                >
                  Mua trọn bộ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setReloadTick((tick) => tick + 1)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-accent hover:text-accent"
                >
                  Thử lại
                </button>
              )}
            </div>
          )}

          {state.status === 'ready' && (
            <div
              onClick={handleStageClick}
              className={`relative grid min-h-0 flex-1 select-text ${isTwoPage ? 'grid-cols-2' : 'grid-cols-1'}`}
            >
              {isTwoPage && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-5 left-1/2 w-px -translate-x-1/2 bg-slate-200/80"
                />
              )}

              <div className="min-h-0 overflow-hidden">
                <ReaderPageView
                  blocks={pages[leftIndex] ?? []}
                  chapterId={chapterId}
                  pageNumber={leftIndex}
                  isEmptyChapter={blocks.length === 0 && leftIndex === 0}
                />
              </div>

              {isTwoPage && (
                <div className="min-h-0 overflow-hidden">
                  {rightIndex !== null ? (
                    <ReaderPageView
                      blocks={pages[rightIndex] ?? []}
                      chapterId={chapterId}
                      pageNumber={rightIndex}
                    />
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="flex flex-shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 text-xs sm:px-6">
        <span className="font-semibold text-slate-500">
          Chương {chapterIndex + 1}/{chapters.length}
        </span>
        {state.status === 'ready' && (
          <>
            <span className="hidden truncate text-[11px] text-slate-400 sm:inline">{footerHint}</span>
            <span className="font-semibold tabular-nums text-slate-700">{pageLabel}</span>
          </>
        )}
      </footer>
    </div>,
    document.body,
  );
};
