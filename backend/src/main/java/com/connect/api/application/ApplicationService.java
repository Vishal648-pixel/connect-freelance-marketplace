package com.connect.api.application;

import com.connect.api.job.Job;
import com.connect.api.job.JobRepository;
import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApplicationService {
    private static final Set<String> ALLOWED = Set.of("pdf", "doc", "docx");
    private final JobRepository jobs;
    private final JobApplicationRepository apps;
    private final Path resumeDir;

    public ApplicationService(JobRepository jobs, JobApplicationRepository apps, @Value("${app.resume-dir}") String dir) {
        this.jobs = jobs; this.apps = apps; this.resumeDir = Paths.get(dir).toAbsolutePath();
    }

    @Transactional
    public JobApplication apply(UUID jobId, UUID freelancerId, String message, MultipartFile resume) {
        Job job = jobs.findById(jobId).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Job not found"));
        if (job.getStatus() != Job.Status.OPEN) throw err(HttpStatus.CONFLICT, "Job is no longer open");
        if (job.getClientId().equals(freelancerId)) throw err(HttpStatus.FORBIDDEN, "You cannot apply to your own job");
        if (apps.existsByJobIdAndFreelancerId(jobId, freelancerId)) throw err(HttpStatus.CONFLICT, "Already applied");
        if (resume == null || resume.isEmpty()) throw err(HttpStatus.BAD_REQUEST, "Resume is required");
        String name = resume.getOriginalFilename() == null ? "resume" : resume.getOriginalFilename();
        String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1).toLowerCase() : "";
        if (!ALLOWED.contains(ext)) throw err(HttpStatus.BAD_REQUEST, "Resume must be PDF, DOC or DOCX");
        try {
            Files.createDirectories(resumeDir);
            Path target = resumeDir.resolve(UUID.randomUUID() + "." + ext);
            resume.transferTo(target);
            JobApplication a = new JobApplication();
            a.setJobId(jobId); a.setFreelancerId(freelancerId);
            a.setMessage(message); a.setResumeName(name); a.setResumePath(target.toString());
            return apps.save(a);
        } catch (IOException e) {
            throw err(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save resume");
        }
    }

    /** Client selects one applicant: job starts, other pending applicants are declined. */
    @Transactional
    public JobApplication accept(UUID applicationId, UUID clientId) {
        JobApplication a = ownedPending(applicationId, clientId);
        Job job = jobs.findById(a.getJobId()).orElseThrow();
        job.setStatus(Job.Status.IN_PROGRESS);
        job.setFreelancerId(a.getFreelancerId());
        a.setStatus(JobApplication.Status.ACCEPTED);
        for (JobApplication other : apps.findByJobIdAndStatus(job.getId(), JobApplication.Status.PENDING)) {
            if (!other.getId().equals(a.getId())) other.setStatus(JobApplication.Status.DECLINED);
        }
        return a;
    }

    @Transactional
    public JobApplication reject(UUID applicationId, UUID clientId) {
        JobApplication a = ownedPending(applicationId, clientId);
        a.setStatus(JobApplication.Status.REJECTED);
        return a;
    }

    /** Resume is readable by the applicant or the job's client only. */
    public JobApplication forResume(UUID applicationId, UUID userId) {
        JobApplication a = apps.findById(applicationId).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Not found"));
        Job job = jobs.findById(a.getJobId()).orElseThrow();
        if (!a.getFreelancerId().equals(userId) && !job.getClientId().equals(userId)) throw err(HttpStatus.FORBIDDEN, "Not allowed");
        return a;
    }

    public List<JobApplication> responsesFor(UUID clientId) {
        List<UUID> ids = jobs.findByClientIdOrderByCreatedAtDesc(clientId).stream().map(Job::getId).toList();
        return ids.isEmpty() ? List.of() : apps.findByJobIdInOrderByCreatedAtDesc(ids);
    }

    private JobApplication ownedPending(UUID applicationId, UUID clientId) {
        JobApplication a = apps.findById(applicationId).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Not found"));
        Job job = jobs.findById(a.getJobId()).orElseThrow();
        if (!job.getClientId().equals(clientId)) throw err(HttpStatus.FORBIDDEN, "Only the job's client can decide");
        if (job.getStatus() != Job.Status.OPEN || a.getStatus() != JobApplication.Status.PENDING)
            throw err(HttpStatus.CONFLICT, "This application can no longer be changed");
        return a;
    }

    private static ResponseStatusException err(HttpStatus s, String m) { return new ResponseStatusException(s, m); }
}
