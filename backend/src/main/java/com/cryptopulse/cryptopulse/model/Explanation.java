package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "explanations")
public class Explanation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "move_id", nullable = false)
    private Long moveId;

    @Column(length = 500)
    private String headline;

    @Column(name = "simple_text", length = 4000)
    private String simpleText;

    @Column(name = "pro_text", length = 4000)
    private String proText;

    @Column(name = "drivers_json", length = 4000)
    private String driversJson;

    @Column(length = 16)
    private String confidence;

    @Column(length = 64)
    private String model;

    @Column(name = "created_at", nullable = false)
    private Long createdAt;

    @Column(name = "evidence_ids", length = 1000)
    private String evidenceIds;

    public Explanation() {}

    public Long getId() { return id; }
    public Long getMoveId() { return moveId; }
    public void setMoveId(Long moveId) { this.moveId = moveId; }
    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }
    public String getSimpleText() { return simpleText; }
    public void setSimpleText(String simpleText) { this.simpleText = simpleText; }
    public String getProText() { return proText; }
    public void setProText(String proText) { this.proText = proText; }
    public String getDriversJson() { return driversJson; }
    public void setDriversJson(String driversJson) { this.driversJson = driversJson; }
    public String getConfidence() { return confidence; }
    public void setConfidence(String confidence) { this.confidence = confidence; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public Long getCreatedAt() { return createdAt; }
    public void setCreatedAt(Long createdAt) { this.createdAt = createdAt; }
    public String getEvidenceIds() { return evidenceIds; }
    public void setEvidenceIds(String evidenceIds) { this.evidenceIds = evidenceIds; }
}