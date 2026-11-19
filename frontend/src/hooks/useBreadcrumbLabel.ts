import { useEffect, useSyncExternalStore } from "react";

/**
 * Tên hiển thị cho các đoạn URL động trên thanh đường dẫn (Breadcrumbs).
 * Ví dụ trang /tin-nhan/5 gọi useBreadcrumbLabel("/tin-nhan/5", "Nguyễn Văn An")
 * để thanh đường dẫn hiện "Tin nhắn / Nguyễn Văn An" thay cho id.
 */
const labels = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Đặt tên hiển thị cho `path` khi trang đang mở; tự gỡ khi rời trang. */
export function useBreadcrumbLabel(path: string, label?: string | null) {
  useEffect(() => {
    const value = label?.trim();
    if (!value) return;
    labels.set(path, value);
    emit();
    return () => {
      if (labels.get(path) === value) {
        labels.delete(path);
        emit();
      }
    };
  }, [path, label]);
}

/** Đọc tên hiển thị đã đăng ký (component sẽ render lại khi có thay đổi). */
export function useBreadcrumbLabels(): ReadonlyMap<string, string> {
  useSyncExternalStore(subscribe, () => version, () => version);
  return labels;
}
