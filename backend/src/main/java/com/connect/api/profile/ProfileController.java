package com.connect.api.profile;

import com.connect.api.common.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class ProfileController {
    private final ProfileRepository repo;
    public ProfileController(ProfileRepository repo) { this.repo = repo; }

    public record ProfileRequest(String fullName, String mobile, Profile.AccountType accountType) {}

    @GetMapping
    Profile me(@AuthenticationPrincipal Jwt jwt) {
        return repo.findById(CurrentUser.id(jwt))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not set up"));
    }

    /** Creates or updates the profile; account type can be chosen only once. */
    @PutMapping
    Profile save(@AuthenticationPrincipal Jwt jwt, @RequestBody ProfileRequest req) {
        Profile p = repo.findById(CurrentUser.id(jwt)).orElseGet(() -> {
            Profile n = new Profile(); n.setId(CurrentUser.id(jwt)); return n;
        });
        p.setFullName(req.fullName());
        p.setMobile(req.mobile());
        if (p.getAccountType() == null && req.accountType() != null) p.setAccountType(req.accountType());
        return repo.save(p);
    }
}
