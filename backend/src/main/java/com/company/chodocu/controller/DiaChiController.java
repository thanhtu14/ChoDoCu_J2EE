package com.company.chodocu.controller;

import com.company.chodocu.service.DiaChiService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dia-chi")
public class DiaChiController {
    private final DiaChiService service;

    public DiaChiController(DiaChiService service) { this.service = service; }

    @GetMapping("/thanh-pho")
    public List<Map<String, Object>> danhSachThanhPho() {
        return service.danhSachThanhPho();
    }

    @GetMapping("/thanh-pho/{idThanhPho}/phuong-xa")
    public List<Map<String, Object>> danhSachPhuongXa(@PathVariable Integer idThanhPho) {
        return service.danhSachPhuongXa(idThanhPho);
    }
}
