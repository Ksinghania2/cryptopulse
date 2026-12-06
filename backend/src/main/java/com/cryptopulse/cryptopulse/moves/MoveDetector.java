package com.cryptopulse.cryptopulse.moves;

import com.cryptopulse.cryptopulse.model.Candle;
import com.cryptopulse.cryptopulse.model.Move;
import com.cryptopulse.cryptopulse.repository.CandleRepository;
import com.cryptopulse.cryptopulse.repository.MoveRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Deterministic move detector. Flags a coin/window when the absolute return is a
 * strong outlier (z-score) versus its own rolling volatility and clears a floor.
 */
@Component
public class MoveDetector {

    private static final Logger log = LoggerFactory.getLogger(MoveDetector.class);

    private static final long FIVE_MIN = 5 * 60_000L;
    private static final Map<String, Integer> WINDOW_PERIODS = Map.of(
            "15m", 3, "1h", 12, "4h", 48, "24h", 288);
    private static final Map<String, Double> WINDOW_FLOOR = Map.of(
            "15m", 0.008, "1h", 0.015, "4h", 0.03, "24h", 0.06);
    private static final double Z_THRESHOLD = 2.5;
    private static final long COOLDOWN_MS = 3 * 60 * 60 * 1000L; // 3 hours

    private static final List<String> SYMBOLS = List.of(
            "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "AVAX", "LINK", "DOT");

    private final CandleRepository candleRepository;
    private final MoveRepository moveRepository;

    public MoveDetector(CandleRepository candleRepository, MoveRepository moveRepository) {
        this.candleRepository = candleRepository;
        this.moveRepository = moveRepository;
    }

    public int detectAll() {
        int created = 0;
        long now = System.currentTimeMillis();
        for (String symbol : SYMBOLS) {
            List<Candle> candles = candleRepository.findBySymbolOrderByTsAsc(symbol);
            if (candles.size() < 20) continue;
            for (Map.Entry<String, Integer> w : WINDOW_PERIODS.entrySet()) {
                Move move = detect(symbol, candles, w.getKey(), w.getValue(), now);
                if (move != null) {
                    moveRepository.save(move);
                    created++;
                }
            }
        }
        if (created > 0) log.info("Move detector created {} moves", created);
        return created;
    }

    private Move detect(String symbol, List<Candle> candles, String window, int periods, long now) {
        int n = candles.size();
        if (n < periods + 10) return null;

        double last = candles.get(n - 1).getClose();
        double base = candles.get(n - 1 - periods).getClose();
        if (base <= 0) return null;
        double currentReturn = (last - base) / base;

        // Rolling returns for volatility.
        List<Double> returns = new ArrayList<>();
        for (int i = periods; i < n; i++) {
            double b = candles.get(i - periods).getClose();
            if (b > 0) returns.add((candles.get(i).getClose() - b) / b);
        }
        if (returns.size() < 8) return null;
        double mean = returns.stream().mapToDouble(Double::doubleValue).average().orElse(0);
        double variance = returns.stream().mapToDouble(r -> Math.pow(r - mean, 2)).average().orElse(0);
        double std = Math.sqrt(variance);
        if (std <= 0) return null;
        double z = (currentReturn - mean) / std;

        double floor = WINDOW_FLOOR.getOrDefault(window, 0.015);
        if (Math.abs(z) < Z_THRESHOLD || Math.abs(currentReturn) < floor) return null;

        long endTs = candles.get(n - 1).getTs();
        Move lastMove = moveRepository.findTopBySymbolAndWindowOrderByEndTsDesc(symbol, window);
        if (lastMove != null && endTs - lastMove.getEndTs() < COOLDOWN_MS) return null;

        double volRecent = candles.subList(Math.max(0, n - periods), n).stream()
                .mapToDouble(Candle::getVolume).average().orElse(0);
        double volDay = candles.subList(Math.max(0, n - 288), n).stream()
                .mapToDouble(Candle::getVolume).average().orElse(0);
        double volMultiple = volDay > 0 ? volRecent / volDay : 1.0;

        Move move = new Move();
        move.setSymbol(symbol);
        move.setWindow(window);
        move.setStartTs(candles.get(n - 1 - periods).getTs());
        move.setEndTs(endTs);
        move.setPctChange(currentReturn * 100);
        move.setZScore(z);
        move.setVolumeMultiple(volMultiple);
        move.setDetectedAt(now);
        return move;
    }
}