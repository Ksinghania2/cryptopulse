package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.Explanation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExplanationRepository extends JpaRepository<Explanation, Long> {
    Explanation findTopByMoveIdOrderByCreatedAtDesc(Long moveId);
}