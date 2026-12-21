package com.gureumegidae.notification;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ReminderController.class)
@Import({ApiExceptionHandler.class, WebCorsConfig.class})
class ReminderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PushSubscriptionService service;

    @Test
    void configReturnsPublicFlagAndKeyOnly() throws Exception {
        when(service.getPublicConfig())
                .thenReturn(new ReminderDtos.ReminderConfigResponse(true, "BPubKeySyntheticValue"));

        mockMvc.perform(get("/api/v1/reminders/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pushEnabled").value(true))
                .andExpect(jsonPath("$.vapidPublicKey").value("BPubKeySyntheticValue"));
    }

    @Test
    void registerReturns201ForNewAnd200ForReregister() throws Exception {
        UUID id = UUID.fromString("11111111-1111-1111-1111-111111111111");
        var resp = new ReminderDtos.ReminderRegistrationResponse(
                id, "21:00", "Asia/Seoul", true, "canary-manage-token-value", Instant.parse("2026-12-21T12:00:00Z"));
        when(service.register(any())).thenReturn(new PushSubscriptionService.RegistrationResult(true, resp));

        String body = """
                {
                  "endpoint": "https://fcm.googleapis.com/fcm/send/canary-endpoint-1",
                  "keys": {
                    "p256dh": "%s",
                    "auth": "%s"
                  },
                  "remindTime": "21:00",
                  "timeZone": "Asia/Seoul"
                }
                """.formatted(ReminderInputValidatorTest.validP256dh(), ReminderInputValidatorTest.validAuth());

        mockMvc.perform(post("/api/v1/reminders").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.manageToken").value("canary-manage-token-value"));

        when(service.register(any())).thenReturn(new PushSubscriptionService.RegistrationResult(false, resp));
        mockMvc.perform(post("/api/v1/reminders").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()));
    }

    @Test
    void rejectsUnknownSensitiveFieldsWithoutEchoingThemInLogsOrResponse() throws Exception {
        Logger handlerLogger = (Logger) LoggerFactory.getLogger(ApiExceptionHandler.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        handlerLogger.addAppender(appender);
        try {
            String canaryName = "SYNTHETIC_PRIVATE_NAME_999";
            String canaryEndpoint = "https://fcm.googleapis.com/fcm/send/CANARY_EP_999";
            String payload = """
                    {
                      "endpoint": "%s",
                      "keys": {"p256dh": "%s", "auth": "%s"},
                      "remindTime": "21:00",
                      "timeZone": "Asia/Seoul",
                      "name": "%s"
                    }
                    """.formatted(
                    canaryEndpoint,
                    ReminderInputValidatorTest.validP256dh(),
                    ReminderInputValidatorTest.validAuth(),
                    canaryName);

            mockMvc.perform(post("/api/v1/reminders").contentType(MediaType.APPLICATION_JSON).content(payload))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.code").value("INVALID_INPUT"))
                    .andExpect(result -> {
                        String respBody = result.getResponse().getContentAsString();
                        if (respBody.contains(canaryName) || respBody.contains(canaryEndpoint)) {
                            throw new AssertionError("Error response leaked sensitive request data");
                        }
                    });

            for (ILoggingEvent event : appender.list) {
                String msg = event.getFormattedMessage();
                if (msg.contains(canaryName) || msg.contains(canaryEndpoint)) {
                    throw new AssertionError("Log output leaked sensitive request data: " + msg);
                }
            }
        } finally {
            handlerLogger.detachAppender(appender);
        }
    }

    @Test
    void updateAndDeletePropagate401_403_404_409And204() throws Exception {
        UUID id = UUID.fromString("22222222-2222-2222-2222-222222222222");
        when(service.update(eq(id), eq(null), any()))
                .thenThrow(ReminderApiException.unauthorized("Authorization header is required"));
        mockMvc.perform(patch("/api/v1/reminders/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remindTime\":\"22:00\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        when(service.update(eq(id), eq("Bearer wrong"), any()))
                .thenThrow(ReminderApiException.forbidden("Invalid manage token"));
        mockMvc.perform(patch("/api/v1/reminders/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer wrong")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remindTime\":\"22:00\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));

        when(service.update(eq(id), eq("Bearer valid"), any()))
                .thenThrow(ReminderApiException.conflict("Subscription is inactive or expired"));
        mockMvc.perform(patch("/api/v1/reminders/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remindTime\":\"22:00\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("CONFLICT"));

        doThrow(ReminderApiException.notFound("Subscription not found"))
                .when(service)
                .unsubscribe(eq(id), eq("Bearer missing"));
        mockMvc.perform(delete("/api/v1/reminders/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer missing"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));

        UUID okId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        mockMvc.perform(delete("/api/v1/reminders/" + okId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer ok-token"))
                .andExpect(status().isNoContent());
    }

    @Test
    void corsAllowsConfiguredOriginsAndRejectsUnlistedOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/reminders")
                        .header(HttpHeaders.ORIGIN, "https://gureume-gidae.vercel.app")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://gureume-gidae.vercel.app"));

        mockMvc.perform(options("/api/v1/reminders")
                        .header(HttpHeaders.ORIGIN, "https://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden());
    }
}
