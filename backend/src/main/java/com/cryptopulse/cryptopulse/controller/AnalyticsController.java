package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.service.AnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
    private final AnalyticsService analyticsService;
    public AnalyticsController(AnalyticsService analyticsService) { this.analyticsService = analyticsService; }

    @GetMapping("/correlation")
    public Map<String, Object> correlation() { return analyticsService.getCorrelation(); }

}
