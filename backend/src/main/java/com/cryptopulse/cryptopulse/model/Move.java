package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "moves")
public class Move {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 32)
    private String symbol;

    @Column(name = "move_window", nullable = false, length = 16)
    private String window;

    @Column(name = "start_ts", nullable = false)
    private Long startTs;

    @Column(name = "end_ts", nullable = false)
    private Long endTs;

    @Column(name = "pct_change", nullable = false)
    private double pctChange;

    @Column(name = "z_score", nullable = false)
    private double zScore;

    @Column(name = "volume_multiple", nullable = false)
    private double volumeMultiple;

    @Column(name = "detected_at", nullable = false)
    private Long detectedAt;

    public Move() {}

    public Long getId() { return id; }
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }
    public String getWindow() { return window; }
    public void setWindow(String window) { this.window = window; }
    public Long getStartTs() { return startTs; }
    public void setStartTs(Long startTs) { this.startTs = startTs; }
    public Long getEndTs() { return endTs; }
    public void setEndTs(Long endTs) { this.endTs = endTs; }
    public double getPctChange() { return pctChange; }
    public void setPctChange(double pctChange) { this.pctChange = pctChange; }
    public double getZScore() { return zScore; }
    public void setZScore(double zScore) { this.zScore = zScore; }
    public double getVolumeMultiple() { return volumeMultiple; }
    public void setVolumeMultiple(double volumeMultiple) { this.volumeMultiple = volumeMultiple; }
    public Long getDetectedAt() { return detectedAt; }
    public void setDetectedAt(Long detectedAt) { this.detectedAt = detectedAt; }
}