package com.cryptopulse.stock_dashboard.service;

import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class SearchService {
    private final NewsService newsService;
    private final VideoService videoService;
    private final MarketService marketService;
    private final PriceService priceService;

    public SearchService(NewsService newsService, VideoService videoService, MarketService marketService, PriceService priceService) {
        this.newsService = newsService;
        this.videoService = videoService;
        this.marketService = marketService;
        this.priceService = priceService;
    }

    public List<Map<String, Object>> search(String q) {
        if (q == null || q.trim().isEmpty()) return Collections.emptyList();
        String query = q.trim().toLowerCase();
        List<Map<String, Object>> results = new ArrayList<>();

        // --- News results ---
        try {
            for (Map<String, String> item : newsService.getCryptoNews()) {
                String title = item.getOrDefault("title", "");
                String source = item.getOrDefault("source", "");
                if (title.toLowerCase().contains(query) || source.toLowerCase().contains(query)) {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("type", "news");
                    result.put("title", title);
                    result.put("subtitle", source);
                    result.put("link", item.getOrDefault("link", ""));
                    result.put("date", item.getOrDefault("date", ""));
                    results.add(result);
                }
            }
        } catch (Exception ignored) {}

        // --- Video results ---
        try {
            for (Map<String, String> video : videoService.getLatestVideos()) {
                String title = video.getOrDefault("title", "");
                String channel = video.getOrDefault("channel", "");
                if (title.toLowerCase().contains(query) || channel.toLowerCase().contains(query)) {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("type", "video");
                    result.put("title", title);
                    result.put("subtitle", channel);
                    result.put("id", video.getOrDefault("id", ""));
                    result.put("thumbnail", video.getOrDefault("thumbnail", ""));
                    results.add(result);
                }
            }
        } catch (Exception ignored) {}

        // --- Market / prediction results ---
        try {
            for (com.cryptopulse.stock_dashboard.model.Market market : marketService.getAllMarkets()) {
                String event = market.getEvent();
                if (event.toLowerCase().contains(query)) {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("type", "market");
                    result.put("title", event);
                    result.put("subtitle", "Polymarket · public odds");
                    result.put("yesPercent", market.getYesPercent());
                    result.put("noPercent", market.getNoPercent());
                    result.put("volume", market.getVolume());
                    result.put("sourceUrl", market.getSourceUrl());
                    results.add(result);
                }
            }
        } catch (Exception ignored) {}

        // --- Token / coin results (from prices) ---
        try {
            for (Map<String, Object> price : priceService.getLivePrices()) {
                String symbol = String.valueOf(price.getOrDefault("symbol", ""));
                if (symbol.toLowerCase().contains(query)) {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("type", "token");
                    result.put("title", symbol);
                    result.put("subtitle", "Cryptocurrency");
                    result.put("price", price.get("price"));
                    result.put("change", price.get("change"));
                    result.put("up", price.get("up"));
                    results.add(result);
                }
            }
        } catch (Exception ignored) {}

        return results;
    }
}