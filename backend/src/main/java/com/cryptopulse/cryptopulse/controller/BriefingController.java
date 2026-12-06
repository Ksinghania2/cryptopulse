package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.auth.AuthService;
import com.cryptopulse.cryptopulse.model.BriefingSub;
import com.cryptopulse.cryptopulse.model.Move;
import com.cryptopulse.cryptopulse.model.Explanation;
import com.cryptopulse.cryptopulse.model.User;
import com.cryptopulse.cryptopulse.repository.*;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/briefing")
public class BriefingController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final BriefingSubRepository subRepository;
    private final MoveRepository moveRepository;
    private final ExplanationRepository explanationRepository;

    public BriefingController(AuthService authService, UserRepository userRepository,
                              BriefingSubRepository subRepository, MoveRepository moveRepository,
                              ExplanationRepository explanationRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
        this.subRepository = subRepository;
        this.moveRepository = moveRepository;
        this.explanationRepository = explanationRepository;
    }

    @GetMapping("/today")
    public Map<String, Object> today(@RequestParam(defaultValue = "BTC,ETH") String coins) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (String raw : coins.split(",")) {
            String symbol = raw.trim().toUpperCase(Locale.ROOT);
            if (symbol.isBlank()) continue;
            Move move = moveRepository.findTopBySymbolOrderByEndTsDesc(symbol);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("symbol", symbol);
            if (move != null) {
                Explanation ex = explanationRepository.findTopByMoveIdOrderByCreatedAtDesc(move.getId());
                item.put("move", move);
                item.put("headline", ex != null ? ex.getHeadline() : null);
                item.put("simple", ex != null ? ex.getSimpleText() : null);
            } else {
                item.put("status", "calm");
            }
            items.add(item);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("items", items);
        out.put("generatedAt", System.currentTimeMillis());
        return out;
    }

    @PostMapping("/subscribe")
    public Map<String, Object> subscribe(@RequestHeader(value = "Authorization", required = false) String auth,
                                         @RequestBody SubscribeRequest request) {
        User user = resolveUser(auth);
        List<BriefingSub> existing = subRepository.findByUserId(user.getId());
        existing.forEach(subRepository::delete);
        BriefingSub sub = new BriefingSub();
        sub.setUserId(user.getId());
        sub.setChannel(request.channel() != null ? request.channel() : "telegram");
        sub.setAddress(request.address());
        sub.setSendHour(request.sendHour() != null ? request.sendHour() : 8);
        sub.setTimezone(request.timezone() != null ? request.timezone() : "UTC");
        subRepository.save(sub);
        return Map.of("status", "subscribed", "channel", sub.getChannel());
    }

    @DeleteMapping("/subscribe")
    public Map<String, Object> unsubscribe(@RequestHeader(value = "Authorization", required = false) String auth) {
        User user = resolveUser(auth);
        subRepository.findByUserId(user.getId()).forEach(subRepository::delete);
        return Map.of("status", "unsubscribed");
    }

    private User resolveUser(String auth) {
        AuthService.SessionResponse session = authService.getSession(auth);
        String address = session.address().toLowerCase(Locale.ROOT);
        return userRepository.findByWalletAddress(address).orElseGet(() ->
                userRepository.save(new User(address, System.currentTimeMillis())));
    }

    public record SubscribeRequest(String channel, String address, Integer sendHour, String timezone) {}
}