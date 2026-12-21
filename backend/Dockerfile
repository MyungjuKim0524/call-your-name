# syntax=docker/dockerfile:1

# ---- Stage 1: build (JDK + Gradle wrapper only here) ----
FROM eclipse-temurin:21-jdk-noble AS builder

WORKDIR /workspace

# Copy Gradle wrapper and build descriptors first for dependency layer caching
COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle

RUN chmod +x ./gradlew && ./gradlew --no-daemon dependencies --quiet

COPY src/main ./src/main

RUN ./gradlew --no-daemon bootJar -x test

# ---- Stage 2: runtime (JRE + JAR only, non-root) ----
FROM eclipse-temurin:21-jre-noble AS runtime

RUN groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app --home-dir /app --shell /usr/sbin/nologin app

WORKDIR /app

COPY --from=builder --chown=10001:10001 /workspace/build/libs/app.jar /app/app.jar

USER 10001:10001

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
