package com.gureumegidae.notification;

import java.util.function.BooleanSupplier;
import org.springframework.stereotype.Service;

/**
 * Stateless orchestrator combining Stage 1 (enqueue) and Stage 2 (claim & dispatch).
 * Reusable by both local polling workers (WorkerLifecycleRunner) and future authenticated
 * one-shot Cron triggers (V2-P3-04).
 */
@Service
public class ReminderDispatchEngine {

    private final ReminderEnqueueService enqueueService;
    private final ReminderDispatchService dispatchService;
    private final DispatchProperties properties;

    public ReminderDispatchEngine(
            ReminderEnqueueService enqueueService,
            ReminderDispatchService dispatchService,
            DispatchProperties properties) {
        this.enqueueService = enqueueService;
        this.dispatchService = dispatchService;
        this.properties = properties;
    }

    public RunSummary runOnce() {
        properties.validateLeaseInvariant();
        int enqueued = enqueueService.enqueueBatch();
        int dispatched = dispatchService.dispatchBatch();
        return new RunSummary(enqueued, dispatched);
    }

    RunSummary runOnce(BooleanSupplier canStartDelivery) {
        properties.validateLeaseInvariant();
        int enqueued = enqueueService.enqueueBatch();
        int dispatched = 0;
        while (dispatched < properties.getBatchSize() && canStartDelivery.getAsBoolean()) {
            int claimed = dispatchService.dispatchBatch(properties.getWorkerId(), 1, canStartDelivery);
            if (claimed == 0) {
                break;
            }
            dispatched += claimed;
        }
        return new RunSummary(enqueued, dispatched);
    }

    public record RunSummary(int enqueuedProcessed, int dispatchedClaimed) {
    }
}
