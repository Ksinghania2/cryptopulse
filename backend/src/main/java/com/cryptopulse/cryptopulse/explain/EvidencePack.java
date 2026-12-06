package com.cryptopulse.cryptopulse.explain;

import java.util.List;
import java.util.Map;

public class EvidencePack {
    private final List<Evidence> events;
    private final Map<String, String> facts;
    private final Map<String, Double> numericFacts;

    public EvidencePack(List<Evidence> events, Map<String, String> facts, Map<String, Double> numericFacts) {
        this.events = events;
        this.facts = facts;
        this.numericFacts = numericFacts;
    }

    public List<Evidence> getEvents() { return events; }
    public Map<String, String> getFacts() { return facts; }
    public Map<String, Double> getNumericFacts() { return numericFacts; }
}