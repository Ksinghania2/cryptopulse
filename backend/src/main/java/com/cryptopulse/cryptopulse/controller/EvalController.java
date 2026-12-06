package com.cryptopulse.cryptopulse.controller;

import com.cryptopulse.cryptopulse.model.EvalRun;
import com.cryptopulse.cryptopulse.repository.EvalRunRepository;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/eval")
public class EvalController {

    private final EvalRunRepository evalRunRepository;

    public EvalController(EvalRunRepository evalRunRepository) {
        this.evalRunRepository = evalRunRepository;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        EvalRun latest = evalRunRepository.findTopByOrderByRunAtDesc();
        Map<String, Object> out = new LinkedHashMap<>();
        if (latest == null) {
            out.put("status", "no_runs");
            out.put("message", "No evaluation runs recorded yet.");
            return out;
        }
        out.put("runAt", latest.getRunAt());
        out.put("nMoves", latest.getNMoves());
        out.put("groundedness", latest.getGroundedness());
        out.put("timingHitRate", latest.getTimingHitRate());
        out.put("noCatalystRate", latest.getNoCatalystRate());
        return out;
    }
}