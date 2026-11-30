package com.company.chodocu.controller;

import com.company.chodocu.dto.baocao.BaoCaoResponse;
import com.company.chodocu.dto.baocao.TaoBaoCaoRequest;
import com.company.chodocu.dto.common.PagedResponse;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.BaoCaoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bao-cao")
public class BaoCaoController {
    private final BaoCaoService service;

    public BaoCaoController(BaoCaoService service) { this.service = service; }

    /** Tổng số báo cáo, số đang chờ và báo cáo mới nhất cho thẻ kiểm duyệt Dashboard Admin. */
    @GetMapping("/quan-tri/dashboard")
    @PreAuthorize("hasAuthority('" + AppPermissions.BAO_CAO_XU_LY + "')")
    public Object dashboardQuanTri(@RequestParam(defaultValue="4") int limit){return service.dashboardQuanTri(limit);}

    @PostMapping
    public BaoCaoResponse tao(@AuthenticationPrincipal String subject, @Valid @RequestBody TaoBaoCaoRequest request) {
        return service.tao(userId(subject), request);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('" + AppPermissions.BAO_CAO_XU_LY + "')")
    public PagedResponse<BaoCaoResponse> danhSach(@RequestParam(required = false) String trangThai,
                                                  @RequestParam(defaultValue = "1") int page,
                                                  @RequestParam(defaultValue = "20") int pageSize) {
        return service.danhSach(trangThai, page, pageSize);
    }

    @PutMapping("/{id}/xu-ly")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.BAO_CAO_XU_LY + "')")
    public void xuLy(@PathVariable Integer id, @RequestParam String trangThaiMoi) {
        service.xuLy(id, trangThaiMoi);
    }

    private int userId(String value) {
        try { return Integer.parseInt(value); }
        catch (RuntimeException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ."); }
    }
}
