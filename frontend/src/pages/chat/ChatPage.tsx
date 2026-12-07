import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { tinNhanApi } from "../../api/tinNhan";
import Icon from "../../components/common/Icon";
import { Empty, ErrorBox, Spinner } from "../../components/common/State";
import { useAuth } from "../../contexts/AuthContext";
import { useChatRealtime } from "../../contexts/ChatRealtimeContext";
import { useToast } from "../../contexts/ToastContext";
import { useBreadcrumbLabel } from "../../hooks/useBreadcrumbLabel";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useFetch } from "../../hooks/useFetch";
import { getErrorMessage } from "../../utils/error";
import { dayKey, formatChatTime, formatDateTime, formatDayLabel, formatTime } from "../../utils/format";
import type { TinNhan } from "../../types";

const PAGE_SIZE = 30;
/** Polling chỉ là dự phòng: khi realtime (SSE) đang kết nối thì tin mới được đẩy về ngay. */
const POLL_MS = 5000;
const LIST_POLL_MS = 15000;
const POLL_MS_REALTIME = 60000;
/** Tin liên tiếp của cùng một người trong khoảng này được gộp thành một cụm. */
const GROUP_GAP_MS = 5 * 60_000;

/** State gửi kèm khi điều hướng tới /tin-nhan/:id (ví dụ từ trang chi tiết tin) để hiện tên ngay, chưa cần chờ danh sách. */
export interface ChatNavState {
  idHoiThoai: number;
  idNguoiKia: number;
  tenNguoiKia: string;
  anhNguoiKia?: string | null;
}

const AVATAR_COLORS = ["#ff7a00", "#2f80ed", "#27ae60", "#9b51e0", "#eb5757", "#f2994a", "#219653", "#56ccf2"];

function Avatar({ name, src, size = 44 }: { name: string; src?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initial = (words[words.length - 1]?.[0] ?? "?").toUpperCase();
  const color = AVATAR_COLORS[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span
      className="chat-avatar"
      style={{ width: size, height: size, background: src && !broken ? undefined : color, fontSize: size * 0.42 }}
      aria-hidden="true"
    >
      {src && !broken ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}

function Thread({
  idHoiThoai,
  idNguoiKia,
  tenNguoiKia,
  anhNguoiKia,
  onActivity,
}: {
  idHoiThoai: number;
  idNguoiKia: number;
  tenNguoiKia: string;
  anhNguoiKia: string | null;
  /** Gọi khi vừa đọc/gửi tin để danh sách hội thoại cập nhật tin cuối và trạng thái chưa đọc. */
  onActivity: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const { subscribe, connected } = useChatRealtime();
  const [latest, setLatest] = useState<TinNhan[]>([]); // trang 1 (mới nhất), cập nhật theo polling
  const [older, setOlder] = useState<TinNhan[]>([]); // các trang cũ hơn đã tải thêm
  const [nextPage, setNextPage] = useState(2);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  /** Tin đang gửi (hiện ngay khi bấm Gửi, chưa có id từ server). */
  const [outbox, setOutbox] = useState<{ key: number; noiDung: string; ngayTao: string; failed: boolean }[]>([]);
  const outboxKey = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastIdRef = useRef(0);
  const onActivityRef = useRef(onActivity);
  onActivityRef.current = onActivity;

  const loadLatest = useCallback(async () => {
    try {
      const res = await tinNhanApi.tinNhan(idHoiThoai, 1, PAGE_SIZE);
      setLatest(res.items);
      setTotalPages(res.totalPages);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [idHoiThoai]);

  useEffect(() => {
    setLatest([]);
    setOlder([]);
    setNextPage(2);
    setLoading(true);
    lastIdRef.current = 0;
    // Mở hội thoại thì BE đánh dấu đã đọc -> làm mới danh sách để bỏ chấm "chưa đọc".
    void loadLatest().then(() => onActivityRef.current());
    inputRef.current?.focus();
  }, [idHoiThoai, loadLatest]);

  /** Thêm/cập nhật một tin vào danh sách (khử trùng theo id). */
  const upsert = useCallback((m: TinNhan) => {
    setLatest((cur) => (cur.some((x) => x.id === m.id) ? cur.map((x) => (x.id === m.id ? m : x)) : [...cur, m]));
  }, []);

  // Đang mở hội thoại mà có tin của người kia tới -> báo "đã xem" (chỉ khi tab đang hiển thị).
  const needMarkRead = useRef(false);
  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") {
      needMarkRead.current = true;
      return;
    }
    needMarkRead.current = false;
    void tinNhanApi
      .daXem(idHoiThoai)
      .then(() => onActivityRef.current())
      .catch(() => undefined);
  }, [idHoiThoai]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && needMarkRead.current) markRead();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markRead]);

  // Realtime: tin mới được đẩy kèm nội dung -> chèn thẳng vào khung chat, không gọi lại API.
  useEffect(
    () =>
      subscribe((e) => {
        if (e.idHoiThoai !== idHoiThoai || e.loai === "KET_NOI") return;
        if (e.loai === "TIN_MOI") {
          if (!e.tinNhan) return void loadLatest();
          const m = e.tinNhan;
          upsert(m);
          if (m.idNguoiGui === idNguoiKia) markRead();
          else {
            // Tin của mình về qua realtime trước phản hồi HTTP -> bỏ bản "đang gửi" tương ứng để không hiện trùng.
            setOutbox((cur) => {
              const i = cur.findIndex((x) => !x.failed && x.noiDung === m.noiDung);
              return i < 0 ? cur : [...cur.slice(0, i), ...cur.slice(i + 1)];
            });
          }
        } else if (e.loai === "DA_XEM" && e.idNguoiGui === idNguoiKia) {
          // Người kia vừa xem -> mọi tin của mình chuyển "Đã xem".
          setLatest((cur) => cur.map((m) => (m.idNguoiGui !== idNguoiKia && !m.daXem ? { ...m, daXem: true } : m)));
          setOlder((cur) => cur.map((m) => (m.idNguoiGui !== idNguoiKia && !m.daXem ? { ...m, daXem: true } : m)));
        }
      }),
    [subscribe, idHoiThoai, idNguoiKia, loadLatest, upsert, markRead],
  );

  // Dự phòng: làm mới định kỳ (thưa hơn khi realtime đang hoạt động).
  useEffect(() => {
    const t = window.setInterval(() => void loadLatest(), connected ? POLL_MS_REALTIME : POLL_MS);
    return () => window.clearInterval(t);
  }, [connected, loadLatest]);

  // Chỉ cuộn xuống đáy khi có tin mới nhất / tin đang gửi (không cuộn khi tải tin cũ).
  useEffect(() => {
    const last = Math.max(0, ...latest.map((m) => m.id));
    if (last !== lastIdRef.current) {
      lastIdRef.current = last;
      bottomRef.current?.scrollIntoView({ block: "end" });
    }
  }, [latest]);
  useEffect(() => {
    if (outbox.length) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [outbox.length]);

  // Ô nhập tự giãn theo nội dung (tối đa ~5 dòng, phần còn lại cuộn).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    el.style.overflowY = el.scrollHeight > 128 ? "auto" : "hidden";
  }, [text]);

  const loadOlder = async () => {
    setLoadingOlder(true);
    try {
      const res = await tinNhanApi.tinNhan(idHoiThoai, nextPage, PAGE_SIZE);
      setOlder((cur) => [...res.items, ...cur]);
      setNextPage((p) => p + 1);
      setTotalPages(res.totalPages);
    } catch (e) {
      toast(getErrorMessage(e), "error");
    } finally {
      setLoadingOlder(false);
    }
  };

  /** Gửi tin: hiện ngay trong khung chat (optimistic), xoá ô nhập liền, không chờ server. */
  const deliver = async (key: number, content: string) => {
    try {
      const saved = await tinNhanApi.gui(idNguoiKia, content);
      upsert(saved);
      setOutbox((cur) => cur.filter((x) => x.key !== key));
      onActivityRef.current();
    } catch (err) {
      setOutbox((cur) => cur.map((x) => (x.key === key ? { ...x, failed: true } : x)));
      toast(getErrorMessage(err, "Chưa gửi được tin nhắn."), "error");
    }
  };

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content) return;
    const key = ++outboxKey.current;
    setOutbox((cur) => [...cur, { key, noiDung: content, ngayTao: new Date().toISOString(), failed: false }]);
    setText("");
    inputRef.current?.focus();
    void deliver(key, content);
  };

  const retry = (key: number) => {
    const item = outbox.find((x) => x.key === key);
    if (!item) return;
    setOutbox((cur) => cur.map((x) => (x.key === key ? { ...x, failed: false } : x)));
    void deliver(key, item.noiDung);
  };

  // Enter = gửi, Shift+Enter = xuống dòng. Bỏ qua khi bộ gõ tiếng Việt (Telex/VNI) đang ghép chữ.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  // Gộp và khử trùng theo id phòng khi tin mới đẩy tin cũ sang trang 2.
  const merged = useMemo(
    () => Array.from(new Map([...older, ...latest].map((m) => [m.id, m])).values()).sort((a, b) => a.id - b.id),
    [older, latest],
  );
  const myId = user?.idNguoiDung;
  const lastMine = [...merged].reverse().find((m) => m.idNguoiGui === myId);

  return (
    <section
      className="chat-thread"
      aria-label={`Trò chuyện với ${tenNguoiKia}`}
    >
      <header className="chat-head">
        <Link
          to="/tin-nhan"
          className="icon-btn chat-back"
          aria-label="Quay lại danh sách"
        >
          <Icon
            name="left"
            size={18}
          />
        </Link>
        <Avatar
          name={tenNguoiKia}
          src={anhNguoiKia}
          size={40}
        />
        <div className="chat-head-text">
          <strong>{tenNguoiKia}</strong>
          <span>Trò chuyện trên Chợ Đồ Cũ</span>
        </div>
      </header>
      <div
        className="chat-body"
        role="log"
        aria-live="polite"
      >
        {loading ? (
          <Spinner />
        ) : error && merged.length === 0 ? (
          <ErrorBox
            message={error}
            onRetry={() => void loadLatest()}
          />
        ) : merged.length === 0 && outbox.length === 0 ? (
          <div className="chat-thread-empty">
            <Avatar
              name={tenNguoiKia}
              src={anhNguoiKia}
              size={64}
            />
            <strong>{tenNguoiKia}</strong>
            <p>Hãy gửi lời chào để bắt đầu cuộc trò chuyện.</p>
          </div>
        ) : (
          <>
            {nextPage <= totalPages && (
              <button
                type="button"
                className="btn btn-ghost btn-sm chat-older"
                onClick={() => void loadOlder()}
                disabled={loadingOlder}
              >
                {loadingOlder ? "Đang tải…" : "Xem tin cũ hơn"}
              </button>
            )}
            {merged.map((m, i) => {
              const prev = merged[i - 1];
              const next = merged[i + 1];
              const mine = m.idNguoiGui === myId;
              const newDay = !prev || dayKey(prev.ngayTao) !== dayKey(m.ngayTao);
              const t = new Date(m.ngayTao).getTime();
              const joinPrev =
                !newDay && prev?.idNguoiGui === m.idNguoiGui && t - new Date(prev.ngayTao).getTime() < GROUP_GAP_MS;
              const joinNext =
                next !== undefined &&
                next.idNguoiGui === m.idNguoiGui &&
                dayKey(next.ngayTao) === dayKey(m.ngayTao) &&
                new Date(next.ngayTao).getTime() - t < GROUP_GAP_MS;
              return (
                <div
                  key={m.id}
                  className="chat-row-wrap"
                >
                  {newDay && (
                    <div
                      className="chat-day"
                      role="separator"
                    >
                      <span>{formatDayLabel(m.ngayTao)}</span>
                    </div>
                  )}
                  <div className={`chat-row ${mine ? "mine" : ""} ${joinPrev ? "is-joined" : ""}`}>
                    {!mine &&
                      (joinNext ? (
                        <span className="chat-avatar-spacer" />
                      ) : (
                        <Avatar
                          name={tenNguoiKia}
                          src={anhNguoiKia}
                          size={28}
                        />
                      ))}
                    <div className={`bubble ${mine ? "mine" : ""}`}>
                      <p>{m.noiDung}</p>
                      {!joinNext && (
                        <time
                          dateTime={m.ngayTao}
                          title={formatDateTime(m.ngayTao)}
                        >
                          {formatTime(m.ngayTao)}
                        </time>
                      )}
                    </div>
                  </div>
                  {lastMine?.id === m.id && outbox.length === 0 && (
                    <div className="chat-status">{m.daXem ? "Đã xem" : "Đã gửi"}</div>
                  )}
                </div>
              );
            })}
            {outbox.map((o, i) => (
              <div
                key={`out-${o.key}`}
                className="chat-row-wrap"
              >
                <div className={`chat-row mine ${i > 0 || lastMine?.id === merged[merged.length - 1]?.id ? "is-joined" : ""}`}>
                  <div className={`bubble mine ${o.failed ? "is-failed" : "is-pending"}`}>
                    <p>{o.noiDung}</p>
                  </div>
                </div>
                {o.failed ? (
                  <div className="chat-status">
                    Gửi thất bại ·{" "}
                    <button
                      type="button"
                      className="chat-retry"
                      onClick={() => retry(o.key)}
                    >
                      Thử lại
                    </button>
                  </div>
                ) : (
                  i === outbox.length - 1 && <div className="chat-status">Đang gửi…</div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>
      <form
        className="chat-form"
        onSubmit={send}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={`Nhắn tin cho ${tenNguoiKia}…`}
          aria-label={`Tin nhắn gửi ${tenNguoiKia}`}
        />
        <button
          className="btn"
          disabled={!text.trim()}
          aria-label="Gửi tin nhắn"
        >
          <Icon
            name="send"
            size={16}
          />
          <span className="hide-sm">Gửi</span>
        </button>
      </form>
    </section>
  );
}

export default function ChatPage() {
  const { idHoiThoai } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { subscribe, connected } = useChatRealtime();
  const activeId = idHoiThoai ? Number(idHoiThoai) : undefined;
  const { data, loading, error, reload } = useFetch(() => tinNhanApi.hoiThoai(), [activeId]);
  const [query, setQuery] = useState("");

  // Gộp nhiều lần làm mới liên tiếp (sự kiện realtime, vừa gửi, vừa xem) thành một request.
  const reloadTimer = useRef<number | undefined>(undefined);
  const reloadSoon = useCallback(() => {
    window.clearTimeout(reloadTimer.current);
    reloadTimer.current = window.setTimeout(reload, 250);
  }, [reload]);
  useEffect(() => () => window.clearTimeout(reloadTimer.current), []);

  // Realtime: có tin mới hoặc tin được xem ở bất kỳ hội thoại nào -> cập nhật danh sách.
  useEffect(() => subscribe((e) => e.loai !== "KET_NOI" && reloadSoon()), [subscribe, reloadSoon]);

  // Dự phòng khi mất realtime: làm mới danh sách định kỳ.
  useEffect(() => {
    const t = window.setInterval(reload, connected ? POLL_MS_REALTIME : LIST_POLL_MS);
    return () => window.clearInterval(t);
  }, [connected, reload]);

  const list = data ?? [];
  const active = list.find((h) => h.id === activeId);
  const navState = location.state as ChatNavState | null;
  const pending = !active && navState && navState.idHoiThoai === activeId ? navState : null;
  const activeName = active?.tenNguoiDungKia ?? pending?.tenNguoiKia;

  useDocumentTitle(activeName ? `Tin nhắn với ${activeName}` : "Tin nhắn");
  useBreadcrumbLabel(`/tin-nhan/${activeId ?? ""}`, activeId ? activeName : null);

  const q = query.trim().toLocaleLowerCase("vi");
  const shown = q ? list.filter((h) => h.tenNguoiDungKia.toLocaleLowerCase("vi").includes(q)) : list;
  const unreadCount = list.filter(
    (h) => h.idNguoiGuiCuoi !== null && h.idNguoiGuiCuoi !== user?.idNguoiDung && !h.daXemCuoi && h.id !== activeId,
  ).length;

  return (
    <>
      <div className="page-head">
        <h1>Tin nhắn</h1>
        {unreadCount > 0 && <span className="chat-unread-total">{unreadCount} cuộc trò chuyện chưa đọc</span>}
      </div>
      <div className={`chat ${activeId ? "has-thread" : ""}`}>
        <nav
          className="chat-list"
          aria-label="Danh sách cuộc trò chuyện"
        >
          {list.length > 0 && (
            <div className="chat-search">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên…"
                aria-label="Tìm cuộc trò chuyện theo tên"
              />
            </div>
          )}
          {loading && !data ? (
            <Spinner />
          ) : error && !data ? (
            <ErrorBox
              message={error}
              onRetry={reload}
            />
          ) : list.length === 0 ? (
            <Empty title="Chưa có cuộc trò chuyện">
              Mở một tin đăng và bấm “Nhắn cho người bán” để bắt đầu.
            </Empty>
          ) : shown.length === 0 ? (
            <p className="chat-list-empty">Không có ai tên “{query.trim()}”.</p>
          ) : (
            shown.map((h) => {
              const mine = h.idNguoiGuiCuoi !== null && h.idNguoiGuiCuoi === user?.idNguoiDung;
              const unread = h.idNguoiGuiCuoi !== null && !mine && !h.daXemCuoi && h.id !== activeId;
              const isActive = h.id === activeId;
              return (
                <Link
                  key={h.id}
                  to={`/tin-nhan/${h.id}`}
                  className={`chat-item ${isActive ? "is-active" : ""} ${unread ? "is-unread" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Avatar
                    name={h.tenNguoiDungKia}
                    src={h.anhNguoiDungKia}
                  />
                  <div className="chat-item-main">
                    <div className="chat-item-top">
                      <strong>{h.tenNguoiDungKia}</strong>
                      {h.thoiGianCuoi && (
                        <time
                          dateTime={h.thoiGianCuoi}
                          title={formatDateTime(h.thoiGianCuoi)}
                        >
                          {formatChatTime(h.thoiGianCuoi)}
                        </time>
                      )}
                    </div>
                    <p>
                      {h.tinNhanCuoi ? (
                        <>
                          {mine && <span className="chat-item-you">Bạn: </span>}
                          {h.tinNhanCuoi}
                        </>
                      ) : (
                        <em>Chưa có tin nhắn</em>
                      )}
                    </p>
                  </div>
                  {unread && (
                    <span
                      className="chat-unread-dot"
                      aria-label="Chưa đọc"
                    />
                  )}
                </Link>
              );
            })
          )}
        </nav>
        {activeId && (active || pending) ? (
          <Thread
            key={activeId}
            idHoiThoai={activeId}
            idNguoiKia={active?.idNguoiDungKia ?? pending!.idNguoiKia}
            tenNguoiKia={active?.tenNguoiDungKia ?? pending!.tenNguoiKia}
            anhNguoiKia={active?.anhNguoiDungKia ?? pending?.anhNguoiKia ?? null}
            onActivity={reloadSoon}
          />
        ) : activeId && loading && !data ? (
          <div className="chat-empty">
            <Spinner />
          </div>
        ) : activeId ? (
          <div className="chat-empty">
            <div>
              <p>Không tìm thấy cuộc trò chuyện này.</p>
              <Link
                to="/tin-nhan"
                className="btn btn-ghost btn-sm"
              >
                Về danh sách tin nhắn
              </Link>
            </div>
          </div>
        ) : (
          <div className="chat-empty">
            <div>
              <Icon
                name="send"
                size={32}
              />
              <p>Chọn một cuộc trò chuyện để xem tin nhắn.</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
