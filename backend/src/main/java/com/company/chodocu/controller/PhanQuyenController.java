package com.company.chodocu.controller;
import com.company.chodocu.dto.phanquyen.CapNhatQuyenRequest;
import com.company.chodocu.dto.phanquyen.*;
import com.company.chodocu.service.PhanQuyenService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/phan-quyen") @PreAuthorize("hasAuthority('" + com.company.chodocu.security.AppPermissions.PHAN_QUYEN_QUAN_LY + "')")
public class PhanQuyenController {
    private final PhanQuyenService service;
    public PhanQuyenController(PhanQuyenService service){this.service=service;}
    @GetMapping("/vai-tro") public List<VaiTroResponse> danhSachVaiTro(){return service.danhSach();}
    @PostMapping("/vai-tro") @ResponseStatus(HttpStatus.CREATED)
    public VaiTroResponse taoVaiTro(@Valid @RequestBody TaoVaiTroRequest request){return service.taoVaiTro(request);}
    @PutMapping("/vai-tro/{id}")
    public VaiTroResponse capNhatVaiTro(@PathVariable Integer id,@Valid @RequestBody CapNhatVaiTroRequest request){return service.capNhatVaiTro(id,request);}
    @DeleteMapping("/vai-tro/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void xoaVaiTro(@PathVariable Integer id){service.xoaVaiTro(id);}
    @GetMapping("/quyen") public List<QuyenResponse> danhSachQuyen(){return service.danhSachChucNang();}
    @GetMapping("/nguoi-dung/{id}") public PhanQuyenNguoiDungResponse phanQuyenNguoiDung(@PathVariable Integer id){return service.phanQuyenNguoiDung(id);}
    @PutMapping("/nguoi-dung/{id}") public PhanQuyenNguoiDungResponse capNhatNguoiDung(@PathVariable Integer id,@Valid @RequestBody CapNhatVaiTroNguoiDungRequest request){return service.capNhatVaiTroNguoiDung(id,request);}
    @PutMapping("/vai-tro/{maVaiTro}/chuc-nang") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void capNhat(@PathVariable String maVaiTro,@Valid @RequestBody CapNhatQuyenRequest request){service.capNhat(maVaiTro,request.maChucNangs());}
}
