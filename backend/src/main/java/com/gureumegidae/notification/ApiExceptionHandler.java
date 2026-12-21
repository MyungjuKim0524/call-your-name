package com.gureumegidae.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Centralized error mapping that never leaks stack traces, SQL errors, endpoints, keys, or tokens.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ReminderApiException.class)
    public ResponseEntity<ReminderDtos.ErrorResponse> handleApiException(ReminderApiException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(ReminderDtos.ErrorResponse.of(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class,
        HttpMediaTypeNotSupportedException.class
    })
    public ResponseEntity<ReminderDtos.ErrorResponse> handleBadRequest(Exception ex) {
        log.warn("event=request_rejected code=INVALID_INPUT reason={}", ex.getClass().getSimpleName());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ReminderDtos.ErrorResponse.of("INVALID_INPUT", "Invalid reminder request"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ReminderDtos.ErrorResponse> handleUnexpected(Exception ex) {
        log.error("event=internal_error type={}", ex.getClass().getSimpleName());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ReminderDtos.ErrorResponse.of("INTERNAL_ERROR", "Internal server error"));
    }
}
