package com.cryptopulse.cryptopulse.explain;

import com.cryptopulse.cryptopulse.model.Candle;
import com.cryptopulse.cryptopulse.model.Event;
import com.cryptopulse.cryptopulse.model.Move;
import com.cryptopulse.cryptopulse.repository.CandleRepository;
import com.cryptopulse.cryptopulse.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Builds an evidence pack for a move: relevant events labelled E1..En plus
 * computed numeric facts. Deterministic and cheap; no LLM involved.
 */
@Service
public class RetrievalService {

    private static final long SIX_HOURS = 6 * 60 * 60 * 1000L;
    private static final long THIRTY_MIN = 30 * 60 * 1000L;
    private static final int MAX_EVIDENCE = 10;

    private final EventRepository eventRepository;
    private final CandleRepository candleRepository;

    public RetrievalService(EventRepository eventRepository, CandleRepository candleRepository) {
        this.eventRepository = eventRepository;
        this.candleRepository = candleRepository;
    }

    public EvidencePack build(Move move) {
        long from = move.getStartTs() - SIX_HOURS;
        long to = move.getEndTs() + THIRTY_MIN;
        List<Event> events = eventRepository.findByTsBetweenOrderByTsAsc(from, to);

        List<Evidence> scored = new ArrayList<>();
        int index = 1;
        for (Event event : events) {
            if (!relevant(event, move.getSymbol())) continue;
            double score = scoreEvent(event, move);
            scored.add(new Evidence("E" + index++, event.getTs(), event.getType(),
                    event.getSource(), event.getTitle(), event.getUrl(), score));
        }
        scored.sort(Comparator.comparingDouble(Evidence::getScore).reversed());
        List<Evidence> top = scored.stream().limit(MAX_EVIDENCE).collect(Collectors.toList());
        // Re-label after sorting so ids are E1..En in priority order.
        for (int i = 0; i < top.size(); i++) {
            top.get(i).setId("E" + (i + 1));
        }

        Map<String, String> facts = new LinkedHashMap<>();
        Map<String, Double> numeric = new LinkedHashMap<>();
        facts.put("move_pct", fmt(move.getPctChange()));
        facts.put("window", move.getWindow());
        facts.put("volume_multiple", String.format(Locale.US, "%.2fx", move.getVolumeMultiple()));
        numeric.put("move_pct", move.getPctChange());
        numeric.put("volume_multiple", move.getVolumeMultiple());

        double btcMove = btcMoveOver(move);
        facts.put("btc_move_pct", fmt(btcMove));
        numeric.put("btc_move_pct", btcMove);

        return new EvidencePack(top, facts, numeric);
    }

    private boolean relevant(Event event, String symbol) {
        if (event.getType() == null) return false;
        if ("sentiment".equals(event.getType()) || "odds".equals(event.getType())) return true;
        String tags = event.getSymbolTags();
        if (tags == null || tags.isBlank()) return false;
        return Arrays.stream(tags.split(",")).anyMatch(t -> t.trim().equalsIgnoreCase(symbol));
    }

    private double scoreEvent(Event event, Move move) {
        double proximity = 1.0 - Math.min(1.0, Math.abs(event.getTs() - move.getEndTs()) / (double) SIX_HOURS);
        double sourceWeight = switch (event.getSource() == null ? "" : event.getSource().toLowerCase(Locale.ROOT)) {
            case "coindesk", "cointelegraph", "the block" -> 1.0;
            case "decrypt" -> 0.9;
            case "alternative.me", "polymarket" -> 0.8;
            default -> 0.6;
        };
        boolean coinTagged = event.getSymbolTags() != null
                && Arrays.asList(event.getSymbolTags().split(",")).contains(move.getSymbol());
        return proximity * 0.6 + sourceWeight * 0.3 + (coinTagged ? 0.1 : 0.0);
    }

    private double btcMoveOver(Move move) {
        List<Candle> btc = candleRepository.findBySymbolAndTsBetweenOrderByTsAsc("BTC",
                move.getStartTs() - 60_000, move.getEndTs() + 60_000);
        if (btc.size() < 2) return 0;
        double first = btc.get(0).getClose();
        double last = btc.get(btc.size() - 1).getClose();
        return first > 0 ? (last - first) / first * 100 : 0;
    }

    private static String fmt(double v) {
        return String.format(Locale.US, "%+.2f%%", v);
    }
}