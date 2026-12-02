package com.connect.api.job;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, UUID> {
    List<Job> findByStatusOrderByCreatedAtDesc(Job.Status status);
    List<Job> findByClientIdOrderByCreatedAtDesc(UUID clientId);
    List<Job> findByFreelancerIdOrderByCreatedAtDesc(UUID freelancerId);
}
