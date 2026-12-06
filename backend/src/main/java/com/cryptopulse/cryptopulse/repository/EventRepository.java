package com.cryptopulse.cryptopulse.repository;

import com.cryptopulse.cryptopulse.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findByTsBetweenOrderByTsAsc(Long from, Long to);

    boolean existsByUrlHash(String urlHash);
}