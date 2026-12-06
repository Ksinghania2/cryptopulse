package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.service.PriceService;
import jakarta.annotation.PreDestroy;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/prices")
public class PriceController {

    private final PriceService priceService;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(4);

    public PriceController(PriceService priceService) {
        this.priceService = priceService;
    }

    @GetMapping
    public List<Map<String, Object>> getPrices() {
        return priceService.getLivePrices();
    }

    @GetMapping("/klines")
    public List<Map<String, Object>> getKlines(
            @RequestParam String symbol,
            @RequestParam String interval,
            @RequestParam long from,
            @RequestParam long to) {
        return priceService.getKlines(symbol, interval, from, to);
    }

    @GetMapping("/top")
    public List<Map<String, Object>> getTopTickers(@RequestParam(defaultValue = "50") int limit) {
        return priceService.getTopTickers(limit);
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamPrices() {
        SseEmitter emitter = new SseEmitter(0L);
        AtomicReference<ScheduledFuture<?>> scheduledTask = new AtomicReference<>();
        Runnable cancelTask = () -> {
            ScheduledFuture<?> task = scheduledTask.get();
            if (task != null) task.cancel(false);
        };
        ScheduledFuture<?> task = scheduler.scheduleAtFixedRate(() -> {
            try {
                List<Map<String, Object>> prices = priceService.getLivePrices();
                emitter.send(SseEmitter.event().name("prices").data(prices));
            } catch (Exception e) {
                cancelTask.run();
                emitter.completeWithError(e);
            }
        }, 0, 3, TimeUnit.SECONDS);
        scheduledTask.set(task);
        emitter.onCompletion(cancelTask);
        emitter.onTimeout(() -> {
            cancelTask.run();
            emitter.complete();
        });
        emitter.onError(error -> cancelTask.run());
        return emitter;
    }

    @PreDestroy
    public void shutdownScheduler() {
        scheduler.shutdownNow();
    }
}
