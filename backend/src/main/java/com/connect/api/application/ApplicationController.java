package com.connect.api.application;

import com.connect.api.common.CurrentUser;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ApplicationController {
    private final ApplicationService service;
    private final JobApplicationRepository apps;
    public ApplicationController(ApplicationService service, JobApplicationRepository apps) { this.service = service; this.apps = apps; }

    @PostMapping(value = "/jobs/{jobId}/applications", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    JobApplication apply(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID jobId,
                         @RequestParam(required = false) String message, @RequestParam MultipartFile resume) {
        return service.apply(jobId, CurrentUser.id(jwt), message, resume);
    }

    @GetMapping("/applications/mine")
    List<JobApplication> mine(@AuthenticationPrincipal Jwt jwt) { return apps.findByFreelancerIdOrderByCreatedAtDesc(CurrentUser.id(jwt)); }

    @GetMapping("/responses")
    List<JobApplication> responses(@AuthenticationPrincipal Jwt jwt) { return service.responsesFor(CurrentUser.id(jwt)); }

    @PostMapping("/applications/{id}/accept")
    JobApplication accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) { return service.accept(id, CurrentUser.id(jwt)); }

    @PostMapping("/applications/{id}/reject")
    JobApplication reject(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) { return service.reject(id, CurrentUser.id(jwt)); }

    @GetMapping("/applications/{id}/resume")
    ResponseEntity<Resource> resume(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        JobApplication a = service.forResume(id, CurrentUser.id(jwt));
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + a.getResumeName().replace("\"", "") + "\"")
            .body(new FileSystemResource(Paths.get(a.getResumePath())));
    }
}
