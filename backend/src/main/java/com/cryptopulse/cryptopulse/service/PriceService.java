package com.cryptopulse.cryptopulse.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class PriceService {
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper mapper = new ObjectMapper();

    private static final String PRIMARY = "https://api.binance.com";
    private static final String MIRROR = "https://data-api.binance.vision";
    private static final String TICKER = "/api/v3/ticker/24hr?symbol=%sUSDT";
    private static final String KLINES = "/api/v3/klines?symbol=%s&interval=%s&startTime=%d&endTime=%d&limit=500";
    private static final String ALL_TICKERS = "/api/v3/ticker/24hr";

    private String fetch(String path) {
        try {
            return restTemplate.getForObject(PRIMARY + path, String.class);
        } catch (Exception primaryError) {
            try {
                return restTemplate.getForObject(MIRROR + path, String.class);
            } catch (Exception mirrorError) {
                throw primaryError;
            }
        }
    }

    public List<Map<String, Object>> getKlines(String symbol, String interval, long from, long to) {
        List<Map<String, Object>> out = new ArrayList<>();
        try {
            String body = fetch(String.format(KLINES, symbol, interval, from, to));
            JsonNode root = mapper.readTree(body);
            if (root.isArray()) {
                for (JsonNode k : root) {
                    Map<String, Object> m = new HashMap<>();
                    m.put("t", k.path(0).asLong());
                    m.put("o", k.path(1).asDouble());
                    m.put("h", k.path(2).asDouble());
                    m.put("l", k.path(3).asDouble());
                    m.put("c", k.path(4).asDouble());
                    m.put("v", k.path(5).asDouble());
                    out.add(m);
                }
            }
        } catch (Exception e) {
            // return empty list on failure
        }
        return out;
    }

    public List<Map<String, Object>> getTopTickers(int limit) {
        List<Map<String, Object>> out = new ArrayList<>();
        try {
            String body = fetch(ALL_TICKERS);
            JsonNode root = mapper.readTree(body);
            if (root.isArray()) {
                List<JsonNode> rows = new ArrayList<>();
                for (JsonNode n : root) {
                    String sym = n.path("symbol").asText();
                    if (sym.endsWith("USDT") && n.path("quoteVolume").asDouble() > 0) {
                        rows.add(n);
                    }
                }
                rows.sort((a, b) -> Double.compare(b.path("quoteVolume").asDouble(), a.path("quoteVolume").asDouble()));
                int count = Math.min(limit, rows.size());
                for (int i = 0; i < count; i++) {
                    JsonNode n = rows.get(i);
                    Map<String, Object> m = new HashMap<>();
                    m.put("symbol", n.path("symbol").asText().replace("USDT", ""));
                    m.put("price", n.path("lastPrice").asText());
                    m.put("change", n.path("priceChangePercent").asText());
                    m.put("up", n.path("priceChangePercent").asDouble() >= 0);
                    m.put("volume", n.path("quoteVolume").asText());
                    out.add(m);
                }
            }
        } catch (Exception e) {
            // return empty list on failure
        }
        return out;
    }

    // In-memory ring buffers for correlation / prediction
    private final Deque<Double> btcHistory = new ConcurrentLinkedDeque<>();
    private final Deque<Double> ethHistory = new ConcurrentLinkedDeque<>();
    private static final int MAX_HISTORY = 60;

    public List<Map<String, Object>> getLivePrices() {
        List<Map<String, Object>> out = new ArrayList<>();
        String[] symbols = {"BTC", "ETH", "SOL"};
        for (int i = 0; i < symbols.length; i++) {
            String s = symbols[i];
            try {
                String body = fetch(String.format(TICKER, s));
                JsonNode n = mapper.readTree(body);
                double last = n.path("lastPrice").asDouble();
                double pct = n.path("priceChangePercent").asDouble();
                if (!Double.isFinite(last) || last <= 0 || !Double.isFinite(pct)) {
                    throw new IllegalStateException("Binance returned an invalid ticker response.");
                }
                Map<String, Object> m = new HashMap<>();
                m.put("symbol", s);
                m.put("price", String.format("%.2f", last));
                m.put("change", String.format("%.2f", pct));
                m.put("up", pct > 0);
                out.add(m);
                if (i == 0) push(btcHistory, last);
                if (i == 1) push(ethHistory, last);
            } catch (Exception e) {
                Map<String, Object> m = new HashMap<>();
                m.put("symbol", s);
                m.put("price", null);
                m.put("change", null);
                m.put("up", null);
                m.put("available", false);
                out.add(m);
            }
        }
        return out;
    }

    private void push(Deque<Double> dq, double v) {
        dq.addLast(v);
        while (dq.size() > MAX_HISTORY) dq.pollFirst();
    }

    public List<Double> getBtcHistory() { return new ArrayList<>(btcHistory); }
    public List<Double> getEthHistory() { return new ArrayList<>(ethHistory); }
}