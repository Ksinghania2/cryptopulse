package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.Candle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandleRepository extends JpaRepository<Candle, Long> {
    List<Candle> findBySymbolOrderByTsAsc(String symbol);

    List<Candle> findBySymbolAndTsBetweenOrderByTsAsc(String symbol, Long from, Long to);

    boolean existsBySymbolAndTs(String symbol, Long ts);
}