package com.company.chodocu.payment;

import com.company.chodocu.entity.ThanhToan;
import java.util.Map;

public interface PaymentGateway {
    String providerCode();
    void validateConfiguration();
    String createPayment(ThanhToan payment, String returnUrl, String ipAddress);
    PaymentCallbackResult verifyVnpayCallback(Map<String, String> parameters);
    PaymentCallbackResult verifyMomoCallback(Map<String, Object> payload);
}
