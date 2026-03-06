package com.citu.ura.Controller;

import com.citu.ura.DTO.UserDTO;
import com.citu.ura.Entity.Role;
import com.citu.ura.Entity.User;
import com.citu.ura.Repository.ItemRepository;
import com.citu.ura.Repository.UserRepository;
import com.citu.ura.Utils.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/admin")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private JwtUtils jwtService;

    // Helper method to verify admin access
    private boolean isAdmin(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return false;
        }
        try {
            String token = authorizationHeader.substring(7);
            String username = jwtService.extractUsername(token);
            Optional<User> userOpt = userRepository.findByUsername(username);
            return userOpt.isPresent() && userOpt.get().getRole() == Role.ADMIN;
        } catch (Exception e) {
            return false;
        }
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers(@RequestHeader("Authorization") String authorizationHeader) {
        if (!isAdmin(authorizationHeader)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden - Admin access required"));
        }

        List<UserDTO> users = userRepository.findAll().stream().map(u -> {
            UserDTO dto = new UserDTO();
            dto.setUserId(u.getUserId());
            dto.setUsername(u.getUsername());
            dto.setEmail(u.getEmail());
            dto.setAvatarUrl(u.getAvatarUrl());
            dto.setRole(u.getRole());
            dto.setActive(u.isActive());
            dto.setWarningMarks(u.getWarningMarks());
            dto.setBanned(u.isBanned());
            dto.setCreatedAt(u.getCreatedAt());
            return dto;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(users);
    }

    @PostMapping("/users/{userId}/warn")
    public ResponseEntity<?> warnUser(@PathVariable Long userId,
            @RequestHeader("Authorization") String authorizationHeader) {
        if (!isAdmin(authorizationHeader)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden - Admin access required"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        User user = userOpt.get();
        // Prevent warning other admins
        if (user.getRole() == Role.ADMIN) {
            return ResponseEntity.status(400).body(Map.of("message", "Cannot warn another admin"));
        }

        user.setWarningMarks(user.getWarningMarks() + 1);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "User warned successfully", "warningMarks", user.getWarningMarks()));
    }

    @PostMapping("/users/{userId}/ban")
    public ResponseEntity<?> toggleBanUser(@PathVariable Long userId,
            @RequestHeader("Authorization") String authorizationHeader) {
        if (!isAdmin(authorizationHeader)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden - Admin access required"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        User user = userOpt.get();
        // Prevent banning other admins
        if (user.getRole() == Role.ADMIN) {
            return ResponseEntity.status(400).body(Map.of("message", "Cannot ban another admin"));
        }

        user.setBanned(!user.isBanned()); // Toggle status
        userRepository.save(user);

        String action = user.isBanned() ? "banned" : "unbanned";
        return ResponseEntity.ok(Map.of("message", "User " + action + " successfully", "isBanned", user.isBanned()));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<?> deleteItem(@PathVariable Long itemId,
            @RequestHeader("Authorization") String authorizationHeader) {
        if (!isAdmin(authorizationHeader)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden - Admin access required"));
        }

        if (!itemRepository.existsById(itemId)) {
            return ResponseEntity.notFound().build();
        }

        itemRepository.deleteById(itemId);
        return ResponseEntity.ok(Map.of("message", "Post deleted successfully"));
    }
}
