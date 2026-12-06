package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.Move;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MoveRepository extends JpaRepository<Move, Long> {
    List<Move> findBySymbolOrderByEndTsDesc(String symbol);

    List<Move> findTop20BySymbolOrderByEndTsDesc(String symbol);

    List<Move> findTop20ByOrderByEndTsDesc();

    Move findTopBySymbolOrderByEndTsDesc(String symbol);

    Move findTopBySymbolAndWindowOrderByEndTsDesc(String symbol, String window);

    boolean existsBySymbolAndWindowAndEndTs(String symbol, String window, Long endTs);
}