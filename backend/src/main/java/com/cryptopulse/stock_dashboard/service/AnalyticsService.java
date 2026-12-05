package com.cryptopulse.stock_dashboard.service;

import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class AnalyticsService {

    private final PriceService priceService;

    public AnalyticsService(PriceService priceService) {
        this.priceService = priceService;
    }

    // Pearson correlation between BTC and ETH recent price history (proxy for crypto-crypto correlation)
    public Map<String, Object> getCorrelation() {
        List<Double> btc = priceService.getBtcHistory();
        List<Double> eth = priceService.getEthHistory();
        Map<String, Object> out = new HashMap<>();
        int n = Math.min(btc.size(), eth.size());
        if (n < 5) {
            out.put("correlation", null);
            out.put("samples", n);
            out.put("status", "insufficient data");
            return out;
        }
        // align last n
        List<Double> a = btc.subList(btc.size() - n, btc.size());
        List<Double> b = eth.subList(eth.size() - n, eth.size());
        double r = pearson(a, b);
        out.put("correlation", Math.round(r * 1000.0) / 1000.0);
        out.put("samples", n);
        out.put("status", "ok");
        out.put("interpretation", r > 0.7 ? "strong positive" : r > 0.3 ? "moderate positive" : r < -0.7 ? "strong negative" : r < -0.3 ? "moderate negative" : "weak");
        return out;
    }

    private double pearson(List<Double> x, List<Double> y) {
        int n = x.size();
        double mx = 0, my = 0;
        for (int i = 0; i < n; i++) { mx += x.get(i); my += y.get(i); }
        mx /= n; my /= n;
        double num = 0, dx = 0, dy = 0;
        for (int i = 0; i < n; i++) {
            double a = x.get(i) - mx;
            double b = y.get(i) - my;
            num += a * b;
            dx += a * a;
            dy += b * b;
        }
        if (dx == 0 || dy == 0) return 0;
        return num / Math.sqrt(dx * dy);
    }
}