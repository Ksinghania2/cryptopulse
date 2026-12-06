package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.BriefingSub;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BriefingSubRepository extends JpaRepository<BriefingSub, Long> {
    List<BriefingSub> findByUserId(Long userId);

    List<BriefingSub> findBySendHour(Integer sendHour);
}