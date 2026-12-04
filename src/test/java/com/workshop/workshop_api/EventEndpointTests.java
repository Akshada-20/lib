package com.workshop.workshop_api;

import com.workshop.workshop_api.exception.EventFullException;
import com.workshop.workshop_api.model.Event;
import com.workshop.workshop_api.service.EventService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class EventEndpointTests {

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
    void listEventsReturnsSeededEvents() throws Exception {
        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(6))))
                .andExpect(jsonPath("$[0].id").exists())
                .andExpect(jsonPath("$[0].title").isNotEmpty());
    }

    @Test
    void updateEventUpdatesFieldsAndPreservesRegistered() throws Exception {
        Event created = eventService.create(new Event("Original Title", "Room A", "Tech", 10));
        eventService.bookSeat(created.getId());

        String updateBody = """
                {
                  "title": "Updated Title",
                  "venue": "Room B",
                  "category": "Workshop",
                  "capacity": 25
                }
                """;

        mockMvc.perform(put("/api/events/" + created.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(created.getId()))
                .andExpect(jsonPath("$.title").value("Updated Title"))
                .andExpect(jsonPath("$.venue").value("Room B"))
                .andExpect(jsonPath("$.category").value("Workshop"))
                .andExpect(jsonPath("$.capacity").value(25))
                .andExpect(jsonPath("$.registered").value(1));
    }

    @Test
    void updateEventValidatesInput() throws Exception {
        Event created = eventService.create(new Event("Valid Event", "Hall 1", "Tech", 15));

        String invalidBody = """
                {
                  "title": "",
                  "venue": "",
                  "category": "Tech",
                  "capacity": 0
                }
                """;

        mockMvc.perform(put("/api/events/" + created.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(containsString("Title is required")))
                .andExpect(jsonPath("$.error").value(containsString("Venue is required")))
                .andExpect(jsonPath("$.error").value(containsString("Capacity must be at least 1")));
    }

    @Test
    void deleteEventReturns204AndRemovesEvent() throws Exception {
        Event created = eventService.create(new Event("Temp Event", "Room C", "Club", 10));

        mockMvc.perform(delete("/api/events/" + created.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/events/" + created.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteMissingEventReturns404() throws Exception {
        mockMvc.perform(delete("/api/events/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Event not found with id: 99999"));
    }

    @Test
    void bookSeatIncrementsRegisteredAndThrows409WhenFull() throws Exception {
        Event created = eventService.create(new Event("Limited Event", "Lab 1", "Tech", 1));

        mockMvc.perform(post("/api/events/" + created.getId() + "/book"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registered").value(1));

        mockMvc.perform(post("/api/events/" + created.getId() + "/book"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Event is full with id: " + created.getId()));
    }

    @Test
    void bookSeatIsSynchronizedForConcurrentRequests() throws Exception {
        Event created = eventService.create(new Event("Last Seat Event", "Lab 2", "Tech", 1));
        int threadCount = 8;
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        AtomicInteger successCount = new AtomicInteger();
        AtomicInteger fullCount = new AtomicInteger();

        try (ExecutorService executor = Executors.newFixedThreadPool(threadCount)) {
            List<Callable<Void>> tasks = new ArrayList<>();
            for (int i = 0; i < threadCount; i++) {
                tasks.add(() -> {
                    readyLatch.countDown();
                    startLatch.await();
                    try {
                        eventService.bookSeat(created.getId());
                        successCount.incrementAndGet();
                    } catch (EventFullException ex) {
                        fullCount.incrementAndGet();
                    }
                    return null;
                });
            }

            List<Future<Void>> futures = new ArrayList<>();
            for (Callable<Void> task : tasks) {
                futures.add(executor.submit(task));
            }
            readyLatch.await();
            startLatch.countDown();

            for (Future<Void> future : futures) {
                future.get();
            }
        }

        assertEquals(1, successCount.get());
        assertEquals(threadCount - 1, fullCount.get());
        assertEquals(1, eventService.findById(created.getId()).getRegistered());
    }

    @Test
    void createEventForcesRegisteredToZeroAndTrimsFields() throws Exception {
        String createBody = """
                {
                  "title": "  AI Study Jam  ",
                  "venue": "  Room 302  ",
                  "category": "  Tech  ",
                  "capacity": 20,
                  "registered": 15
                }
                """;

        mockMvc.perform(post("/api/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("AI Study Jam"))
                .andExpect(jsonPath("$.venue").value("Room 302"))
                .andExpect(jsonPath("$.category").value("Tech"))
                .andExpect(jsonPath("$.capacity").value(20))
                .andExpect(jsonPath("$.registered").value(0));
    }

    @Test
    void updateEventRejectsCapacityBelowRegisteredSeats() throws Exception {
        Event created = eventService.create(new Event("Capacity Guard Event", "Hall 2", "Tech", 5));
        eventService.bookSeat(created.getId());
        eventService.bookSeat(created.getId());

        String updateBody = """
                {
                  "title": "Capacity Guard Event",
                  "venue": "Hall 2",
                  "category": "Tech",
                  "capacity": 1
                }
                """;

        mockMvc.perform(put("/api/events/" + created.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Capacity cannot be less than registered seats (2)"));
    }
}
