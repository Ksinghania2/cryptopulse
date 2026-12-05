package com.cryptopulse.stock_dashboard.auth;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.web3j.crypto.Keys;
import org.web3j.crypto.Sign;
import org.web3j.utils.Numeric;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

@Service
public class AuthService {

    private static final long CHALLENGE_TTL_MINUTES = 5;
    private static final long SESSION_TTL_HOURS = 12;
    private static final SecureRandom RANDOM = new SecureRandom();
    private final Cache<String, Challenge> challenges = Caffeine.newBuilder()
            .maximumSize(20_000)
            .expireAfterWrite(CHALLENGE_TTL_MINUTES, TimeUnit.MINUTES)
            .build();
    private final Cache<String, Session> sessions = Caffeine.newBuilder()
            .maximumSize(50_000)
            .expireAfterWrite(SESSION_TTL_HOURS, TimeUnit.HOURS)
            .build();

    public ChallengeResponse createChallenge(String address) {
        String normalizedAddress = normalizeAddress(address);
        String nonce = randomToken(24);
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plusSeconds(CHALLENGE_TTL_MINUTES * 60);
        String message = "CryptoPulse wallet sign-in\n"
                + "Address: " + normalizedAddress + "\n"
                + "Nonce: " + nonce + "\n"
                + "Issued At: " + issuedAt + "\n"
                + "Expiration Time: " + expiresAt;
        challenges.put(normalizedAddress, new Challenge(message, expiresAt));
        return new ChallengeResponse(message, expiresAt.toString());
    }

    public SessionResponse verifySignature(String address, String signature) {
        String normalizedAddress = normalizeAddress(address);
        Challenge challenge = challenges.asMap().remove(normalizedAddress);
        if (challenge == null || Instant.now().isAfter(challenge.expiresAt())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign-in challenge is missing or expired.");
        }

        try {
            byte[] signatureBytes = Numeric.hexStringToByteArray(signature);
            if (signatureBytes.length != 65) throw new IllegalArgumentException("Invalid signature length.");
            Sign.SignatureData signatureData = new Sign.SignatureData(
                    new byte[]{signatureBytes[64]},
                    Arrays.copyOfRange(signatureBytes, 0, 32),
                    Arrays.copyOfRange(signatureBytes, 32, 64));
            BigInteger publicKey = Sign.signedPrefixedMessageToKey(
                    challenge.message().getBytes(StandardCharsets.UTF_8), signatureData);
            String recoveredAddress = "0x" + Keys.getAddress(publicKey);
            if (!normalizedAddress.equalsIgnoreCase(recoveredAddress)) {
                throw new IllegalArgumentException("Signature does not match the requested address.");
            }
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wallet signature is invalid.", exception);
        }

        String token = randomToken(32);
        Instant expiresAt = Instant.now().plusSeconds(SESSION_TTL_HOURS * 3600);
        sessions.put(token, new Session(normalizedAddress, expiresAt));
        return new SessionResponse(token, normalizedAddress, expiresAt.toString());
    }

    public SessionResponse getSession(String authorization) {
        String token = parseBearerToken(authorization);
        Session session = sessions.getIfPresent(token);
        if (session == null || Instant.now().isAfter(session.expiresAt())) {
            sessions.invalidate(token);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wallet session is missing or expired.");
        }
        return new SessionResponse(token, session.address(), session.expiresAt().toString());
    }

    public void revokeSession(String authorization) {
        sessions.invalidate(parseBearerToken(authorization));
    }

    private String normalizeAddress(String address) {
        if (address == null || !address.matches("(?i)^0x[0-9a-f]{40}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid EVM wallet address is required.");
        }
        return address.toLowerCase(Locale.ROOT);
    }

    private String parseBearerToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || authorization.length() <= 7) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "A bearer session token is required.");
        }
        return authorization.substring(7).trim();
    }

    private String randomToken(int byteLength) {
        byte[] bytes = new byte[byteLength];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private record Challenge(String message, Instant expiresAt) {}
    private record Session(String address, Instant expiresAt) {}

    public record ChallengeResponse(String message, String expiresAt) {}
    public record SessionResponse(String token, String address, String expiresAt) {}
    public record ChallengeRequest(String address) {}
    public record VerifyRequest(String address, String signature) {}
}