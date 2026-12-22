package com.gureumegidae.notification;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReminderDeliveryRepository extends JpaRepository<ReminderDeliveryEntity, UUID> {
}
