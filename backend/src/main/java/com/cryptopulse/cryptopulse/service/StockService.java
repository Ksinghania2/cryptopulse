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
import java.util.LinkedHashMap;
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

    // 4. INVESTMENTS BY COUNTRY + INDIAN STATES (indicative, derived from live base quotes)
    @Cacheable("investments")
    public Map<String, Object> getInvestments(String country, String state) {
        String cc = country == null ? "IN" : country.toUpperCase(java.util.Locale.ROOT);
        String st = state == null || state.isBlank() ? "All" : state;

        double goldUsd = quote("GC=F")[0];
        double silverUsd = quote("SI=F")[0];
        double usdinr = quote("INR=X")[0];
        double nifty = quote("^NSEI")[0];
        double sp500 = quote("^GSPC")[0];
        double oil = quote("CL=F")[0];

        double gbpUsd = 1.27;   // indicative
        double aedUsd = 3.6725; // pegged

        double fx; String currency; String equityName; double equity; String equityUnit;
        switch (cc) {
            case "US": fx = 1.0; currency = "USD"; equityName = "S&P 500"; equity = sp500; equityUnit = "index"; break;
            case "GB": fx = gbpUsd; currency = "GBP"; equityName = "FTSE 100"; equity = quote("^FTSE")[0]; equityUnit = "index"; break;
            case "AE": fx = aedUsd; currency = "AED"; equityName = "S&P 500 (ref.)"; equity = sp500; equityUnit = "index"; break;
            default:   fx = usdinr; currency = "INR"; equityName = "Nifty 50"; equity = nifty; equityUnit = "index"; break;
        }

        double gold10g = goldUsd * fx / 31.1035 * 10;
        double silverKg = silverUsd * fx / 31.1035 * 1000;
        double reSqft = 4500 * (fx / (usdinr > 0 ? usdinr : 1));

        List<Map<String, Object>> items = new ArrayList<>();
        items.add(investmentItem("gold", "Gold", "per 10 g", gold10g, currency, "Indicative; local taxes vary"));
        items.add(investmentItem("silver", "Silver", "per kg", silverKg, currency, "Indicative; local taxes vary"));
        items.add(investmentItem("realestate", "Real estate (avg.)", "per sq ft", reSqft, currency, "Indicative metro average"));
        items.add(investmentItem("equity", equityName, equityUnit, equity, currency, "Live index level"));
        items.add(investmentItem("oil", "Crude oil (WTI)", "per barrel", oil, "USD", "Global benchmark"));

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("country", cc);
        resp.put("state", st);
        resp.put("currency", currency);
        resp.put("items", items);
        if (cc.equals("IN")) {
            resp.put("states", statesBreakdown(gold10g, silverKg));
        }
        return resp;
    }

    private List<Map<String, Object>> statesBreakdown(double gold10g, double silverKg) {
        String[][] data = {
                {"Delhi", "1.000", "7000"}, {"Mumbai", "1.010", "12000"}, {"Kolkata", "1.005", "5000"},
                {"Chennai", "1.020", "6000"}, {"Bengaluru", "1.015", "6500"}, {"Hyderabad", "1.018", "5500"},
                {"Ahmedabad", "1.008", "4500"}, {"Pune", "1.012", "7500"}
        };
        List<Map<String, Object>> states = new ArrayList<>();
        for (String[] row : data) {
            double mult = Double.parseDouble(row[1]);
            Map<String, Object> s = new LinkedHashMap<>();
            s.put("name", row[0]);
            s.put("gold", String.format(java.util.Locale.US, "%.2f", gold10g * mult));
            s.put("silver", String.format(java.util.Locale.US, "%.2f", silverKg * mult));
            s.put("realestate", row[2]);
            states.add(s);
        }
        return states;
    }

    private Map<String, Object> investmentItem(String key, String name, String unit, double price,
                                               String currency, String note) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("key", key);
        m.put("name", name);
        m.put("unit", unit);
        m.put("currency", currency);
        m.put("price", price > 0 ? String.format(java.util.Locale.US, "%.2f", price) : "Unavailable");
        m.put("available", price > 0);
        m.put("note", note);
        return m;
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
