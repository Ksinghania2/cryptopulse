package com.cryptopulse.stock_dashboard.config;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class ApiRateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = TimeUnit.MINUTES.toMillis(1);
    private final Cache<String, LimitWindow> windows = Caffeine.newBuilder()
            .maximumSize(20_000)
            .expireAfterAccess(10, TimeUnit.MINUTES)
            .build();
    private final int requestLimit;

    public ApiRateLimitFilter(@Value("${app.rate-limit.requests-per-minute:120}") int requestLimit) {
        this.requestLimit = Math.max(1, requestLimit);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String clientAddress = request.getRemoteAddr();
        String clientKey = clientAddress == null || clientAddress.isBlank() ? "unknown" : clientAddress;
        Decision decision = acquire(clientKey, System.currentTimeMillis());
        if (!decision.allowed()) {
            response.setHeader("Retry-After", Long.toString(Math.max(1, (decision.retryAfterMillis() + 999) / 1000)));
            response.sendError(HttpStatus.TOO_MANY_REQUESTS.value(), "API request limit exceeded.");
            return;
        }
        chain.doFilter(request, response);
    }

    boolean tryAcquire(String clientKey) {
        return acquire(clientKey, System.currentTimeMillis()).allowed();
    }

    private Decision acquire(String clientKey, long now) {
        AtomicBoolean allowed = new AtomicBoolean();
        AtomicLong retryAfterMillis = new AtomicLong(WINDOW_MILLIS);
        windows.asMap().compute(clientKey, (key, current) -> {
            if (current == null || now - current.windowStartedAt() >= WINDOW_MILLIS) {
                allowed.set(true);
                return new LimitWindow(now, 1);
            }
            if (current.requestCount() < requestLimit) {
                allowed.set(true);
                return new LimitWindow(current.windowStartedAt(), current.requestCount() + 1);
            }
            retryAfterMillis.set(Math.max(1, WINDOW_MILLIS - (now - current.windowStartedAt())));
            return current;
        });
        return new Decision(allowed.get(), retryAfterMillis.get());
    }

    private record LimitWindow(long windowStartedAt, int requestCount) {}
    private record Decision(boolean allowed, long retryAfterMillis) {}
}