import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AUTH_EXPIRED_EVENT, TOKEN_KEY } from "../api/client";
import { chuanHoaTinNhan, tinNhanApi, type ApiTinNhan } from "../api/tinNhan";
import type { TinNhan } from "../types";
import { useAuth } from "./AuthContext";
import { useNotifications } from "./NotificationContext";

/** Sự kiện BE đẩy xuống qua SSE (event "cap-nhat"). */
export interface ChatEvent {
  loai: "KET_NOI" | "TIN_MOI" | "DA_XEM";
  idHoiThoai: number | null;
  idNguoiGui: number | null;
  soTinChuaDoc: number;
  soThongBaoChuaDoc: number;
  /** Với TIN_MOI: nội dung tin vừa gửi, để hiện ngay mà không cần gọi lại API. */
  tinNhan?: TinNhan | null;
}

interface ChatRealtimeValue {
  /** Tổng số tin nhắn chưa đọc (hiện trên chấm đỏ của biểu tượng Chat). */
  unread: number;
  /** true khi kết nối realtime đang mở; false thì các trang nên tự làm mới định kỳ. */
  connected: boolean;
  /** Đăng ký nhận sự kiện; trả về hàm hủy đăng ký. */
  subscribe: (listener: (e: ChatEvent) => void) => () => void;
  /** Đếm lại số chưa đọc từ API. */
  refresh: () => Promise<void>;
}

const ChatRealtimeContext = createContext<ChatRealtimeValue | null>(null);
const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const MAX_RETRY_MS = 30_000;
/** Khi mất kết nối realtime, vẫn đếm lại theo chu kỳ này để chấm đỏ không bị sai lâu. */
const FALLBACK_POLL_MS = 60_000;

/** Đọc luồng text/event-stream, gọi onEvent cho mỗi sự kiện có tên + dữ liệu. */
async function readSse(
  body: ReadableStream<Uint8Array>,
  onEvent: (name: string, data: string) => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      let name = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith(":")) continue; // comment / ping
        const i = line.indexOf(":");
        const field = i < 0 ? line : line.slice(0, i);
        const val = i < 0 ? "" : line.slice(i + 1).replace(/^ /, "");
        if (field === "event") name = val;
        else if (field === "data") data.push(val);
      }
      if (data.length) onEvent(name, data.join("\n"));
    }
  }
}

/**
 * Kết nối realtime cho tin nhắn (Server-Sent Events tới /api/tin-nhan/su-kien).
 * Dùng fetch thay cho EventSource để gửi được header Authorization (không đưa token lên URL).
 * Tự kết nối lại với độ trễ tăng dần khi rớt mạng / server khởi động lại.
 */
export function ChatRealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { refresh: refreshNotifications } = useNotifications();
  const userId = user?.idNguoiDung;
  const [unread, setUnread] = useState(0);
  const [connected, setConnected] = useState(false);
  const listeners = useRef(new Set<(e: ChatEvent) => void>());
  const refreshNotificationsRef = useRef(refreshNotifications);
  refreshNotificationsRef.current = refreshNotifications;
  const lastBellCount = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return setUnread(0);
    try {
      setUnread(await tinNhanApi.demChuaDoc());
    } catch {
      /* bỏ qua lỗi tạm thời */
    }
  }, [userId]);

  const subscribe = useCallback((listener: (e: ChatEvent) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    setUnread(0);
    setConnected(false);
    lastBellCount.current = null;
    if (!userId) return;

    const abort = new AbortController();
    let retryMs = 1000;
    let retryTimer: number | undefined;

    const handle = (name: string, raw: string) => {
      if (name !== "cap-nhat") return;
      let e: ChatEvent;
      try {
        const parsed = JSON.parse(raw) as Omit<ChatEvent, "tinNhan"> & { tinNhan?: ApiTinNhan | null };
        e = { ...parsed, tinNhan: parsed.tinNhan ? chuanHoaTinNhan(parsed.tinNhan) : null };
      } catch {
        return;
      }
      setUnread(e.soTinChuaDoc);
      // Gửi tin cũng tạo thông báo cho người nhận -> cập nhật luôn chuông thông báo khi số thay đổi.
      if (lastBellCount.current !== null && lastBellCount.current !== e.soThongBaoChuaDoc) {
        void refreshNotificationsRef.current();
      }
      lastBellCount.current = e.soThongBaoChuaDoc;
      listeners.current.forEach((fn) => fn(e));
    };

    const connect = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return;
      try {
        const res = await fetch(`${BASE_URL}/tin-nhan/su-kien`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
          cache: "no-store",
          signal: abort.signal,
        });
        if (res.status === 401) {
          window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
          return;
        }
        if (!res.ok || !res.body || !String(res.headers.get("content-type")).includes("text/event-stream")) {
          throw new Error(`SSE ${res.status}`);
        }
        setConnected(true);
        retryMs = 1000;
        await readSse(res.body, handle);
        throw new Error("SSE đóng");
      } catch {
        if (abort.signal.aborted) return;
        setConnected(false);
        retryTimer = window.setTimeout(() => void connect(), retryMs);
        retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
      }
    };

    void refresh();
    void connect();
    return () => {
      abort.abort();
      window.clearTimeout(retryTimer);
    };
  }, [userId, refresh]);

  // Dự phòng khi realtime không kết nối được (ví dụ proxy chặn SSE).
  useEffect(() => {
    if (!userId || connected) return;
    const t = window.setInterval(() => void refresh(), FALLBACK_POLL_MS);
    return () => window.clearInterval(t);
  }, [userId, connected, refresh]);

  const value = useMemo(
    () => ({ unread, connected, subscribe, refresh }),
    [unread, connected, subscribe, refresh],
  );
  return <ChatRealtimeContext.Provider value={value}>{children}</ChatRealtimeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChatRealtime() {
  const ctx = useContext(ChatRealtimeContext);
  if (!ctx) throw new Error("useChatRealtime phải nằm trong ChatRealtimeProvider");
  return ctx;
}
