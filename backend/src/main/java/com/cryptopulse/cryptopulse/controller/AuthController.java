package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.auth.AuthService;
import com.cryptopulse.cryptopulse.auth.AuthService.ChallengeRequest;
import com.cryptopulse.cryptopulse.auth.AuthService.ChallengeResponse;
import com.cryptopulse.cryptopulse.auth.AuthService.SessionResponse;
import com.cryptopulse.cryptopulse.auth.AuthService.VerifyRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/challenge")
    public ChallengeResponse createChallenge(@RequestBody ChallengeRequest request) {
        return authService.createChallenge(request.address());
    }

    @PostMapping("/verify")
    public SessionResponse verifySignature(@RequestBody VerifyRequest request) {
        return authService.verifySignature(request.address(), request.signature());
    }

    @GetMapping("/session")
    public SessionResponse getSession(@RequestHeader("Authorization") String authorization) {
        return authService.getSession(authorization);
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader("Authorization") String authorization) {
        authService.revokeSession(authorization);
    }
}
