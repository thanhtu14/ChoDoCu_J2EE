package com.company.chodocu.controller;

import com.company.chodocu.dto.common.DemChuaDocResponse;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.tinnhan.GuiTinNhanRequest;
import com.company.chodocu.dto.tinnhan.HoiThoaiResponse;
import com.company.chodocu.dto.tinnhan.TinNhanResponse;
import com.company.chodocu.realtime.RealtimeService;
import com.company.chodocu.service.TinNhanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/tin-nhan")
public class TinNhanController {
    private final TinNhanService service;
    private final RealtimeService realtime;

    public TinNhanController(TinNhanService service, RealtimeService realtime) {
        this.service = service;
        this.realtime = realtime;
    }

    /** Luồng sự kiện realtime (Server-Sent Events): tin mới, tin đã xem, số chưa đọc. */
    @GetMapping(value = "/su-kien", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter suKien(@AuthenticationPrincipal String subject) {
        return realtime.dangKy(userId(subject));
    }

    /** Số tin nhắn chưa đọc (dùng khi mới tải trang hoặc khi kết nối realtime bị gián đoạn). */
    @GetMapping("/chua-doc")
    public DemChuaDocResponse chuaDoc(@AuthenticationPrincipal String subject) {
        return new DemChuaDocResponse(realtime.demTinChuaDoc(userId(subject)));
    }

    @GetMapping("/hoi-thoai")
    public List<HoiThoaiResponse> danhSachHoiThoai(@AuthenticationPrincipal String subject) {
        return service.danhSachHoiThoai(userId(subject));
    }

    @GetMapping("/hoi-thoai/{idHoiThoai}")
    public PagedResponse<TinNhanResponse> danhSachTinNhan(@AuthenticationPrincipal String subject,
                                                          @PathVariable Integer idHoiThoai,
                                                          @RequestParam(defaultValue = "1") int page,
                                                          @RequestParam(defaultValue = "50") int pageSize) {
        return service.danhSachTinNhan(userId(subject), idHoiThoai, page, pageSize);
    }

    /** Đánh dấu đã xem tin của người kia trong hội thoại (không tải lại danh sách tin). */
    @PutMapping("/hoi-thoai/{idHoiThoai}/da-xem")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void daXem(@AuthenticationPrincipal String subject, @PathVariable Integer idHoiThoai) {
        service.danhDauDaXem(userId(subject), idHoiThoai);
    }

    @PostMapping
    public TinNhanResponse gui(@AuthenticationPrincipal String subject, @Valid @RequestBody GuiTinNhanRequest request) {
        return service.gui(userId(subject), request);
    }

    private int userId(String value) {
        try { return Integer.parseInt(value); }
        catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."); }
    }
}
