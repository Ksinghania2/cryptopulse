package com.cryptopulse.cryptopulse.model;

import jakarta.persistence.*;

@Entity
@Table(name = "briefing_subs")
public class BriefingSub {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 16)
    private String channel;

    @Column(length = 255)
    private String address;

    @Column(name = "send_hour", nullable = false)
    private Integer sendHour;

    @Column(length = 64)
    private String timezone;

    public BriefingSub() {}

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Integer getSendHour() { return sendHour; }
    public void setSendHour(Integer sendHour) { this.sendHour = sendHour; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
}