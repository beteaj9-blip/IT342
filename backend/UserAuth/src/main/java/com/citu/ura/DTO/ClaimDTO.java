package com.citu.ura.DTO;

import com.citu.ura.Entity.Claim;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ClaimDTO {
    private Long id;
    private Long itemId;
    private Long claimantId;
    private String claimantName;
    private String proofDescription;
    private String proofImagePath;
    private Claim.ClaimStatus status;
    private Claim.PaymentStatus paymentStatus;
    private String paymentIntentId;
    private LocalDateTime createdAt;
    private LocalDateTime lastUpdate;
}
