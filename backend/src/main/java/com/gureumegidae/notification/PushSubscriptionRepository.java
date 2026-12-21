package com.gureumegidae.notification;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscriptionEntity, UUID> {

    Optional<PushSubscriptionEntity> findByEndpointHash(String endpointHash);

    List<PushSubscriptionEntity> findAllByActiveTrueAndTimeZoneAndRemindTime(String timeZone, String remindTime);
}
