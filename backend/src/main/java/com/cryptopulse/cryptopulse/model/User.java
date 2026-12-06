package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "wallet_address", nullable = false, length = 64, unique = true)
    private String walletAddress;

    @Column(name = "created_at", nullable = false)
    private Long createdAt;

    public User() {}

    public User(String walletAddress, Long createdAt) {
        this.walletAddress = walletAddress;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getWalletAddress() { return walletAddress; }
    public void setWalletAddress(String walletAddress) { this.walletAddress = walletAddress; }
    public Long getCreatedAt() { return createdAt; }
    public void setCreatedAt(Long createdAt) { this.createdAt = createdAt; }
}