package com.cryptopulse.cryptopulse.ingest;

import com.cryptopulse.cryptopulse.model.Candle;
import com.cryptopulse.cryptopulse.model.Event;
import com.cryptopulse.cryptopulse.model.Market;
import com.cryptopulse.cryptopulse.repository.CandleRepository;
import com.cryptopulse.cryptopulse.repository.EventRepository;
import com.cryptopulse.cryptopulse.service.MarketService;
import com.cryptopulse.cryptopulse.service.NewsService;
import com.cryptopulse.cryptopulse.service.PriceService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

@Component
public class IngestScheduler implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(IngestScheduler.class);

    private static final List<String> TOP_SYMBOLS = List.of(
            "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "AVAX", "LINK", "DOT");

    private static final Map<String, String> NAME_TO_SYMBOL = Map.ofEntries(
            Map.entry("bitcoin", "BTC"), Map.entry("ethereum", "ETH"), Map.entry("ether", "ETH"),
            Map.entry("solana", "SOL"), Map.entry("binance", "BNB"), Map.entry("ripple", "XRP"),
            Map.entry("cardano", "ADA"), Map.entry("dogecoin", "DOGE"), Map.entry("avalanche", "AVAX"),
            Map.entry("chainlink", "LINK"), Map.entry("polkadot", "DOT"));

    private final CandleRepository candleRepository;
    private final EventRepository eventRepository;
    private final PriceService priceService;
    private final NewsService newsService;
    private final MarketService marketService;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper mapper = new ObjectMapper();

    public IngestScheduler(CandleRepository candleRepository, EventRepository eventRepository,
                           PriceService priceService, NewsService newsService, MarketService marketService) {
        this.candleRepository = candleRepository;
        this.eventRepository = eventRepository;
        this.priceService = priceService;
        this.newsService = newsService;
        this.marketService = marketService;
    }

    @Override
    public void run(ApplicationArguments args) {
        // Backfill so the database is not empty on first boot. Runs off the main thread.
        new Thread(this::backfill, "ingest-backfill").start();
    }

    private void backfill() {
        try {
            long now = System.currentTimeMillis();
            long from = now - 2L * 24 * 60 * 60 * 1000; // 2 days of 5m candles
            for (String symbol : TOP_SYMBOLS) {
                List<Map<String, Object>> klines = priceService.getKlines(symbol + "USDT", "5m", from, now);
                int saved = 0;
                for (Map<String, Object> k : klines) {
                    long ts = ((Number) k.get("t")).longValue();
                    if (candleRepository.existsBySymbolAndTs(symbol, ts)) continue;
                    candleRepository.save(new Candle(symbol, ts,
                            ((Number) k.get("o")).doubleValue(), ((Number) k.get("h")).doubleValue(),
                            ((Number) k.get("l")).doubleValue(), ((Number) k.get("c")).doubleValue(),
                            ((Number) k.get("v")).doubleValue()));
                    saved++;
                }
                log.info("Backfill {}: {} candles", symbol, saved);
            }
            ingestNews();
            ingestSentiment();
        } catch (Exception e) {
            log.warn("Backfill failed: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 60_000)
    public void ingestCandles() {
        long now = System.currentTimeMillis();
        long from = now - 5 * 60_000;
        for (String symbol : TOP_SYMBOLS) {
            try {
                for (Map<String, Object> k : priceService.getKlines(symbol + "USDT", "1m", from, now)) {
                    long ts = ((Number) k.get("t")).longValue();
                    if (candleRepository.existsBySymbolAndTs(symbol, ts)) continue;
                    candleRepository.save(new Candle(symbol, ts,
                            ((Number) k.get("o")).doubleValue(), ((Number) k.get("h")).doubleValue(),
                            ((Number) k.get("l")).doubleValue(), ((Number) k.get("c")).doubleValue(),
                            ((Number) k.get("v")).doubleValue()));
                }
            } catch (Exception ignored) {
            }
        }
    }

    @Scheduled(fixedDelay = 300_000)
    public void ingestNews() {
        try {
            long now = System.currentTimeMillis();
            for (Map<String, String> item : newsService.getCryptoNews()) {
                String link = item.getOrDefault("link", "");
                String hash = sha256(link);
                if (eventRepository.existsByUrlHash(hash)) continue;
                Event event = new Event();
                event.setTs(now);
                event.setType("news");
                event.setTitle(truncate(item.getOrDefault("title", ""), 500));
                event.setUrl(truncate(link, 1000));
                event.setSource(item.getOrDefault("source", "unknown"));
                event.setSnippet(truncate(item.getOrDefault("title", ""), 2000));
                event.setSymbolTags(String.join(",", tagSymbols(item.getOrDefault("title", ""))));
                event.setUrlHash(hash);
                eventRepository.save(event);
            }
        } catch (Exception e) {
            log.debug("News ingest skipped: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 3_600_000)
    public void ingestSentiment() {
        try {
            String body = restTemplate.getForObject("https://api.alternative.me/fng/?limit=1&format=json", String.class);
            JsonNode root = mapper.readTree(body);
            JsonNode current = root.path("data").path(0);
            if (current.isMissingNode()) return;
            String hash = sha256("sentiment:" + current.path("timestamp").asText() + ":" + current.path("value").asText());
            if (eventRepository.existsByUrlHash(hash)) return;
            Event event = new Event();
            event.setTs(System.currentTimeMillis());
            event.setType("sentiment");
            event.setTitle("Fear & Greed " + current.path("value").asText() + " (" + current.path("value_classification").asText() + ")");
            event.setSource("Alternative.me");
            event.setPayloadJson(truncate(current.toString(), 4000));
            event.setUrlHash(hash);
            eventRepository.save(event);
        } catch (Exception e) {
            log.debug("Sentiment ingest skipped: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 900_000)
    public void ingestOdds() {
        try {
            long now = System.currentTimeMillis();
            for (Market market : marketService.getAllMarkets()) {
                String hash = sha256("odds:" + market.getId() + ":" + market.getYesPercent() + ":" + (now / 900_000));
                if (eventRepository.existsByUrlHash(hash)) continue;
                Event event = new Event();
                event.setTs(now);
                event.setType("odds");
                event.setTitle(market.getEvent());
                event.setUrl(market.getSourceUrl());
                event.setSource("Polymarket");
                event.setPayloadJson("{\"yes\":" + market.getYesPercent() + ",\"no\":" + market.getNoPercent() + "}");
                event.setUrlHash(hash);
                eventRepository.save(event);
            }
        } catch (Exception e) {
            log.debug("Odds ingest skipped: {}", e.getMessage());
        }
    }

    private List<String> tagSymbols(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        Set<String> tags = new LinkedHashSet<>();
        for (String symbol : TOP_SYMBOLS) {
            if (lower.contains(symbol.toLowerCase())) tags.add(symbol);
        }
        for (Map.Entry<String, String> e : NAME_TO_SYMBOL.entrySet()) {
            if (lower.contains(e.getKey())) tags.add(e.getValue());
        }
        return new ArrayList<>(tags);
    }

    private static String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(input.hashCode());
        }
    }
}