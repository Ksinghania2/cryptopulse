package com.cryptopulse.stock_dashboard.service;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class SearchService {
    private final RestTemplate restTemplate = new RestTemplate();

    public List<Map<String, Object>> search(String q) {
        if (q == null || q.trim().isEmpty()) return Collections.emptyList();
        String query = q.trim().toLowerCase();
        List<Map<String, Object>> results = new ArrayList<>();

        // --- News results ---
        try {
            Object newsObj = restTemplate.getForObject("http://localhost:8081/api/news", Object.class);
            if (newsObj instanceof List) {
                List<Map<String, Object>> news = (List<Map<String, Object>>) newsObj;
                for (Map<String, Object> n : news) {
                    String title = String.valueOf(n.getOrDefault("title", ""));
                    String source = String.valueOf(n.getOrDefault("source", ""));
                    if (title.toLowerCase().contains(query) || source.toLowerCase().contains(query)) {
                        Map<String, Object> r = new LinkedHashMap<>();
                        r.put("type", "news");
                        r.put("title", title);
                        r.put("subtitle", source);
                        r.put("link", n.getOrDefault("link", "#"));
                        r.put("date", n.getOrDefault("date", ""));
                        results.add(r);
                    }
                }
            }
        } catch (Exception ignored) {}

        // --- Video results ---
        try {
            Object videoObj = restTemplate.getForObject("http://localhost:8081/api/videos", Object.class);
            if (videoObj instanceof List) {
                List<Map<String, Object>> videos = (List<Map<String, Object>>) videoObj;
                for (Map<String, Object> v : videos) {
                    String title = String.valueOf(v.getOrDefault("title", ""));
                    String channel = String.valueOf(v.getOrDefault("channel", ""));
                    if (title.toLowerCase().contains(query) || channel.toLowerCase().contains(query)) {
                        Map<String, Object> r = new LinkedHashMap<>();
                        r.put("type", "video");
                        r.put("title", title);
                        r.put("subtitle", channel);
                        r.put("id", v.getOrDefault("id", ""));
                        r.put("thumbnail", v.getOrDefault("thumbnail", ""));
                        results.add(r);
                    }
                }
            }
        } catch (Exception ignored) {}

        // --- Market / prediction results ---
        try {
            Object marketsObj = restTemplate.getForObject("http://localhost:8081/api/markets", Object.class);
            if (marketsObj instanceof List) {
                List<Map<String, Object>> markets = (List<Map<String, Object>>) marketsObj;
                for (Map<String, Object> m : markets) {
                    String event = String.valueOf(m.getOrDefault("event", ""));
                    if (event.toLowerCase().contains(query)) {
                        Map<String, Object> r = new LinkedHashMap<>();
                        r.put("type", "market");
                        r.put("title", event);
                        r.put("subtitle", "Prediction Market");
                        r.put("yesVotes", m.getOrDefault("yesVotes", 0));
                        r.put("noVotes", m.getOrDefault("noVotes", 0));
                        results.add(r);
                    }
                }
            }
        } catch (Exception ignored) {}

        // --- Token / coin results (from prices) ---
        try {
            Object pricesObj = restTemplate.getForObject("http://localhost:8081/api/prices", Object.class);
            if (pricesObj instanceof List) {
                List<Map<String, Object>> prices = (List<Map<String, Object>>) pricesObj;
                for (Map<String, Object> p : prices) {
                    String symbol = String.valueOf(p.getOrDefault("symbol", ""));
                    if (symbol.toLowerCase().contains(query)) {
                        Map<String, Object> r = new LinkedHashMap<>();
                        r.put("type", "token");
                        r.put("title", symbol);
                        r.put("subtitle", "Cryptocurrency");
                        r.put("price", p.getOrDefault("price", "---"));
                        r.put("change", p.getOrDefault("change", "0"));
                        r.put("up", p.getOrDefault("up", true));
                        results.add(r);
                    }
                }
            }
        } catch (Exception ignored) {}

        return results;
    }
}