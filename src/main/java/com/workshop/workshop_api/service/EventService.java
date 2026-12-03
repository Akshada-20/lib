package com.workshop.workshop_api.service;

import com.workshop.workshop_api.exception.EventFullException;
import com.workshop.workshop_api.exception.EventNotFoundException;
import com.workshop.workshop_api.model.Event;
import com.workshop.workshop_api.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;

    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    public List<Event> findAll() {
        return eventRepository.findAll();
    }

    public Event findById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));
    }

    public Event create(Event event) {
        event.setRegistered(0);
        return eventRepository.save(event);
    }

    public Event update(Long id, Event updatedEvent) {
        Event existing = findById(id);
        existing.setTitle(updatedEvent.getTitle());
        existing.setVenue(updatedEvent.getVenue());
        existing.setCategory(updatedEvent.getCategory());
        existing.setCapacity(updatedEvent.getCapacity());
        return eventRepository.save(existing);
    }

    public void delete(Long id) {
        Event existing = findById(id);
        eventRepository.delete(existing);
    }

    public synchronized Event bookSeat(Long id) {
        Event event = findById(id);
        if (event.getRegistered() >= event.getCapacity()) {
            throw new EventFullException(id);
        }
        event.setRegistered(event.getRegistered() + 1);
        return eventRepository.save(event);
    }
}
