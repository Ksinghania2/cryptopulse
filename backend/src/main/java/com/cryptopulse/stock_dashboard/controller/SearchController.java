package com.cryptopulse.stock_dashboard.controller;

import com.cryptopulse.stock_dashboard.service.SearchService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public List<Map<String, Object>> search(@RequestParam String q) {
        return searchService.search(q);
    }
}