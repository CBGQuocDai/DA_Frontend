import type { ChapterChatFailure } from "@/src/domain/customer/chapterChat";
import { MAX_CHAPTER_CHAT_QUESTION_LENGTH } from "@/src/domain/customer/chapterChat";

const messages: Record<ChapterChatFailure, string> = {
  sessionExpired:
    "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục hỏi AI.",
  forbidden:
    "Bạn chưa có quyền hỏi đáp chương này. Hãy kiểm tra quyền sở hữu sách.",
  unavailable: "Sách hoặc chương hiện không khả dụng.",
  conversationMissing:
    "Không tìm thấy cuộc trò chuyện. Bạn có thể bắt đầu một cuộc trò chuyện mới.",
  contentChanged:
    "Nội dung chương đã được cập nhật. Hãy bắt đầu cuộc trò chuyện mới.",
  contentTooLong: "Chương này quá dài để hỏi đáp trong phiên bản hiện tại.",
  contentEmpty: "Chương này chưa có nội dung phù hợp để hỏi AI.",
  busy: "Một câu hỏi đang được xử lý. Hãy tải lại kết quả trước khi gửi tiếp.",
  conflict:
    "Câu hỏi chưa khớp với lượt gửi đã lưu. Hãy tải lại cuộc trò chuyện.",
  emptyAnswer: "AI chưa tạo được câu trả lời. Bạn có thể thử lại câu hỏi này.",
  providerUnavailable:
    "AI đang tạm thời không khả dụng. Bạn có thể thử lại sau.",
  invalidResponse:
    "Dữ liệu hỏi đáp chưa hợp lệ. Vui lòng tải lại cuộc trò chuyện.",
  connection:
    "Kết nối bị gián đoạn. Hãy kiểm tra kết quả để khôi phục lượt gửi.",
  invalidQuestion: `Câu hỏi cần từ 1 đến ${MAX_CHAPTER_CHAT_QUESTION_LENGTH} ký tự.`,
  unknown: "Chưa kết nối được với trợ lý AI. Vui lòng thử lại.",
};

export const chapterChatErrorMessage = (failure: ChapterChatFailure) =>
  messages[failure];
