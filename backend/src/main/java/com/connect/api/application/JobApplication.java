package com.connect.api.application;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_job_applications",
       uniqueConstraints = @UniqueConstraint(columnNames = {"jobId", "freelancerId"}))
public class JobApplication {
    public enum Status { PENDING, ACCEPTED, REJECTED, DECLINED }

    @Id @GeneratedValue private UUID id;
    @Column(nullable = false) private UUID jobId;
    @Column(nullable = false) private UUID freelancerId;
    @Column(columnDefinition = "text") private String message;
    private String resumePath;
    private String resumeName;
    @Enumerated(EnumType.STRING) private Status status = Status.PENDING;
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public UUID getJobId() { return jobId; } public void setJobId(UUID v) { jobId = v; }
    public UUID getFreelancerId() { return freelancerId; } public void setFreelancerId(UUID v) { freelancerId = v; }
    public String getMessage() { return message; } public void setMessage(String v) { message = v; }
    public String getResumePath() { return resumePath; } public void setResumePath(String v) { resumePath = v; }
    public String getResumeName() { return resumeName; } public void setResumeName(String v) { resumeName = v; }
    public Status getStatus() { return status; } public void setStatus(Status v) { status = v; }
    public Instant getCreatedAt() { return createdAt; }
}
