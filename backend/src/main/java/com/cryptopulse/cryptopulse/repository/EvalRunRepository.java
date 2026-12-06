package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.EvalRun;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EvalRunRepository extends JpaRepository<EvalRun, Long> {
    EvalRun findTopByOrderByRunAtDesc();
}