package com.workshop.workshop_api.exception;

public class InvalidEventOperationException extends RuntimeException {

    public InvalidEventOperationException(String message) {
        super(message);
    }
}
