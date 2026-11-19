package com.company.chodocu.controller;

import com.company.chodocu.dto.common.DemChuaDocResponse;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.thongbao.ThongBaoResponse;
import com.company.chodocu.service.ThongBaoService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/thong-bao")
public class ThongBaoController {
    private final ThongBaoService service;

    public ThongBaoController(ThongBaoService service) { this.service = service; }

    @GetMapping
    public PagedResponse<ThongBaoResponse> danhSach(@AuthenticationPrincipal String subject,
                                                    @RequestParam(defaultValue = "1") int page,
                                                    @RequestParam(defaultValue = "20") int pageSize) {
        return service.danhSach(userId(subject), page, pageSize);
    }

    @GetMapping("/dem-chua-doc")
    public DemChuaDocResponse demChuaDoc(@AuthenticationPrincipal String subject) {
        return new DemChuaDocResponse(service.demChuaDoc(userId(subject)));
    }

    @PutMapping("/{id}/da-doc")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void danhDauDaDoc(@AuthenticationPrincipal String subject, @PathVariable Integer id) {
        service.danhDauDaDoc(userId(subject), id);
    }

    @PutMapping("/da-doc-tat-ca")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void danhDauTatCaDaDoc(@AuthenticationPrincipal String subject) {
        service.danhDauTatCaDaDoc(userId(subject));
    }

    private int userId(String value) {
        try { return Integer.parseInt(value); }
        catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."); }
    }
}
