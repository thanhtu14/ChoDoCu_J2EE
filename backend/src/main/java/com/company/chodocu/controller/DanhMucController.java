package com.company.chodocu.controller;

import com.company.chodocu.dto.danhmuc.CapNhatDanhMucRequest;
import com.company.chodocu.dto.danhmuc.DanhMucDto;
import com.company.chodocu.dto.danhmuc.TaoDanhMucRequest;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.DanhMucService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/danh-muc")
public class DanhMucController {
    private final DanhMucService service;

    private final com.company.chodocu.service.ThuocTinhService thuocTinhs;

    public DanhMucController(DanhMucService service, com.company.chodocu.service.ThuocTinhService thuocTinhs) {
        this.service = service;
        this.thuocTinhs = thuocTinhs;
    }

    /** Thuộc tính sản phẩm của danh mục (gồm thuộc tính chung và của danh mục cha) cho form đăng tin. */
    @GetMapping("/{id}/thuoc-tinh")
    public List<com.company.chodocu.dto.danhmuc.ThuocTinhDto> thuocTinh(@PathVariable Integer id) {
        return thuocTinhs.dtoTheoDanhMuc(id);
    }

    @GetMapping
    public List<DanhMucDto> getCay() {
        return service.getCay();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('" + AppPermissions.DANH_MUC_QUAN_LY + "')")
    public DanhMucDto tao(@Valid @RequestBody TaoDanhMucRequest request) {
        return service.tao(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('" + AppPermissions.DANH_MUC_QUAN_LY + "')")
    public DanhMucDto capNhat(@PathVariable Integer id, @Valid @RequestBody CapNhatDanhMucRequest request) {
        return service.capNhat(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.DANH_MUC_QUAN_LY + "')")
    public void xoa(@PathVariable Integer id) {
        service.xoa(id);
    }
}
