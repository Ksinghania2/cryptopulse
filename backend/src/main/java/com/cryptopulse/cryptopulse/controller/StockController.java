package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.service.StockService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stocks")
public class StockController {

    private static final Logger logger = LoggerFactory.getLogger(StockController.class);
    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    // Endpoint 1: Macro Stocks (Yahoo)
    @GetMapping("/market-summary")
    public List<Map<String, Object>> getMarketSummary() {
        logger.info("Fetching Live Stock Market Summary (Yahoo Finance)...");
        return stockService.getMarketSummary();
    }

    // Endpoint 2: Sentiment (Alternative.me Proxy)
    @GetMapping("/sentiment")
    public Map<String, Object> getSentiment() {
        logger.info("Fetching Fear & Greed Index...");
        return stockService.getSentiment();
    }

    // Endpoint 3: India long-term investment live prices (Yahoo)
    @GetMapping("/india-investments")
    public List<Map<String, Object>> getIndiaInvestments() {
        logger.info("Fetching India long-term investment live prices...");
        return stockService.getIndiaInvestments();
    }

    // Endpoint 4: Investments by country + Indian states
    @GetMapping("/investments")
    public Map<String, Object> getInvestments(@RequestParam(defaultValue = "IN") String country,
                                              @RequestParam(defaultValue = "All") String state) {
        logger.info("Fetching investments for country={} state={}", country, state);
        return stockService.getInvestments(country, state);
    }
}
