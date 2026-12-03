package com.workshop.workshop_api.exception;

public class EventFullException extends RuntimeException {

    public EventFullException(String message) {
        super(message);
    }

    public EventFullException(Long id) {
        super("Event is full with id: " + id);
    }
}
