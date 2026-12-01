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
  contentInvalid: "Nội dung chương hiện chưa hợp lệ để hỏi AI.",
  contentTooLong: "Chương này quá dài để hỏi đáp trong phiên bản hiện tại.",
  contentEmpty: "Chương này chưa có nội dung phù hợp để hỏi AI.",
  emptyAnswer: "AI chưa tạo được câu trả lời. Bạn có thể thử gửi lại.",
  providerUnavailable:
    "AI đang tạm thời không khả dụng. Bạn có thể thử lại sau.",
  invalidResponse:
    "Dữ liệu hỏi đáp chưa hợp lệ. Vui lòng tải lại cuộc trò chuyện.",
  connection: "Kết nối bị gián đoạn. Vui lòng thử gửi lại.",
  invalidQuestion: `Câu hỏi cần từ 1 đến ${MAX_CHAPTER_CHAT_QUESTION_LENGTH} ký tự.`,
  unknown: "Chưa kết nối được với trợ lý AI. Vui lòng thử lại.",
};

export const chapterChatErrorMessage = (failure: ChapterChatFailure) =>
  messages[failure];
