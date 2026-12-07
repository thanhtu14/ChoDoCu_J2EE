package com.company.chodocu.realtime;

import com.company.chodocu.repository.ThongBaoRepository;
import com.company.chodocu.repository.TinNhanRepository;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Đẩy sự kiện realtime xuống trình duyệt qua Server-Sent Events (SSE).
 * Mỗi người dùng có thể mở nhiều tab -> nhiều kết nối; sự kiện gửi tới tất cả.
 * Lưu ý: danh sách kết nối nằm trong bộ nhớ của 1 tiến trình; chạy nhiều instance cần thêm message broker.
 */
@Service
public class RealtimeService {
    public static final String SU_KIEN = "cap-nhat";
    private static final Logger log = LoggerFactory.getLogger(RealtimeService.class);
    /** Kết nối tự đóng sau thời gian này; trình duyệt sẽ tự kết nối lại. */
    private static final long TIMEOUT_MS = Duration.ofMinutes(30).toMillis();
    /** Gửi "ping" định kỳ để proxy không cắt kết nối im lặng và để phát hiện kết nối chết. */
    private static final long HEARTBEAT_SECONDS = 25;

    private final Map<Integer, Set<SseEmitter>> emitters = new ConcurrentHashMap<>();
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "sse-heartbeat");
        t.setDaemon(true);
        return t;
    });
    private final TinNhanRepository tinNhans;
    private final ThongBaoRepository thongBaos;

    public RealtimeService(TinNhanRepository tinNhans, ThongBaoRepository thongBaos) {
        this.tinNhans = tinNhans;
        this.thongBaos = thongBaos;
        heartbeat.scheduleAtFixedRate(this::ping, HEARTBEAT_SECONDS, HEARTBEAT_SECONDS, TimeUnit.SECONDS);
    }

    /** Mở kết nối SSE cho người dùng và gửi ngay số đếm hiện tại. */
    public SseEmitter dangKy(Integer userId) {
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        emitters.computeIfAbsent(userId, k -> ConcurrentHashMap.newKeySet()).add(emitter);
        Runnable remove = () -> go(userId, emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(e -> remove.run());
        gui(userId, emitter, payload("KET_NOI", null, null, userId));
        return emitter;
    }

    public long demTinChuaDoc(Integer userId) {
        return tinNhans.countUnread(userId);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onSuKien(SuKienTinNhan e) {
        // Cả hai phía đều nhận sự kiện kèm số đếm của riêng mình:
        //  - TIN_MOI: người nhận tăng số chưa đọc; người gửi (các tab khác) cập nhật khung chat.
        //  - DA_XEM : người đọc giảm số chưa đọc; người gửi thấy "Đã xem".
        // TIN_MOI kèm luôn nội dung tin để client hiện ngay, không phải gọi lại API.
        Map<String, Object> guiDi = payload(e.loai().name(), e.idHoiThoai(), e.idNguoiGui(), e.idNguoiGui());
        guiDi.put("tinNhan", e.tinNhan());
        guiTatCa(e.idNguoiGui(), guiDi);
        Map<String, Object> nhan = payload(e.loai().name(), e.idHoiThoai(), e.idNguoiGui(), e.idNguoiNhan());
        nhan.put("tinNhan", e.tinNhan());
        guiTatCa(e.idNguoiNhan(), nhan);
    }

    private Map<String, Object> payload(String loai, Integer idHoiThoai, Integer idNguoiGui, Integer userId) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("loai", loai);
        data.put("idHoiThoai", idHoiThoai);
        data.put("idNguoiGui", idNguoiGui);
        data.put("soTinChuaDoc", tinNhans.countUnread(userId));
        data.put("soThongBaoChuaDoc", thongBaos.countByIdNguoiDung_IdAndTrangThai(userId, "ChuaDoc"));
        return data;
    }

    private void guiTatCa(Integer userId, Map<String, Object> data) {
        Set<SseEmitter> set = emitters.get(userId);
        if (set == null) return;
        for (SseEmitter emitter : set) gui(userId, emitter, data);
    }

    private void gui(Integer userId, SseEmitter emitter, Map<String, Object> data) {
        try {
            emitter.send(SseEmitter.event().name(SU_KIEN).data(data, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException ex) {
            go(userId, emitter);
        }
    }

    private void ping() {
        emitters.forEach((userId, set) -> {
            for (SseEmitter emitter : set) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException ex) {
                    go(userId, emitter);
                }
            }
        });
    }

    private void go(Integer userId, SseEmitter emitter) {
        emitters.computeIfPresent(userId, (k, set) -> {
            set.remove(emitter);
            return set.isEmpty() ? null : set;
        });
    }

    @PreDestroy
    void dong() {
        heartbeat.shutdownNow();
        emitters.values().forEach(set -> set.forEach(e -> {
            try { e.complete(); } catch (RuntimeException ex) { log.debug("Đóng SSE lỗi", ex); }
        }));
        emitters.clear();
    }
}
