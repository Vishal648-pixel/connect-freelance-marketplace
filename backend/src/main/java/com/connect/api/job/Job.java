package com.connect.api.job;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_jobs")
public class Job {
    public enum Status { OPEN, IN_PROGRESS, COMPLETED }

    @Id @GeneratedValue private UUID id;
    @Column(nullable = false) private UUID clientId;
    private UUID freelancerId;
    @Column(nullable = false) private String title;
    @Column(columnDefinition = "text") private String description;
    private String category;
    private BigDecimal budget;
    @Enumerated(EnumType.STRING) private Status status = Status.OPEN;
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public UUID getClientId() { return clientId; } public void setClientId(UUID v) { clientId = v; }
    public UUID getFreelancerId() { return freelancerId; } public void setFreelancerId(UUID v) { freelancerId = v; }
    public String getTitle() { return title; } public void setTitle(String v) { title = v; }
    public String getDescription() { return description; } public void setDescription(String v) { description = v; }
    public String getCategory() { return category; } public void setCategory(String v) { category = v; }
    public BigDecimal getBudget() { return budget; } public void setBudget(BigDecimal v) { budget = v; }
    public Status getStatus() { return status; } public void setStatus(Status v) { status = v; }
    public Instant getCreatedAt() { return createdAt; }
}
