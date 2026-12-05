package com.cryptopulse.stock_dashboard.model;

public class WhaleTransaction {
    private String blockchain;
    private String coinSymbol;
    private String type;
    private String amount;
    private String usdValue;
    private String walletAddress;
    private String transactionHash;
    private long timestamp;

    public WhaleTransaction(String blockchain, String coinSymbol, String type, String amount, String usdValue,
                            String walletAddress, String transactionHash, long timestamp) {
        this.blockchain = blockchain;
        this.coinSymbol = coinSymbol;
        this.type = type;
        this.amount = amount;
        this.usdValue = usdValue;
        this.walletAddress = walletAddress;
        this.transactionHash = transactionHash;
        this.timestamp = timestamp;
    }

    public String getBlockchain() { return blockchain; }
    public String getCoinSymbol() { return coinSymbol; }
    public String getType() { return type; }
    public String getAmount() { return amount; }
    public String getUsdValue() { return usdValue; }
    public String getWalletAddress() { return walletAddress; }
    public String getTransactionHash() { return transactionHash; }
    public long getTimestamp() { return timestamp; }
}