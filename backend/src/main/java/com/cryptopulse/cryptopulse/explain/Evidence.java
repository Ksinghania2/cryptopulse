package com.cryptopulse.cryptopulse.explain;

public class Evidence {
    private String id;
    private Long ts;
    private String type;
    private String source;
    private String title;
    private String url;
    private double score;

    public Evidence() {}

    public Evidence(String id, Long ts, String type, String source, String title, String url, double score) {
        this.id = id;
        this.ts = ts;
        this.type = type;
        this.source = source;
        this.title = title;
        this.url = url;
        this.score = score;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Long getTs() { return ts; }
    public String getType() { return type; }
    public String getSource() { return source; }
    public String getTitle() { return title; }
    public String getUrl() { return url; }
    public double getScore() { return score; }
}