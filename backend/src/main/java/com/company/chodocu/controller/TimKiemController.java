package com.company.chodocu.controller;

import com.company.chodocu.dto.timkiem.LichSuResponse;
import com.company.chodocu.dto.timkiem.PhoBienResponse;
import com.company.chodocu.service.TimKiemService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Lịch sử tìm kiếm của người dùng và từ khoá phổ biến. Việc ghi lịch sử diễn ra khi gọi GET /api/bai-dang. */
@RestController
@RequestMapping("/api/tim-kiem")
public class TimKiemController {
    private final TimKiemService service;

    public TimKiemController(TimKiemService service) { this.service = service; }

    @GetMapping("/lich-su")
    public List<LichSuResponse> lichSu(@AuthenticationPrincipal String subject,
                                       @RequestParam(defaultValue = "8") int soLuong) {
        return service.lichSu(userId(subject), soLuong);
    }

    /** Xoá một từ khoá (nếu truyền tuKhoa) hoặc toàn bộ lịch sử. */
    @DeleteMapping("/lich-su")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void xoa(@AuthenticationPrincipal String subject, @RequestParam(required = false) String tuKhoa) {
        service.xoa(userId(subject), tuKhoa);
    }

    /** Từ khoá được tìm nhiều nhất trong 30 ngày (công khai). */
    @GetMapping("/pho-bien")
    public List<PhoBienResponse> phoBien(@RequestParam(defaultValue = "8") int soLuong) {
        return service.phoBien(soLuong);
    }

    private int userId(String value) {
        try { return Integer.parseInt(value); }
        catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."); }
    }
}
