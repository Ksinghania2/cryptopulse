package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.auth.AuthService;
import com.cryptopulse.cryptopulse.model.User;
import com.cryptopulse.cryptopulse.model.WatchlistItem;
import com.cryptopulse.cryptopulse.repository.UserRepository;
import com.cryptopulse.cryptopulse.repository.WatchlistItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final WatchlistItemRepository watchlistRepository;

    public MeController(AuthService authService, UserRepository userRepository,
                        WatchlistItemRepository watchlistRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
        this.watchlistRepository = watchlistRepository;
    }

    @GetMapping("/watchlist")
    public List<String> watchlist(@RequestHeader(value = "Authorization", required = false) String auth) {
        User user = resolveUser(auth);
        return watchlistRepository.findByUserId(user.getId()).stream()
                .map(WatchlistItem::getSymbol).collect(Collectors.toList());
    }

    @PutMapping("/watchlist")
    public List<String> updateWatchlist(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody WatchlistRequest request) {
        User user = resolveUser(auth);
        if (request.symbols() != null) {
            watchlistRepository.deleteAll(watchlistRepository.findByUserId(user.getId()));
            for (String symbol : request.symbols()) {
                watchlistRepository.save(new WatchlistItem(user.getId(), symbol.toUpperCase(Locale.ROOT)));
            }
        } else if (request.symbol() != null) {
            String symbol = request.symbol().toUpperCase(Locale.ROOT);
            boolean exists = watchlistRepository.existsByUserIdAndSymbol(user.getId(), symbol);
            if (request.watched() && !exists) {
                watchlistRepository.save(new WatchlistItem(user.getId(), symbol));
            } else if (!request.watched() && exists) {
                watchlistRepository.deleteByUserIdAndSymbol(user.getId(), symbol);
            }
        }
        return watchlistRepository.findByUserId(user.getId()).stream()
                .map(WatchlistItem::getSymbol).collect(Collectors.toList());
    }

    private User resolveUser(String auth) {
        AuthService.SessionResponse session = authService.getSession(auth);
        String address = session.address().toLowerCase(Locale.ROOT);
        return userRepository.findByWalletAddress(address).orElseGet(() ->
                userRepository.save(new User(address, System.currentTimeMillis())));
    }

    public record WatchlistRequest(List<String> symbols, String symbol, Boolean watched) {}
}