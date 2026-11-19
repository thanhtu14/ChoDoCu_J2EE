package com.company.chodocu.controller;

import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.dto.yeuthich.ToggleResponse;
import com.company.chodocu.dto.yeuthich.YeuThichResponse;
import com.company.chodocu.service.YeuThichService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/yeu-thich")
public class YeuThichController {
    private final YeuThichService service;

    public YeuThichController(YeuThichService service) { this.service = service; }

    @PostMapping("/{idBaiDang}")
    public ToggleResponse toggle(@AuthenticationPrincipal String subject, @PathVariable Integer idBaiDang) {
        return service.toggle(userId(subject), idBaiDang);
    }

    @GetMapping
    public PagedResponse<YeuThichResponse> danhSach(@AuthenticationPrincipal String subject,
                                                    @RequestParam(defaultValue = "1") int page,
                                                    @RequestParam(defaultValue = "20") int pageSize) {
        return service.danhSach(userId(subject), page, pageSize);
    }

    private int userId(String value) {
        try { return Integer.parseInt(value); }
        catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."); }
    }
}
