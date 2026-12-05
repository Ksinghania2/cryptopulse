package com.cryptopulse.stock_dashboard.service;

import com.cryptopulse.stock_dashboard.model.WhaleTransaction;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class WhaleService implements WebSocket.Listener {

    private static final Logger logger = LoggerFactory.getLogger(WhaleService.class);
    private static final String ALERTS_URL = "wss://leviathan.whale-alert.io/ws?api_key=";
    private static final int MAX_TRANSACTIONS = 50;
    private final String apiKey;
    private final ObjectMapper objectMapper;
    private final Deque<WhaleTransaction> transactions = new ArrayDeque<>();
    private final StringBuilder messageBuffer = new StringBuilder();
    private final AtomicBoolean connected = new AtomicBoolean();
    private volatile WebSocket socket;
    private volatile long lastUpdated;

    public WhaleService(@Value("${whale-alert.api-key:}") String apiKey, ObjectMapper objectMapper) {
        this.apiKey = apiKey;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    public void connectWhenConfigured() {
        if (isConfigured()) connect();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public boolean isConnected() {
        return connected.get();
    }

    public long getLastUpdated() {
        return lastUpdated;
    }

    public List<WhaleTransaction> getWhaleData() {
        synchronized (transactions) {
            return Collections.unmodifiableList(new ArrayList<>(transactions));
        }
    }

    private void connect() {
        String encodedKey = URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
        HttpClient.newHttpClient().newWebSocketBuilder()
                .buildAsync(URI.create(ALERTS_URL + encodedKey), this)
                .whenComplete((webSocket, error) -> {
                    if (error != null) {
                        connected.set(false);
                        logger.warn("Whale Alert connection failed: {}", error.getMessage());
                        scheduleReconnect();
                    } else {
                        socket = webSocket;
                    }
                });
    }

    @Override
    public void onOpen(WebSocket webSocket) {
        socket = webSocket;
        connected.set(true);
        webSocket.sendText("{\"type\":\"subscribe_alerts\",\"blockchains\":[\"bitcoin\",\"ethereum\",\"solana\"],\"min_value_usd\":1000000}", true);
        webSocket.request(1);
    }

    @Override
    public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
        synchronized (messageBuffer) {
            messageBuffer.append(data);
            if (last) {
                try {
                    addAlert(objectMapper.readTree(messageBuffer.toString()));
                } catch (Exception exception) {
                    logger.warn("Unable to parse Whale Alert message: {}", exception.getMessage());
                } finally {
                    messageBuffer.setLength(0);
                }
            }
        }
        webSocket.request(1);
        return CompletableFuture.completedFuture(null);
    }

    @Override
    public CompletionStage<?> onClose(WebSocket webSocket, int statusCode, String reason) {
        connected.set(false);
        socket = null;
        scheduleReconnect();
        return CompletableFuture.completedFuture(null);
    }

    @Override
    public void onError(WebSocket webSocket, Throwable error) {
        connected.set(false);
        socket = null;
        logger.warn("Whale Alert connection closed unexpectedly: {}", error.getMessage());
        scheduleReconnect();
    }

    @PreDestroy
    public void close() {
        WebSocket activeSocket = socket;
        if (activeSocket != null) activeSocket.sendClose(WebSocket.NORMAL_CLOSURE, "service shutdown");
    }

    private void scheduleReconnect() {
        if (isConfigured()) {
            CompletableFuture.delayedExecutor(10, TimeUnit.SECONDS).execute(this::connect);
        }
    }

    private void addAlert(JsonNode alert) {
        if (!"alert".equals(alert.path("type").asText())) return;

        String blockchain = alert.path("blockchain").asText("unknown");
        String transactionType = alert.path("transaction_type").asText("transfer");
        long timestamp = alert.path("timestamp").asLong();
        JsonNode transaction = alert.path("transaction");
        String hash = transaction.path("hash").asText("");
        String wallet = transaction.path("inputs").path(0).path("address").asText("Unknown address");

        for (JsonNode amount : alert.path("amounts")) {
            String coin = amount.path("symbol").asText("");
            String quantity = amount.path("amount").asText("");
            BigDecimal usdValue = amount.path("value_usd").decimalValue();
            if (coin.isBlank() || quantity.isBlank() || usdValue.signum() <= 0) continue;

            WhaleTransaction item = new WhaleTransaction(blockchain, coin, transactionType, quantity,
                    String.format(java.util.Locale.US, "$%,.0f", usdValue), wallet, hash, timestamp);
            synchronized (transactions) {
                transactions.addFirst(item);
                while (transactions.size() > MAX_TRANSACTIONS) transactions.removeLast();
            }
            lastUpdated = System.currentTimeMillis();
        }
    }
}