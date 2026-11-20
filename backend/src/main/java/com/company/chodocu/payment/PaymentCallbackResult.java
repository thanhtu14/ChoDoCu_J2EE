package com.company.chodocu.payment;

import java.math.BigDecimal;

public record PaymentCallbackResult(
        String orderReference,
        String providerTransactionId,
        String responseCode,
        BigDecimal amount,
        boolean success) {}
