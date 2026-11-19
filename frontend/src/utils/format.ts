const vnd = new Intl.NumberFormat("vi-VN");

export const formatPrice = (n: number) => (n === 0 ? "Miễn phí" : `${vnd.format(n)} đ`);

export function formatDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
}

/** "5 phút trước", "2 ngày trước"... */
export function timeAgo(value?: string | null): string {
  if (!value) return "";
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return "Vừa xong";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return formatDate(value);
}

function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dayDiff(d: Date, now = new Date()): number {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((b - a) / 86_400_000);
}

/** Giờ:phút, ví dụ "14:05". */
export function formatTime(value?: string | null): string {
  const d = toDate(value);
  return d ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
}

/** Thời gian gọn cho danh sách hội thoại: "14:05" (hôm nay), "Hôm qua", "T2" (trong tuần), "12/11" hoặc "12/11/2025". */
export function formatChatTime(value?: string | null): string {
  const d = toDate(value);
  if (!d) return "";
  const diff = dayDiff(d);
  if (diff <= 0) return formatTime(value);
  if (diff === 1) return "Hôm qua";
  if (diff < 7) return ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()];
  return d.toLocaleDateString("vi-VN", d.getFullYear() === new Date().getFullYear()
    ? { day: "2-digit", month: "2-digit" }
    : { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Nhãn phân cách ngày trong khung chat: "Hôm nay", "Hôm qua", "Thứ Hai, 10/11/2026". */
export function formatDayLabel(value?: string | null): string {
  const d = toDate(value);
  if (!d) return "";
  const diff = dayDiff(d);
  if (diff <= 0) return "Hôm nay";
  if (diff === 1) return "Hôm qua";
  const thu = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"][d.getDay()];
  return `${thu}, ${formatDate(value)}`;
}

/** Khóa ngày (yyyy-mm-dd theo giờ máy) để nhóm tin nhắn. */
export function dayKey(value?: string | null): string {
  const d = toDate(value);
  return d ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : "";
}

export const TRANG_THAI_BAI_DANG: Record<string, string> = {
  ChoDuyet: "Chờ duyệt",
  DaDuyet: "Đã duyệt",
  TuChoi: "Từ chối",
  DaAn: "Đã ẩn",
};
