package com.company.chodocu.payment;

import com.company.chodocu.entity.ThanhToan;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Component
public class MoMoPaymentGateway implements PaymentGateway {
    private final String partnerCode, accessKey, secretKey, createUrl, ipnUrl, frontendReturnUrl;
    private final RestClient restClient = RestClient.create();

    public MoMoPaymentGateway(
            @Value("${app.payment.momo.partner-code:}") String partnerCode,
            @Value("${app.payment.momo.access-key:}") String accessKey,
            @Value("${app.payment.momo.secret-key:}") String secretKey,
            @Value("${app.payment.momo.create-url:https://test-payment.momo.vn/v2/gateway/api/create}") String createUrl,
            @Value("${app.payment.momo.ipn-url:}") String ipnUrl,
            @Value("${app.payment.frontend-return-url:http://localhost:5173/thanh-toan/ket-qua}") String frontendReturnUrl) {
        this.partnerCode = partnerCode; this.accessKey = accessKey; this.secretKey = secretKey;
        this.createUrl = createUrl; this.ipnUrl = ipnUrl; this.frontendReturnUrl = frontendReturnUrl;
    }

    @Override public String providerCode() { return "MOMO"; }

    @Override public void validateConfiguration() { requireConfiguration(partnerCode, accessKey, secretKey, ipnUrl); }

    @Override
    public String createPayment(ThanhToan payment, String returnUrl, String ipAddress) {
        validateConfiguration();
        Map<String, Object> body = new LinkedHashMap<>();
        String orderId = payment.getMaGiaoDichNgoai();
        String requestId = "REQ" + payment.getId();
        String orderInfo = "Thanh toan goi dich vu " + payment.getMuaDichVu().getDichVu().getTenDichVu();
        String redirectUrl = (returnUrl == null || returnUrl.isBlank() ? frontendReturnUrl : returnUrl) + "?paymentId=" + payment.getId();
        long amount = payment.getTongTien().longValueExact();
        body.put("partnerCode", partnerCode); body.put("requestId", requestId); body.put("orderId", orderId);
        body.put("amount", amount); body.put("orderInfo", orderInfo); body.put("redirectUrl", redirectUrl);
        body.put("ipnUrl", ipnUrl); body.put("requestType", "captureWallet"); body.put("extraData", ""); body.put("lang", "vi");
        String raw = "accessKey=" + accessKey + "&amount=" + amount + "&extraData=&ipnUrl=" + ipnUrl + "&orderId=" + orderId
                + "&orderInfo=" + orderInfo + "&partnerCode=" + partnerCode + "&redirectUrl=" + redirectUrl
                + "&requestId=" + requestId + "&requestType=captureWallet";
        body.put("signature", VnPayPaymentGateway.hmac("HmacSHA256", secretKey, raw));
        try {
            Map<?, ?> response = restClient.post().uri(createUrl).header("Content-Type", "application/json; charset=UTF-8")
                    .body(body).retrieve().body(Map.class);
            if (response == null || !(response.get("payUrl") instanceof String url) || url.isBlank())
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "MoMo không trả về đường dẫn thanh toán hợp lệ.");
            return url;
        } catch (ResponseStatusException ex) { throw ex; }
        catch (Exception ex) { throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Không thể khởi tạo giao dịch MoMo."); }
    }

    @Override public PaymentCallbackResult verifyVnpayCallback(Map<String, String> parameters) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Callback không thuộc MoMo.");
    }

    @Override
    public PaymentCallbackResult verifyMomoCallback(Map<String, Object> payload) {
        requireConfiguration(partnerCode, accessKey, secretKey);
        String raw = "accessKey=" + accessKey + "&amount=" + value(payload, "amount") + "&extraData=" + value(payload, "extraData")
                + "&message=" + value(payload, "message") + "&orderId=" + value(payload, "orderId")
                + "&orderInfo=" + value(payload, "orderInfo") + "&orderType=" + value(payload, "orderType")
                + "&partnerCode=" + value(payload, "partnerCode") + "&payType=" + value(payload, "payType")
                + "&requestId=" + value(payload, "requestId") + "&responseTime=" + value(payload, "responseTime")
                + "&resultCode=" + value(payload, "resultCode") + "&transId=" + value(payload, "transId");
        String signature = value(payload, "signature");
        String expected = VnPayPaymentGateway.hmac("HmacSHA256", secretKey, raw);
        if (!VnPayPaymentGateway.constantTimeEquals(signature, expected))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chữ ký callback MoMo không hợp lệ.");
        if (!partnerCode.equals(value(payload, "partnerCode")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã đối tác callback MoMo không hợp lệ.");
        BigDecimal amount = new BigDecimal(value(payload, "amount"));
        boolean success = "0".equals(value(payload, "resultCode"));
        return new PaymentCallbackResult(value(payload, "orderId"), value(payload, "transId"), value(payload, "resultCode"), amount, success);
    }

    private static String value(Map<String, Object> map, String key) {
        Object value = map.get(key); return value == null ? "" : String.valueOf(value);
    }
    private static void requireConfiguration(String... values) {
        for (String value : values) if (value == null || value.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa cấu hình thông tin merchant MoMo.");
    }
}
