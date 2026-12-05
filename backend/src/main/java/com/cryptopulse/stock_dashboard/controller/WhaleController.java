package com.cryptopulse.stock_dashboard.controller;

import com.cryptopulse.stock_dashboard.model.WhaleTransaction;
import com.cryptopulse.stock_dashboard.service.WhaleService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/whales")
public class WhaleController {

    private static final Logger logger = LoggerFactory.getLogger(WhaleController.class);

    private final WhaleService whaleService;

    public WhaleController(WhaleService whaleService) {
        this.whaleService = whaleService;
    }

    @GetMapping
    public Map<String, Object> getWhaleTransactions() {
        List<WhaleTransaction> data = whaleService.getWhaleData();
        String message = !whaleService.isConfigured()
                ? "Whale Alert requires a provider subscription and WHALE_ALERT_API_KEY."
                : !whaleService.isConnected()
                ? "Whale Alert is connecting or reconnecting. No sample transactions are shown."
                : data.isEmpty() ? "Connected to Whale Alert. No qualifying alerts received yet." : "Live provider alerts.";
        Map<String, Object> feed = new HashMap<>();
        feed.put("configured", whaleService.isConfigured());
        feed.put("connected", whaleService.isConnected());
        feed.put("lastUpdated", whaleService.getLastUpdated());
        feed.put("message", message);
        feed.put("transactions", data);
        logger.debug("Returned {} provider alerts.", data.size());
        return feed;
    }
}