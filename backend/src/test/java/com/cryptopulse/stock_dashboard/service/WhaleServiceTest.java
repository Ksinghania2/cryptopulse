package com.cryptopulse.stock_dashboard.service;

import com.cryptopulse.stock_dashboard.model.WhaleTransaction;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class WhaleServiceTest {

    @Test
    void getWhaleData_isEmptyUntilARealProviderIsConfigured() {
        WhaleService service = new WhaleService("", new ObjectMapper());
        assertFalse(service.isConfigured());
        assertEquals(0, service.getWhaleData().size());
    }
}