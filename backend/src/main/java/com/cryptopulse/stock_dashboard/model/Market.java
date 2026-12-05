package com.cryptopulse.stock_dashboard.model;

public class Market {

    private String id;
    private String event;
    private int yesPercent;
    private int noPercent;
    private String volume;
    private String sourceUrl;
    private String updatedAt;

    public Market() {
    }

    public Market(String id, String event, int yesPercent, int noPercent, String volume, String sourceUrl, String updatedAt) {
        this.id = id;
        this.event = event;
        this.yesPercent = yesPercent;
        this.noPercent = noPercent;
        this.volume = volume;
        this.sourceUrl = sourceUrl;
        this.updatedAt = updatedAt;
    }

    public String getId() { return id; }
    public String getEvent() { return event; }
    public int getYesPercent() { return yesPercent; }
    public int getNoPercent() { return noPercent; }
    public String getVolume() { return volume; }
    public String getSourceUrl() { return sourceUrl; }
    public String getUpdatedAt() { return updatedAt; }
}