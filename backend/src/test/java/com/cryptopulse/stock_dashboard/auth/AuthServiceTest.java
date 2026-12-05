package com.cryptopulse.stock_dashboard.auth;

import org.junit.jupiter.api.Test;
import org.web3j.crypto.ECKeyPair;
import org.web3j.crypto.Keys;
import org.web3j.crypto.Sign;
import org.web3j.utils.Numeric;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AuthServiceTest {

    @Test
    void verifiesWalletSignatureIssuesSessionAndConsumesChallenge() throws Exception {
        AuthService service = new AuthService();
        ECKeyPair testKey = ECKeyPair.create(BigInteger.ONE);
        String address = "0x" + Keys.getAddress(testKey);
        AuthService.ChallengeResponse challenge = service.createChallenge(address);
        Sign.SignatureData signed = Sign.signPrefixedMessage(
                challenge.message().getBytes(StandardCharsets.UTF_8), testKey);
        byte[] signatureBytes = new byte[65];
        System.arraycopy(signed.getR(), 0, signatureBytes, 0, 32);
        System.arraycopy(signed.getS(), 0, signatureBytes, 32, 32);
        signatureBytes[64] = signed.getV()[0];

        AuthService.SessionResponse session = service.verifySignature(address, Numeric.toHexString(signatureBytes));

        assertEquals(address.toLowerCase(), session.address());
        assertEquals(address.toLowerCase(), service.getSession("Bearer " + session.token()).address());
        assertThrows(ResponseStatusException.class,
                () -> service.verifySignature(address, Numeric.toHexString(signatureBytes)));
    }
}