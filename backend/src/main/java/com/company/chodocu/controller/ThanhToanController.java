package com.company.chodocu.controller;

import com.company.chodocu.dto.thanhtoan.TaoThanhToanRequest;
import com.company.chodocu.dto.thanhtoan.ThanhToanResponse;
import com.company.chodocu.service.ThanhToanService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.time.LocalDate;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/thanh-toan")
public class ThanhToanController {
    private static final Logger log = LoggerFactory.getLogger(ThanhToanController.class);
    private final ThanhToanService service;

    public ThanhToanController(ThanhToanService service) {
        this.service = service;
    }

    /**
     * KPI doanh thu và giao dịch thành công trong khoảng ngày, chỉ dành cho
     * Dashboard Admin.
     */
    @GetMapping("/quan-tri/dashboard")
    @PreAuthorize("hasRole('Admin') or hasRole('Moderator')")
    public Object dashboardQuanTri(@RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return service.dashboardQuanTri(from, to);
    }

    @PostMapping("/mua-dich-vu")
    public ThanhToanResponse tao(@AuthenticationPrincipal String subject,
            @Valid @RequestBody TaoThanhToanRequest request,
            HttpServletRequest httpRequest) {
        return service.tao(userId(subject), request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/{id}/tiep-tuc")
    public ThanhToanResponse tiepTuc(@AuthenticationPrincipal String subject, @PathVariable Integer id,
            HttpServletRequest httpRequest) {
        return service.tiepTuc(userId(subject), id, httpRequest.getRemoteAddr());
    }

    @PostMapping("/{id}/bat-dau-tiep-tuc")
    public ThanhToanResponse batDauCuaSoTiepTuc(@AuthenticationPrincipal String subject, @PathVariable Integer id) {
        return service.batDauCuaSoTiepTuc(userId(subject), id);
    }

    @GetMapping("/{id}/trang-thai")
    public ThanhToanResponse trangThai(@AuthenticationPrincipal String subject, @PathVariable Integer id) {
        return service.trangThai(userId(subject), id);
    }

    @GetMapping("/dang-cho")
    public List<ThanhToanResponse> dangCho(@AuthenticationPrincipal String subject) {
        return service.dangCho(userId(subject));
    }

    @GetMapping("/lich-su")
    public List<ThanhToanResponse> lichSu(@AuthenticationPrincipal String subject) {
        return service.lichSu(userId(subject));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void huy(@AuthenticationPrincipal String subject, @PathVariable Integer id) {
        service.huy(userId(subject), id);
    }

    @GetMapping({ "/callback/vnpay-ipn" })
    public Map<String, String> vnpayCallback(@RequestParam Map<String, String> parameters) {
        String reference = parameters.get("vnp_TxnRef");
        try {
            log.info("VNPay IPN received: txnRef={}, responseCode={}, transactionStatus={}", reference,
                    parameters.get("vnp_ResponseCode"), parameters.get("vnp_TransactionStatus"));
            service.xuLyVnpayCallback(parameters);
            log.info("VNPay IPN accepted: txnRef={}", reference);
            return Map.of("RspCode", "00", "Message", "Confirm Success");
        } catch (ResponseStatusException ex) {
            String code = ex.getStatusCode().value() == 404 ? "01" : ex.getStatusCode().value() == 400 ? "97" : "99";
            log.warn("VNPay IPN rejected: txnRef={}, rspCode={}, reason={}", reference, code, ex.getReason());
            return Map.of("RspCode", code, "Message", ex.getReason() == null ? "Confirm Failed" : ex.getReason());
        }
    }

    @PostMapping("/callback/momo")
    public Map<String, Object> momoCallback(@RequestBody Map<String, Object> payload) {
        Object reference = payload.get("orderId");
        try {
            log.info("MoMo IPN received: orderId={}, resultCode={}", reference, payload.get("resultCode"));
            service.xuLyMomoCallback(payload);
            log.info("MoMo IPN accepted: orderId={}", reference);
            return Map.of("resultCode", 0, "message", "成功");
        } catch (ResponseStatusException ex) {
            log.warn("MoMo IPN rejected: orderId={}, reason={}", reference, ex.getReason());
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("resultCode", ex.getStatusCode().value() == 404 ? 1 : 99);
            response.put("message", ex.getReason() == null ? "Callback failed" : ex.getReason());
            return response;
        }
    }

    private static Integer userId(String subject) {
        try {
            return Integer.valueOf(subject);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ.");
        }
    }
}
