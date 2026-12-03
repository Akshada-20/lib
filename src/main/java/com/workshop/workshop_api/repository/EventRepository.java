package com.workshop.workshop_api.repository;

import com.workshop.workshop_api.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, Long> {
}
