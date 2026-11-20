package com.company.chodocu.payment;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Locale;

@Component
public class PaymentGatewayRegistry {
    private final List<PaymentGateway> gateways;

    public PaymentGatewayRegistry(List<PaymentGateway> gateways) { this.gateways = gateways; }

    public PaymentGateway get(String providerCode) {
        String normalized = providerCode == null ? "" : providerCode.trim().toUpperCase(Locale.ROOT);
        return gateways.stream().filter(g -> g.providerCode().equals(normalized)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cổng thanh toán không được hỗ trợ."));
    }
}
