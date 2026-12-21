package com.gureumegidae.notification;

import org.springframework.http.HttpStatus;

public class ReminderApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ReminderApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public static ReminderApiException invalidInput(String message) {
        return new ReminderApiException(HttpStatus.BAD_REQUEST, "INVALID_INPUT", message);
    }

    public static ReminderApiException unauthorized(String message) {
        return new ReminderApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", message);
    }

    public static ReminderApiException forbidden(String message) {
        return new ReminderApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }

    public static ReminderApiException notFound(String message) {
        return new ReminderApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
    }

    public static ReminderApiException conflict(String message) {
        return new ReminderApiException(HttpStatus.CONFLICT, "CONFLICT", message);
    }
}
