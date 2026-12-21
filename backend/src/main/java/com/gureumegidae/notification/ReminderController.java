package com.gureumegidae.notification;

import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for V2 Web Push reminder subscriptions (docs/openapi/v2-reminders-openapi.yaml).
 */
@RestController
@RequestMapping("/api/v1/reminders")
public class ReminderController {

    private final PushSubscriptionService service;

    public ReminderController(PushSubscriptionService service) {
        this.service = service;
    }

    @GetMapping("/config")
    public ResponseEntity<ReminderDtos.ReminderConfigResponse> config() {
        return ResponseEntity.ok(service.getPublicConfig());
    }

    @PostMapping
    public ResponseEntity<ReminderDtos.ReminderRegistrationResponse> register(
            @RequestBody ReminderDtos.CreateReminderRequest request) {
        PushSubscriptionService.RegistrationResult result = service.register(request);
        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.body());
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ReminderDtos.ReminderSummaryResponse> update(
            @PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody ReminderDtos.UpdateReminderRequest request) {
        return ResponseEntity.ok(service.update(id, authorization, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        service.unsubscribe(id, authorization);
        return ResponseEntity.noContent().build();
    }
}
