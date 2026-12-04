package com.workshop.workshop_api;

import com.workshop.workshop_api.exception.EventFullException;
import com.workshop.workshop_api.exception.EventNotFoundException;
import com.workshop.workshop_api.exception.GlobalExceptionHandler;
import com.workshop.workshop_api.service.EventService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class EventErrorHandlingTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private EventService eventService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void exceptionsExtendRuntimeException() {
        assertInstanceOf(RuntimeException.class, new EventNotFoundException(1L));
        assertInstanceOf(RuntimeException.class, new EventFullException("Event is full"));
    }

    @Test
    void eventServiceThrowsEventNotFoundExceptionWhenMissing() {
        EventNotFoundException ex = assertThrows(EventNotFoundException.class, () -> eventService.findById(999L));
        assertEquals("Event not found with id: 999", ex.getMessage());
    }

    @Test
    void getEventByIdReturns404JsonWhenNotFound() throws Exception {
        mockMvc.perform(get("/api/events/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Event not found with id: 999"));
    }

    @Test
    void getEventByIdReturns200WhenFound() throws Exception {
        mockMvc.perform(get("/api/events/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void createEventReturns400JsonWithValidationMessages() throws Exception {
        String invalidBody = """
                {
                  "title": "",
                  "venue": "Main Hall",
                  "category": "Tech",
                  "capacity": 0
                }
                """;

        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(containsString("Title is required")))
                .andExpect(jsonPath("$.error").value(containsString("Capacity must be at least 1")));
    }

    @Test
    void eventFullExceptionReturns409Json() throws Exception {
        MockMvc standalone = MockMvcBuilders.standaloneSetup(new FullEventDummyController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        standalone.perform(get("/test/full"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Event is full"));
    }

    @Test
    void unhandledExceptionReturns500WithoutLeakingInternalMessage() throws Exception {
        MockMvc standalone = MockMvcBuilders.standaloneSetup(new FullEventDummyController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        standalone.perform(get("/test/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error").value("An unexpected error occurred"));
    }

    @Test
    void malformedJsonReturns400WithoutLeakingDetails() throws Exception {
        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid request body"));
    }

    @Test
    void invalidPathIdTypeReturns400() throws Exception {
        mockMvc.perform(get("/api/events/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid parameter value for: id"));
    }

    @RestController
    static class FullEventDummyController {
        @GetMapping("/test/full")
        public void full() {
            throw new EventFullException("Event is full");
        }

        @GetMapping("/test/boom")
        public void boom() {
            throw new IllegalStateException("internal database secret details");
        }
    }
}
