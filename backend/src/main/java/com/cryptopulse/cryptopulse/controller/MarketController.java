package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.model.Market;
import com.cryptopulse.cryptopulse.service.MarketService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/markets")
public class MarketController {

    private final MarketService marketService;

    public MarketController(MarketService marketService) {
        this.marketService = marketService;
    }

    @GetMapping
    public List<Market> getMarkets() {
        return marketService.getAllMarkets();
    }

}
