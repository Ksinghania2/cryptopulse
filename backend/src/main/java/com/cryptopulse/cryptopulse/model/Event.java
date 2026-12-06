package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "events")
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long ts;

    @Column(nullable = false, length = 32)
    private String type;

    @Column(name = "symbol_tags", length = 255)
    private String symbolTags;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(length = 1000)
    private String url;

    @Column(length = 64)
    private String source;

    @Column(length = 2000)
    private String snippet;

    @Column(name = "payload_json", length = 4000)
    private String payloadJson;

    @Column(name = "url_hash", nullable = false, length = 64, unique = true)
    private String urlHash;

    public Event() {}

    public Long getId() { return id; }
    public Long getTs() { return ts; }
    public void setTs(Long ts) { this.ts = ts; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getSymbolTags() { return symbolTags; }
    public void setSymbolTags(String symbolTags) { this.symbolTags = symbolTags; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getSnippet() { return snippet; }
    public void setSnippet(String snippet) { this.snippet = snippet; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public String getUrlHash() { return urlHash; }
    public void setUrlHash(String urlHash) { this.urlHash = urlHash; }
}