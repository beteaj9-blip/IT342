package com.citu.ura.Controller;

import com.citu.ura.DTO.ClaimDTO;
import com.citu.ura.Entity.Claim;
import com.citu.ura.Entity.Item;
import com.citu.ura.Entity.User;
import com.citu.ura.Repository.ClaimRepository;
import com.citu.ura.Repository.ItemRepository;
import com.citu.ura.Repository.UserRepository;
import com.citu.ura.Service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/claims")
public class ClaimController {

    @Autowired
    private ClaimRepository claimRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailService emailService;

    @GetMapping
    public ResponseEntity<List<ClaimDTO>> getAllClaims() {
        List<ClaimDTO> claims = claimRepository.findAll().stream().map(this::convertToDto).collect(Collectors.toList());
        return ResponseEntity.ok(claims);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getClaimById(@PathVariable Long id) {
        Optional<Claim> claim = claimRepository.findById(id);
        if (claim.isPresent()) {
            return ResponseEntity.ok(convertToDto(claim.get()));
        }
        return ResponseEntity.status(404).body(Map.of("message", "Claim not found"));
    }

    @PostMapping
    public ResponseEntity<?> createClaim(@RequestBody ClaimDTO dto) {
        Optional<Item> item = itemRepository.findById(dto.getItemId());
        if (item.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid item ID"));
        }

        Optional<User> claimant = userRepository.findByUserId(dto.getClaimantId());
        if (claimant.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid claimant ID"));
        }

        Claim claim = new Claim();
        claim.setItem(item.get());
        claim.setClaimant(claimant.get());
        claim.setProofDescription(dto.getProofDescription());
        claim.setProofImagePath(dto.getProofImagePath());
        claim.setStatus(Claim.ClaimStatus.PENDING);
        claim.setPaymentStatus(Claim.PaymentStatus.NOT_APPLICABLE);

        Claim savedClaim = claimRepository.save(claim);

        try {
            String reporterEmail = item.get().getReporter().getEmail();
            emailService.sendClaimNotification(reporterEmail, item.get().getTitle(), claimant.get().getUsername());
        } catch (Exception e) {
            // Log error, continue
        }

        return ResponseEntity.ok(convertToDto(savedClaim));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateClaim(@PathVariable Long id, @RequestBody ClaimDTO dto) {
        Optional<Claim> claimOpt = claimRepository.findById(id);
        if (claimOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("message", "Claim not found"));
        }

        Claim claim = claimOpt.get();
        if (dto.getProofDescription() != null)
            claim.setProofDescription(dto.getProofDescription());
        if (dto.getProofImagePath() != null)
            claim.setProofImagePath(dto.getProofImagePath());
        if (dto.getStatus() != null)
            claim.setStatus(dto.getStatus());
        if (dto.getPaymentStatus() != null)
            claim.setPaymentStatus(dto.getPaymentStatus());
        if (dto.getPaymentIntentId() != null)
            claim.setPaymentIntentId(dto.getPaymentIntentId());

        Claim updatedClaim = claimRepository.save(claim);
        return ResponseEntity.ok(convertToDto(updatedClaim));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteClaim(@PathVariable Long id) {
        if (!claimRepository.existsById(id)) {
            return ResponseEntity.status(404).body(Map.of("message", "Claim not found"));
        }
        claimRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Claim deleted successfully"));
    }

    private ClaimDTO convertToDto(Claim claim) {
        ClaimDTO dto = new ClaimDTO();
        dto.setId(claim.getId());
        dto.setItemId(claim.getItem().getId());
        dto.setClaimantId(claim.getClaimant().getUserId());
        dto.setClaimantName(claim.getClaimant().getUsername());
        dto.setProofDescription(claim.getProofDescription());
        dto.setProofImagePath(claim.getProofImagePath());
        dto.setStatus(claim.getStatus());
        dto.setPaymentStatus(claim.getPaymentStatus());
        dto.setPaymentIntentId(claim.getPaymentIntentId());
        dto.setCreatedAt(claim.getCreatedAt());
        dto.setLastUpdate(claim.getLastUpdate());
        return dto;
    }
}
