package com.company.chodocu.controller;

import com.company.chodocu.dto.banner.BannerResponse;
import com.company.chodocu.dto.banner.TaoBannerRequest;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/banner")
public class BannerController {
    private final BannerService service;

    public BannerController(BannerService service) { this.service = service; }

    @GetMapping
    public List<BannerResponse> danhSach(@RequestParam(required = false) String viTri) {
        return service.danhSach(viTri);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public BannerResponse tao(@Valid @RequestBody TaoBannerRequest request) {
        return service.tao(request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public void xoa(@PathVariable Integer id) {
        service.xoa(id);
    }
}
