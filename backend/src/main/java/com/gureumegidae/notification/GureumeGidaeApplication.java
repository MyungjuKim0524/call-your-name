package com.gureumegidae.notification;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(DispatchProperties.class)
public class GureumeGidaeApplication {

    public static void main(String[] args) {
        SpringApplication.run(GureumeGidaeApplication.class, args);
    }
}
