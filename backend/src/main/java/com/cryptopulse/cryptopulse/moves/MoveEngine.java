package com.cryptopulse.cryptopulse.moves;

import com.cryptopulse.cryptopulse.explain.ExplainService;
import com.cryptopulse.cryptopulse.model.Move;
import com.cryptopulse.cryptopulse.repository.ExplanationRepository;
import com.cryptopulse.cryptopulse.repository.MoveRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Runs the deterministic detector on a schedule, then generates (and caches)
 * an explanation for each newly detected move.
 */
@Component
public class MoveEngine {

    private final MoveDetector detector;
    private final MoveRepository moveRepository;
    private final ExplanationRepository explanationRepository;
    private final ExplainService explainService;

    public MoveEngine(MoveDetector detector, MoveRepository moveRepository,
                      ExplanationRepository explanationRepository, ExplainService explainService) {
        this.detector = detector;
        this.moveRepository = moveRepository;
        this.explanationRepository = explanationRepository;
        this.explainService = explainService;
    }

    @Scheduled(fixedDelay = 300_000)
    public void run() {
        detector.detectAll();
        List<Move> recent = moveRepository.findTop20ByOrderByEndTsDesc();
        for (Move move : recent) {
            if (explanationRepository.findTopByMoveIdOrderByCreatedAtDesc(move.getId()) == null) {
                explainService.explain(move);
            }
        }
    }
}