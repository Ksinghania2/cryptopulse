package com.cryptopulse.stock_dashboard.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ApiRateLimitFilterTest {

    @Test
    void limitsRequestsPerClientWithoutBlockingOtherClients() {
        ApiRateLimitFilter filter = new ApiRateLimitFilter(2);

        assertTrue(filter.tryAcquire("client-a"));
        assertTrue(filter.tryAcquire("client-a"));
        assertFalse(filter.tryAcquire("client-a"));
        assertTrue(filter.tryAcquire("client-b"));
    }
}