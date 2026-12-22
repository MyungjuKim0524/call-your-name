package com.gureumegidae.notification;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Local JDK-only fake Web Push server (zero third-party dependencies).
 * Tracks HTTP attempts separately from push-service accepted count (TEST_PLAN V2-P0-26).
 * Never targets any real push service.
 */
final class FakePushServer implements AutoCloseable {

    @FunctionalInterface
    interface ResponseDecider {
        FakeResponse decide(String path, String body, int attemptForServer);
    }

    record FakeResponse(int status, String retryAfter, long delayMillis) {
        static FakeResponse ok(int status) {
            return new FakeResponse(status, null, 0);
        }

        static FakeResponse okDelayed(int status, long delayMillis) {
            return new FakeResponse(status, null, delayMillis);
        }

        static FakeResponse withRetryAfter(int status, String retryAfter) {
            return new FakeResponse(status, retryAfter, 0);
        }
    }

    private final HttpServer server;
    private final ExecutorService executor;
    private final AtomicInteger totalHttpAttempts = new AtomicInteger();
    private final AtomicInteger acceptedCount = new AtomicInteger();
    private final List<String> receivedBodies = new CopyOnWriteArrayList<>();
    private final AtomicReference<ResponseDecider> decider =
            new AtomicReference<>((path, body, n) -> FakeResponse.ok(201));

    FakePushServer() throws IOException {
        this.server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        this.executor = Executors.newVirtualThreadPerTaskExecutor();
        this.server.setExecutor(this.executor);
        this.server.createContext("/push", this::handle);
        this.server.start();
    }

    int port() {
        return server.getAddress().getPort();
    }

    String endpoint(String suffix) {
        return "http://127.0.0.1:" + port() + "/push/" + suffix;
    }

    void setDecider(ResponseDecider newDecider) {
        this.decider.set(newDecider);
    }

    void resetCounters() {
        totalHttpAttempts.set(0);
        acceptedCount.set(0);
        receivedBodies.clear();
        decider.set((path, body, n) -> FakeResponse.ok(201));
    }

    int totalHttpAttempts() {
        return totalHttpAttempts.get();
    }

    int acceptedCount() {
        return acceptedCount.get();
    }

    List<String> receivedBodies() {
        return List.copyOf(receivedBodies);
    }

    private void handle(HttpExchange exchange) throws IOException {
        int attempt = totalHttpAttempts.incrementAndGet();
        String body;
        try (InputStream in = exchange.getRequestBody()) {
            body = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
        receivedBodies.add(body);

        FakeResponse resp = decider.get().decide(exchange.getRequestURI().getPath(), body, attempt);
        if (resp.status() >= 200 && resp.status() < 300) {
            acceptedCount.incrementAndGet();
        }
        if (resp.delayMillis() > 0) {
            try {
                Thread.sleep(resp.delayMillis());
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
        }
        if (resp.retryAfter() != null) {
            exchange.getResponseHeaders().add("Retry-After", resp.retryAfter());
        }
        try {
            exchange.sendResponseHeaders(resp.status(), -1);
        } catch (IOException ignored) {
            // Client may already have timed out (used intentionally in P3-AMB-U2 read-timeout test).
        } finally {
            exchange.close();
        }
    }

    @Override
    public void close() {
        server.stop(0);
        executor.shutdownNow();
    }

    /**
     * Minimal raw TCP server that reads an HTTP request and drops the socket without replying,
     * for deterministic U2 (accept-then-EOF and drop-before-accept) fault injection.
     */
    static final class RawDropServer implements AutoCloseable {
        private final ServerSocket serverSocket;
        private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
        private final AtomicInteger httpAttempts = new AtomicInteger();
        private final AtomicInteger acceptedCount = new AtomicInteger();
        private volatile boolean acceptBeforeDrop = true;
        private volatile boolean running = true;

        RawDropServer() throws IOException {
            this.serverSocket = new ServerSocket(0, 16, java.net.InetAddress.getLoopbackAddress());
            executor.submit(this::acceptLoop);
        }

        String endpoint(String suffix) {
            return "http://127.0.0.1:" + serverSocket.getLocalPort() + "/push/" + suffix;
        }

        void setAcceptBeforeDrop(boolean acceptBeforeDrop) {
            this.acceptBeforeDrop = acceptBeforeDrop;
        }

        void resetCounters() {
            httpAttempts.set(0);
            acceptedCount.set(0);
        }

        int httpAttempts() {
            return httpAttempts.get();
        }

        int acceptedCount() {
            return acceptedCount.get();
        }

        private void acceptLoop() {
            while (running) {
                try {
                    Socket socket = serverSocket.accept();
                    executor.submit(() -> {
                        try (Socket s = socket) {
                            byte[] buf = new byte[1024];
                            int read = s.getInputStream().read(buf);
                            if (read > 0) {
                                httpAttempts.incrementAndGet();
                                if (acceptBeforeDrop) {
                                    acceptedCount.incrementAndGet();
                                }
                            }
                            s.setSoLinger(true, 0); // Force TCP RST / immediate EOF
                        } catch (IOException ignored) {
                            // Expected for fault injection
                        }
                    });
                } catch (IOException ex) {
                    if (!running) {
                        break;
                    }
                }
            }
        }

        @Override
        public void close() throws IOException {
            running = false;
            serverSocket.close();
            executor.shutdownNow();
        }
    }
}
