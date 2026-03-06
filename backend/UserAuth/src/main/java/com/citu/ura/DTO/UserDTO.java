package com.citu.ura.DTO;

import com.citu.ura.Entity.Role;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UserDTO {
    private Long userId;
    private String username;
    private String email;
    private String avatarUrl;
    private Role role;
    private boolean isActive;
    private int warningMarks;
    private boolean isBanned;
    private LocalDateTime createdAt;
}
