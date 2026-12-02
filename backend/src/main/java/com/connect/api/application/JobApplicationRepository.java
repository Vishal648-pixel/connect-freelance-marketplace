package com.connect.api.application;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {
    boolean existsByJobIdAndFreelancerId(UUID jobId, UUID freelancerId);
    List<JobApplication> findByFreelancerIdOrderByCreatedAtDesc(UUID freelancerId);
    List<JobApplication> findByJobIdInOrderByCreatedAtDesc(Collection<UUID> jobIds);
    List<JobApplication> findByJobIdAndStatus(UUID jobId, JobApplication.Status status);
}
