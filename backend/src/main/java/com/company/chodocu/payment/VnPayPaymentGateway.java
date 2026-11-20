package com.company.chodocu.payment;

import com.company.chodocu.entity.ThanhToan;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Component
public class VnPayPaymentGateway implements PaymentGateway {
    private final String tmnCode;
    private final String hashSecret;
    private final String payUrl;
    private final String ipnUrl;
    private final String frontendReturnUrl;

    public VnPayPaymentGateway(
            @Value("${app.payment.vnpay.tmn-code:}") String tmnCode,
            @Value("${app.payment.vnpay.hash-secret:}") String hashSecret,
            @Value("${app.payment.vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}") String payUrl,
            @Value("${app.payment.vnpay.ipn-url:}") String ipnUrl,
            @Value("${app.payment.frontend-return-url:http://localhost:5173/thanh-toan/ket-qua}") String frontendReturnUrl) {
        this.tmnCode = tmnCode; this.hashSecret = hashSecret; this.payUrl = payUrl;
        this.ipnUrl = ipnUrl; this.frontendReturnUrl = frontendReturnUrl;
    }

    @Override public String providerCode() { return "VNPAY"; }

    @Override public void validateConfiguration() {
        requireConfiguration(tmnCode, hashSecret);
        if (ipnUrl.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa cấu hình VNPay IPN URL.");
    }

    @Override
    public String createPayment(ThanhToan payment, String returnUrl, String ipAddress) {
        validateConfiguration();
        String browserReturn = returnUrl == null || returnUrl.isBlank() ? frontendReturnUrl : returnUrl;
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0"); params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode); params.put("vnp_Amount", payment.getTongTien().movePointRight(2).longValueExact() + "");
        params.put("vnp_CurrCode", "VND"); params.put("vnp_TxnRef", payment.getMaGiaoDichNgoai());
        params.put("vnp_OrderInfo", "Thanh toan goi dich vu " + payment.getMuaDichVu().getDichVu().getTenDichVu());
        params.put("vnp_OrderType", "other"); params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", withPaymentId(browserReturn, payment.getId()));
        params.put("vnp_IpAddr", ipAddress == null || ipAddress.isBlank() ? "127.0.0.1" : ipAddress);
        params.put("vnp_CreateDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")));
        // The gateway's payment session is independent from the 5-minute resume window on the merchant site.
        params.put("vnp_ExpireDate", LocalDateTime.now().plusMinutes(15).format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")));
        String hashData = params.entrySet().stream().map(e -> enc(e.getKey()) + "=" + enc(e.getValue())).collect(Collectors.joining("&"));
        params.put("vnp_SecureHash", hmac("HmacSHA512", hashSecret, hashData));
        return UriComponentsBuilder.fromUriString(payUrl).queryParams(toMulti(params)).build().encode().toUriString();
    }

    @Override
    public PaymentCallbackResult verifyVnpayCallback(Map<String, String> parameters) {
        requireConfiguration(tmnCode, hashSecret);
        Map<String, String> signed = new TreeMap<>(parameters);
        String received = signed.remove("vnp_SecureHash"); signed.remove("vnp_SecureHashType");
        if (received == null || !constantTimeEquals(received, hmac("HmacSHA512", hashSecret,
                signed.entrySet().stream().map(e -> enc(e.getKey()) + "=" + enc(e.getValue())).collect(Collectors.joining("&"))))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chữ ký callback VNPay không hợp lệ.");
        }
        if (!tmnCode.equals(parameters.get("vnp_TmnCode")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã merchant VNPay không khớp.");
        BigDecimal amount = new BigDecimal(parameters.getOrDefault("vnp_Amount", "0")).movePointLeft(2);
        String code = parameters.getOrDefault("vnp_ResponseCode", "");
        boolean success = "00".equals(code) && "00".equals(parameters.getOrDefault("vnp_TransactionStatus", ""));
        return new PaymentCallbackResult(parameters.get("vnp_TxnRef"), parameters.get("vnp_TransactionNo"), code, amount, success);
    }

    @Override public PaymentCallbackResult verifyMomoCallback(Map<String, Object> payload) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Callback không thuộc VNPay.");
    }

    private static org.springframework.util.MultiValueMap<String, String> toMulti(Map<String, String> params) {
        var result = new org.springframework.util.LinkedMultiValueMap<String, String>();
        params.forEach(result::add); return result;
    }
    private static String withPaymentId(String url, Integer id) {
        return UriComponentsBuilder.fromUriString(url).queryParam("paymentId", id).build().toUriString();
    }
    private static String enc(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8); }
    private static void requireConfiguration(String... values) {
        for (String value : values) if (value == null || value.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa cấu hình thông tin merchant VNPay.");
    }
    static String hmac(String algorithm, String key, String message) {
        try {
            Mac mac = Mac.getInstance(algorithm); mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), algorithm));
            return HexFormat.of().formatHex(mac.doFinal(message.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) { throw new IllegalStateException("Không thể tạo chữ ký thanh toán.", ex); }
    }
    static boolean constantTimeEquals(String expected, String actual) {
        return expected != null && actual != null && java.security.MessageDigest.isEqual(
                expected.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8), actual.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
    }
}
