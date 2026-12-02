package com.connect.api.job;

import com.connect.api.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    private final JobRepository jobs;
    public JobController(JobRepository jobs) { this.jobs = jobs; }

    public record JobRequest(@NotBlank @Size(max = 120) String title,
                             @Size(max = 5000) String description,
                             String category,
                             @PositiveOrZero BigDecimal budget) {}

    @GetMapping
    List<Job> open() { return jobs.findByStatusOrderByCreatedAtDesc(Job.Status.OPEN); }

    @GetMapping("/mine")
    List<Job> posted(@AuthenticationPrincipal Jwt jwt) { return jobs.findByClientIdOrderByCreatedAtDesc(CurrentUser.id(jwt)); }

    @GetMapping("/active")
    List<Job> active(@AuthenticationPrincipal Jwt jwt) { return jobs.findByFreelancerIdOrderByCreatedAtDesc(CurrentUser.id(jwt)); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Job create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody JobRequest req) {
        Job j = new Job();
        j.setClientId(CurrentUser.id(jwt));
        j.setTitle(req.title().trim());
        j.setDescription(req.description());
        j.setCategory(req.category());
        j.setBudget(req.budget());
        return jobs.save(j);
    }
}
