package com.cryptopulse.stock_dashboard.service;

import com.cryptopulse.stock_dashboard.model.Market;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class MarketService {

    private static final String POLYMARKET_URL = "https://gamma-api.polymarket.com/markets?tag_id=21&closed=false&limit=10&order=volume24hr&ascending=false";
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<Market> getAllMarkets() {
        try {
            JsonNode response = restTemplate.getForObject(POLYMARKET_URL, JsonNode.class);
            if (response == null || !response.isArray()) {
                throw new IllegalStateException("Polymarket returned an invalid markets response.");
            }

            List<Market> markets = new ArrayList<>();
            for (JsonNode item : response) {
                JsonNode prices = parseOutcomePrices(item.path("outcomePrices"));
                if (prices == null || prices.size() < 2) continue;

                double yesPrice = prices.get(0).asDouble(Double.NaN);
                double noPrice = prices.get(1).asDouble(Double.NaN);
                if (!Double.isFinite(yesPrice) || !Double.isFinite(noPrice)) continue;

                String slug = item.path("slug").asText("");
                double volume = item.path("volume24hr").asDouble(0);
                markets.add(new Market(
                        item.path("id").asText(),
                        item.path("question").asText(),
                        (int) Math.round(yesPrice * 100),
                        (int) Math.round(noPrice * 100),
                        String.format(Locale.US, "$%,.0f", volume),
                        slug.isBlank() ? "https://polymarket.com" : "https://polymarket.com/market/" + slug,
                        item.path("updatedAt").asText(null)));
            }
            return markets;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Polymarket market data is unavailable.", exception);
        }
    }

    private JsonNode parseOutcomePrices(JsonNode value) throws Exception {
        if (value.isArray()) return value;
        if (!value.isTextual() || value.asText().isBlank()) return null;
        return objectMapper.readTree(value.asText());
    }
}