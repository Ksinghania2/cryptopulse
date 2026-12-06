package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "eval_runs")
public class EvalRun {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "run_at", nullable = false)
    private Long runAt;

    @Column(name = "n_moves", nullable = false)
    private Integer nMoves;

    @Column(nullable = false)
    private double groundedness;

    @Column(name = "timing_hit_rate", nullable = false)
    private double timingHitRate;

    @Column(name = "no_catalyst_rate", nullable = false)
    private double noCatalystRate;

    public EvalRun() {}

    public EvalRun(Long runAt, Integer nMoves, double groundedness, double timingHitRate, double noCatalystRate) {
        this.runAt = runAt;
        this.nMoves = nMoves;
        this.groundedness = groundedness;
        this.timingHitRate = timingHitRate;
        this.noCatalystRate = noCatalystRate;
    }

    public Long getId() { return id; }
    public Long getRunAt() { return runAt; }
    public Integer getNMoves() { return nMoves; }
    public double getGroundedness() { return groundedness; }
    public double getTimingHitRate() { return timingHitRate; }
    public double getNoCatalystRate() { return noCatalystRate; }
}