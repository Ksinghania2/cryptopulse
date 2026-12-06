package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.explain.Evidence;
import com.cryptopulse.cryptopulse.explain.ExplainService;
import com.cryptopulse.cryptopulse.explain.RetrievalService;
import com.cryptopulse.cryptopulse.model.Candle;
import com.cryptopulse.cryptopulse.model.Explanation;
import com.cryptopulse.cryptopulse.model.Move;
import com.cryptopulse.cryptopulse.repository.CandleRepository;
import com.cryptopulse.cryptopulse.repository.MoveRepository;
import com.cryptopulse.cryptopulse.service.PriceService;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/coins")
public class CoinsController {

    private static final List<String> SYMBOLS = List.of(
            "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "AVAX", "LINK", "DOT");

    private final PriceService priceService;
    private final MoveRepository moveRepository;
    private final CandleRepository candleRepository;
    private final ExplainService explainService;
    private final RetrievalService retrieval;

    public CoinsController(PriceService priceService, MoveRepository moveRepository,
                           CandleRepository candleRepository, ExplainService explainService,
                           RetrievalService retrieval) {
        this.priceService = priceService;
        this.moveRepository = moveRepository;
        this.candleRepository = candleRepository;
        this.explainService = explainService;
        this.retrieval = retrieval;
    }

    @GetMapping
    public List<Map<String, Object>> coins() {
        return priceService.getTopTickers(50);
    }

    @GetMapping("/{sym}/explanation")
    public Map<String, Object> explanation(@PathVariable("sym") String sym) {
        String symbol = sym.toUpperCase(Locale.ROOT);
        Move move = moveRepository.findTopBySymbolOrderByEndTsDesc(symbol);
        if (move == null) {
            Map<String, Object> calm = new LinkedHashMap<>();
            calm.put("status", "calm");
            calm.put("symbol", symbol);
            calm.put("message", "No significant move detected in the stored window.");
            return calm;
        }
        Explanation explanation = explainService.explain(move);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", "move");
        out.put("move", move);
        out.put("explanation", explanation);
        out.put("evidence", retrieval.build(move).getEvents());
        return out;
    }

    @GetMapping("/{sym}/moves")
    public List<Move> moves(@PathVariable("sym") String sym, @RequestParam(defaultValue = "20") int limit) {
        String symbol = sym.toUpperCase(Locale.ROOT);
        List<Move> all = moveRepository.findBySymbolOrderByEndTsDesc(symbol);
        return all.subList(0, Math.min(limit, all.size()));
    }

    @GetMapping("/{sym}/timeline")
    public Map<String, Object> timeline(@PathVariable("sym") String sym,
                                        @RequestParam(required = false) Long from,
                                        @RequestParam(required = false) Long to) {
        String symbol = sym.toUpperCase(Locale.ROOT);
        long end = to != null ? to : System.currentTimeMillis();
        long start = from != null ? from : end - 24L * 60 * 60 * 1000;
        List<Candle> candles = candleRepository.findBySymbolAndTsBetweenOrderByTsAsc(symbol, start, end);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("candles", candles);
        Move latest = moveRepository.findTopBySymbolOrderByEndTsDesc(symbol);
        if (latest != null) {
            out.put("evidence", retrieval.build(latest).getEvents());
        } else {
            out.put("evidence", List.of());
        }
        return out;
    }
}