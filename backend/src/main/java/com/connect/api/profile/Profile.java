package com.connect.api.profile;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "app_profiles")
public class Profile {
    @Id private UUID id;
    private String fullName;
    private String mobile;
    @Enumerated(EnumType.STRING) private AccountType accountType;

    public enum AccountType { FREELANCER, EMPLOYEE }
    public UUID getId() { return id; } public void setId(UUID id) { this.id = id; }
    public String getFullName() { return fullName; } public void setFullName(String v) { fullName = v; }
    public String getMobile() { return mobile; } public void setMobile(String v) { mobile = v; }
    public AccountType getAccountType() { return accountType; } public void setAccountType(AccountType v) { accountType = v; }
}
