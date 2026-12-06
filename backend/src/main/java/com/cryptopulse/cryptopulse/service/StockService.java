package com.cryptopulse.cryptopulse.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StockService {

    private static final Logger logger = LoggerFactory.getLogger(StockService.class);
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper mapper = new ObjectMapper();

    // Yahoo Finance "Unofficial" Endpoint
    private final String YAHOO_URL = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=1d";

    // 1. MACRO TICKER (Yahoo Finance)
    // @Cacheable: If this method was called less than 5 mins ago, return the saved result instantly.
    // If not, run the code, fetch from Yahoo, and save the result for next time.
    @Cacheable("marketSummary")
    public List<Map<String, Object>> getMarketSummary() {
        logger.info("Fetching REAL data from Yahoo Finance (Not Cached)...");
        
        List<Map<String, Object>> marketData = new ArrayList<>();
        String[] symbols = {"^GSPC", "^IXIC", "GC=F"}; // S&P 500, NASDAQ, GOLD
        String[] names = {"S&P 500", "NASDAQ", "GOLD"};

        // Disguise headers to mimic Chrome
        HttpHeaders headers = new HttpHeaders();
        headers.set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
        HttpEntity<String> entity = new HttpEntity<>(headers);

        for (int i = 0; i < symbols.length; i++) {
            try {
                String symbol = symbols[i];
                String name = names[i];

                ResponseEntity<String> response = restTemplate.exchange(
                    YAHOO_URL, 
                    HttpMethod.GET, 
                    entity, 
                    String.class, 
                    symbol
                );
                
                JsonNode root = mapper.readTree(response.getBody());
                JsonNode meta = root.path("chart").path("result").get(0).path("meta");
                double currentPrice = meta.path("regularMarketPrice").asDouble();
                double previousClose = meta.path("chartPreviousClose").asDouble();
                if (!Double.isFinite(currentPrice) || !Double.isFinite(previousClose) || currentPrice <= 0 || previousClose <= 0) {
                    throw new IllegalStateException("Yahoo Finance returned incomplete market data.");
                }

                double changeRaw = currentPrice - previousClose;
                double changePercent = (changeRaw / previousClose) * 100;

                Map<String, Object> stock = new HashMap<>();
                stock.put("symbol", name);
                stock.put("price", String.format("%,.2f", currentPrice)); 
                stock.put("change", String.format("%+.2f%%", changePercent));
                stock.put("up", changePercent >= 0);
                stock.put("available", true);

                marketData.add(stock);

            } catch (Exception e) {
                logger.warn("Yahoo Finance unavailable for {}: {}", names[i], e.getMessage());
                Map<String, Object> fallback = new HashMap<>();
                fallback.put("symbol", names[i]);
                fallback.put("price", "Unavailable");
                fallback.put("change", "Unavailable");
                fallback.put("up", null);
                fallback.put("available", false);
                marketData.add(fallback);
            }
        }
        return marketData;
    }

    // 3. INDIA LONG-TERM INVESTMENT LIVE PRICES (Yahoo Finance)
    // Gold/silver are converted to INR per 10g / per kg using USD-INR.
    @Cacheable("indiaInvestments")
    public List<Map<String, Object>> getIndiaInvestments() {
        List<Map<String, Object>> out = new ArrayList<>();
        double usdinr = quote("INR=X")[0];
        double goldUsd = quote("GC=F")[0];
        double silverUsd = quote("SI=F")[0];
        double nifty = quote("^NSEI")[0];
        double gld = quote("GLD")[0];

        double goldInr10g = (goldUsd > 0 && usdinr > 0) ? goldUsd * usdinr / 31.1035 * 10 : 0;
        double silverInrKg = (silverUsd > 0 && usdinr > 0) ? silverUsd * usdinr / 31.1035 * 1000 : 0;

        out.add(investmentRow("Nifty 50", "^NSEI", nifty, "INR", "index", "Indian equity benchmark"));
        out.add(investmentRow("Gold (India, per 10 g)", "GC=F", goldInr10g, "INR", "per 10 g", "Indicative; MCX price varies"));
        out.add(investmentRow("Silver (India, per kg)", "SI=F", silverInrKg, "INR", "per kg", "Indicative; MCX price varies"));
        out.add(investmentRow("USD / INR", "INR=X", usdinr, "INR", "", "Rupee reference rate"));
        out.add(investmentRow("Gold ETF (GLD)", "GLD", gld, "USD", "per unit", "US-listed gold ETF"));
        return out;
    }

    private Map<String, Object> investmentRow(String name, String symbol, double price, String currency, String unit, String note) {
        Map<String, Object> row = new HashMap<>();
        double[] q = quote(symbol);
        double changePercent = q[1] > 0 ? (q[0] - q[1]) / q[1] * 100 : 0;
        row.put("name", name);
        row.put("symbol", symbol);
        row.put("price", price > 0 ? String.format(java.util.Locale.US, "%.2f", price) : "Unavailable");
        row.put("change", String.format(java.util.Locale.US, "%+.2f%%", changePercent));
        row.put("up", changePercent >= 0);
        row.put("currency", currency);
        row.put("unit", unit);
        row.put("note", note);
        row.put("available", price > 0);
        return row;
    }

    private double[] quote(String symbol) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
            HttpEntity<String> entity = new HttpEntity<>(headers);
            ResponseEntity<String> response = restTemplate.exchange(YAHOO_URL, HttpMethod.GET, entity, String.class, symbol);
            JsonNode meta = mapper.readTree(response.getBody()).path("chart").path("result").get(0).path("meta");
            double price = meta.path("regularMarketPrice").asDouble();
            double prev = meta.path("chartPreviousClose").asDouble();
            return new double[]{price, prev};
        } catch (Exception e) {
            logger.warn("Yahoo Finance unavailable for {}: {}", symbol, e.getMessage());
            return new double[]{0, 0};
        }
    }

    // 2. SENTIMENT PROXY (Alternative.me)
    @Cacheable("sentiment")
    public Map<String, Object> getSentiment() {
        logger.info("Fetching data from Alternative.me...");

        String url = "https://api.alternative.me/fng/?limit=1";
        Map<String, Object> result = new HashMap<>();

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
            headers.set("Accept", "application/json, text/plain, */*");
            headers.set("Accept-Language", "en-US,en;q=0.9");
            
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
            
            JsonNode root = mapper.readTree(response.getBody());
            
            if (root.has("data") && root.path("data").size() > 0) {
                JsonNode today = root.path("data").get(0);
                result.put("score", today.path("value").asInt());
                result.put("label", today.path("value_classification").asText());
                result.put("available", true);
                result.put("source", "Alternative.me");
                result.put("updatedAt", today.path("timestamp").asLong(0) * 1000);
            } else {
                throw new RuntimeException("API returned valid JSON but no 'data' field found.");
            }
            
            return result;

        } catch (Exception e) {
            logger.warn("Alternative.me sentiment is unavailable: {}", e.getMessage());
            result.put("score", null);
            result.put("label", "Unavailable");
            result.put("available", false);
            result.put("source", "Alternative.me");
            result.put("updatedAt", null);
            return result;
        }
    }
}
