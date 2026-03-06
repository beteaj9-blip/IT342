package com.citu.ura.Repository;

import com.citu.ura.Entity.Claim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {
    List<Claim> findByClaimant_UserId(Long userId);
    List<Claim> findByItem_Id(Long itemId);
}
