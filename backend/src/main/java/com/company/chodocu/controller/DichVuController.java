package com.company.chodocu.controller;

import com.company.chodocu.dto.dichvu.DichVuRequest;
import com.company.chodocu.dto.dichvu.DichVuResponse;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.DichVuService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dich-vu")
public class DichVuController {
    private final DichVuService service;

    public DichVuController(DichVuService service) { this.service = service; }

    @GetMapping
    public List<DichVuResponse> danhSach() {
        return service.danhSachHoatDong();
    }

    @GetMapping("/quan-tri")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public List<DichVuResponse> danhSachQuanTri() {
        return service.danhSachQuanTri();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public DichVuResponse tao(@Valid @RequestBody DichVuRequest request) {
        return service.tao(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public DichVuResponse capNhat(@PathVariable Integer id, @Valid @RequestBody DichVuRequest request) {
        return service.capNhat(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.DICH_VU_QUAN_LY + "')")
    public void ngungBan(@PathVariable Integer id) {
        service.ngungBan(id);
    }
}
