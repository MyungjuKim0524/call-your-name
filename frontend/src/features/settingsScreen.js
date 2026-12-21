import { DEFAULT_USER_NAME } from "../core/state.js";
import { createInitialMemoryRecords } from "../core/routineDomain.js";
import { STORAGE_KEYS } from "../storage/localStore.js";
import {
  buildTimeZoneOptions,
  DEFAULT_REMIND_TIME,
  detectLocalTimeZone,
  detectPushSupport,
  isValidRemindTime,
  urlBase64ToUint8Array,
} from "./pushSupport.js";
import { createPushClient, NotificationApiError } from "./pushClient.js";

/**
 * S10 설정 화면 (V2-P3-02).
 *
 * - 기존 계약 유지: 오두막으로/Escape 복귀, 도움받을 곳(S09) 진입(SAFE-03),
 *   기기 저장 기록 전체 삭제 인라인 확인 1회(D-025, LTR-08).
 * - 매일 응원 알림(F16): 지원 조건 탐지(iOS 홈 화면 미추가·거절·미지원·비보안·미연결 안내),
 *   구독 등록·시각/시간대 변경·해지·만료 재안내.
 * - 알림 없이도 오두막 루틴은 언제나 그대로 이용할 수 있다(NTF-01·NTF-06).
 * - 사용자 화면에 개발 표기(S10, Phase 3, 작업 ID 등)를 노출하지 않는다(L10).
 */

function readSavedSubscription(store) {
  if (!store) return null;
  const saved = store.get(STORAGE_KEYS.NOTIFICATION, null);
  if (!saved || typeof saved !== "object") return null;
  if (typeof saved.id !== "string" || typeof saved.manageToken !== "string") return null;
  if (!saved.id || !saved.manageToken) return null;
  return {
    id: saved.id,
    manageToken: saved.manageToken,
    remindTime: isValidRemindTime(saved.remindTime) ? saved.remindTime : DEFAULT_REMIND_TIME,
    timeZone: typeof saved.timeZone === "string" && saved.timeZone ? saved.timeZone : detectLocalTimeZone(),
  };
}

function saveSubscriptionHandle(store, handle) {
  if (!store) return;
  store.set(STORAGE_KEYS.NOTIFICATION, {
    id: handle.id,
    manageToken: handle.manageToken,
    remindTime: handle.remindTime,
    timeZone: handle.timeZone,
    active: true,
  });
}

function clearSubscriptionHandle(store) {
  if (!store) return;
  store.remove(STORAGE_KEYS.NOTIFICATION);
}

function formatApiErrorMessage(err) {
  if (err instanceof NotificationApiError) {
    if (err.status === 429) {
      return "잠시 요청이 많았어요. 조금 뒤에 다시 시도해 주세요.";
    }
    if (err.status === 409 || err.status === 404 || err.status === 401 || err.status === 403) {
      return "기존 알림 등록이 만료되었거나 바뀌었어요. 다시 '알림 받기'를 눌러 주세요.";
    }
    if (err.status === 400) {
      return "알림 시각이나 시간대를 다시 확인해 주세요.";
    }
  }
  return "알림 서버와 연결하지 못했어요. 알림 없이도 오두막 루틴은 그대로 이용할 수 있어요.";
}

async function bestEffortBrowserUnsubscribe(env) {
  try {
    if (!env || !env.navigator || !env.navigator.serviceWorker) return;
    const reg = await env.navigator.serviceWorker.getRegistration("./sw.js");
    if (!reg || !reg.pushManager) return;
    const existing = await reg.pushManager.getSubscription();
    if (existing && typeof existing.unsubscribe === "function") {
      await existing.unsubscribe();
    }
  } catch {
    // 기기 삭제·해지 흐름을 막지 않는다.
  }
}

export function createSettingsScreen({ notificationApiBase = null, fetchImpl = null } = {}) {
  return {
    mount({ container, scope, state, store, audio, defaults, env = globalThis, navigate }) {
      const doc = container.ownerDocument || globalThis.document;
      const runtimeEnv = env || globalThis;
      const pushClient = createPushClient({
        apiBaseUrl: notificationApiBase,
        fetchImpl,
      });

      const section = doc.createElement("section");
      section.className = "screen placeholder-screen settings-screen";
      section.setAttribute("aria-label", "설정");
      section.dataset.screenId = "S10";

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = "설정";

      const goHomeBtn = doc.createElement("button");
      goHomeBtn.type = "button";
      goHomeBtn.className = "topbar-btn";
      goHomeBtn.dataset.action = "go-home";

      const goHomePill = doc.createElement("span");
      goHomePill.className = "topbar-pill";
      goHomePill.textContent = "오두막으로";
      goHomeBtn.appendChild(goHomePill);

      topBar.appendChild(badgeEl);
      topBar.appendChild(goHomeBtn);
      section.appendChild(topBar);

      const heading = doc.createElement("h1");
      heading.className = "cabin-title";
      heading.textContent = "설정";
      section.appendChild(heading);

      // 매일 응원 알림 설정 카드 (F16, NTF-01·04·05·06)
      const notifyCard = doc.createElement("div");
      notifyCard.className = "notice-card settings-notify-card";
      notifyCard.dataset.role = "notification-section";

      const notifyTitle = doc.createElement("h2");
      notifyTitle.className = "settings-section-title";
      notifyTitle.textContent = "매일 응원 알림";
      notifyCard.appendChild(notifyTitle);

      const statusBox = doc.createElement("div");
      statusBox.className = "settings-notify-status";
      statusBox.dataset.role = "notification-status";
      statusBox.setAttribute("role", "status");

      const statusHeading = doc.createElement("p");
      statusHeading.className = "settings-notify-heading";
      statusHeading.dataset.role = "notification-status-title";

      const statusDesc = doc.createElement("p");
      statusDesc.className = "settings-notify-desc";
      statusDesc.dataset.role = "notification-status-desc";

      statusBox.appendChild(statusHeading);
      statusBox.appendChild(statusDesc);
      notifyCard.appendChild(statusBox);

      const feedbackEl = doc.createElement("p");
      feedbackEl.className = "settings-notify-feedback";
      feedbackEl.dataset.role = "notification-feedback";
      feedbackEl.setAttribute("role", "status");
      feedbackEl.hidden = true;
      notifyCard.appendChild(feedbackEl);

      const formWrap = doc.createElement("div");
      formWrap.className = "settings-notify-form";
      formWrap.dataset.role = "notification-form";

      const timeRow = doc.createElement("label");
      timeRow.className = "settings-field";
      timeRow.setAttribute("for", "s10-remind-time");
      const timeLabel = doc.createElement("span");
      timeLabel.className = "settings-field-label";
      timeLabel.textContent = "알림 시각";
      const timeInput = doc.createElement("input");
      timeInput.type = "time";
      timeInput.id = "s10-remind-time";
      timeInput.className = "settings-input";
      timeInput.dataset.role = "remind-time-input";
      timeRow.appendChild(timeLabel);
      timeRow.appendChild(timeInput);

      const tzRow = doc.createElement("label");
      tzRow.className = "settings-field";
      tzRow.setAttribute("for", "s10-remind-tz");
      const tzLabel = doc.createElement("span");
      tzLabel.className = "settings-field-label";
      tzLabel.textContent = "시간대";
      const tzSelect = doc.createElement("select");
      tzSelect.id = "s10-remind-tz";
      tzSelect.className = "settings-input";
      tzSelect.dataset.role = "remind-tz-select";
      const detectedTz = detectLocalTimeZone(runtimeEnv);
      for (const tz of buildTimeZoneOptions(detectedTz)) {
        const option = doc.createElement("option");
        option.value = tz;
        option.textContent = tz;
        tzSelect.appendChild(option);
      }
      tzRow.appendChild(tzLabel);
      tzRow.appendChild(tzSelect);

      formWrap.appendChild(timeRow);
      formWrap.appendChild(tzRow);
      notifyCard.appendChild(formWrap);

      const notifyActions = doc.createElement("div");
      notifyActions.className = "settings-notify-actions";

      const subscribeBtn = doc.createElement("button");
      subscribeBtn.type = "button";
      subscribeBtn.className = "btn btn-primary";
      subscribeBtn.dataset.action = "enable-notification";
      subscribeBtn.textContent = "알림 받기";

      const updateBtn = doc.createElement("button");
      updateBtn.type = "button";
      updateBtn.className = "btn btn-secondary";
      updateBtn.dataset.action = "update-notification";
      updateBtn.textContent = "시각 바꾸기";

      const disableBtn = doc.createElement("button");
      disableBtn.type = "button";
      disableBtn.className = "btn btn-ghost";
      disableBtn.dataset.action = "disable-notification";
      disableBtn.textContent = "알림 끄기";

      notifyActions.appendChild(subscribeBtn);
      notifyActions.appendChild(updateBtn);
      notifyActions.appendChild(disableBtn);
      notifyCard.appendChild(notifyActions);
      section.appendChild(notifyCard);

      // 기기 데이터 안내 카드
      const noticeCard = doc.createElement("div");
      noticeCard.className = "notice-card";
      const descEl = doc.createElement("p");
      descEl.textContent = "기기에 저장된 기록을 지우거나 도움받을 곳을 확인할 수 있어요.";
      noticeCard.appendChild(descEl);
      section.appendChild(noticeCard);

      let activeSub = readSavedSubscription(store);
      let isBusy = false;

      const setFeedback = (message) => {
        if (!message) {
          feedbackEl.textContent = "";
          feedbackEl.hidden = true;
          return;
        }
        feedbackEl.textContent = message;
        feedbackEl.hidden = false;
      };

      const renderNotificationState = () => {
        const support = detectPushSupport(runtimeEnv);
        notifyCard.dataset.pushStatus = support.status;

        if (!support.canSubscribe) {
          statusHeading.textContent = support.title;
          statusDesc.textContent = support.guidance;
          formWrap.hidden = true;
          subscribeBtn.hidden = true;
          updateBtn.hidden = true;
          disableBtn.hidden = !activeSub;
          disableBtn.disabled = isBusy;
          return;
        }

        if (!pushClient.isConfigured) {
          statusHeading.textContent = "지금은 알림 서버가 연결되지 않았어요";
          statusDesc.textContent =
            "알림 기능이 연결되기 전에도 오두막 루틴과 편지함은 그대로 이용할 수 있어요.";
          formWrap.hidden = true;
          subscribeBtn.hidden = true;
          updateBtn.hidden = true;
          disableBtn.hidden = true;
          return;
        }

        formWrap.hidden = false;
        timeInput.value = activeSub ? activeSub.remindTime : DEFAULT_REMIND_TIME;
        tzSelect.value = activeSub ? activeSub.timeZone : detectedTz;
        timeInput.disabled = isBusy;
        tzSelect.disabled = isBusy;

        if (activeSub) {
          statusHeading.textContent = `매일 ${activeSub.remindTime} (${activeSub.timeZone}) 알림이 켜져 있어요`;
          statusDesc.textContent =
            "이름·고민·감정·편지 내용은 서버로 보내지 않고, 원하면 언제든 시각을 바꾸거나 끌 수 있어요.";
          subscribeBtn.hidden = true;
          updateBtn.hidden = false;
          disableBtn.hidden = false;
          updateBtn.disabled = isBusy;
          disableBtn.disabled = isBusy;
        } else {
          statusHeading.textContent = support.title;
          statusDesc.textContent = support.guidance;
          subscribeBtn.hidden = false;
          updateBtn.hidden = true;
          disableBtn.hidden = true;
          subscribeBtn.disabled = isBusy;
        }
      };

      const onEnableClick = async () => {
        if (isBusy) return;
        setFeedback("");
        const support = detectPushSupport(runtimeEnv);
        if (!support.canSubscribe) {
          renderNotificationState();
          return;
        }
        const remindTime = isValidRemindTime(timeInput.value) ? timeInput.value : DEFAULT_REMIND_TIME;
        const timeZone = tzSelect.value || detectedTz;

        isBusy = true;
        renderNotificationState();
        try {
          const config = await pushClient.getConfig();
          if (!config || !config.pushEnabled || !config.vapidPublicKey) {
            setFeedback("지금은 알림 발송 설정을 준비하고 있어요. 알림 없이도 루틴은 그대로 이용할 수 있어요.");
            return;
          }

          const permissionResult =
            typeof runtimeEnv.Notification.requestPermission === "function"
              ? await runtimeEnv.Notification.requestPermission()
              : "denied";
          if (permissionResult !== "granted") {
            setFeedback("알림 권한이 허용되지 않았어요. 알림을 켜지 않아도 오두막 루틴은 그대로 이용할 수 있어요.");
            return;
          }

          const registration = await runtimeEnv.navigator.serviceWorker.register("./sw.js", { scope: "./" });
          const readyReg =
            runtimeEnv.navigator.serviceWorker.ready ? await runtimeEnv.navigator.serviceWorker.ready : registration;
          const existingPush = await readyReg.pushManager.getSubscription();
          const subscription =
            existingPush ||
            (await readyReg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
            }));

          const registered = await pushClient.register({
            subscription,
            remindTime,
            timeZone,
          });
          activeSub = {
            id: registered.id,
            manageToken: registered.manageToken,
            remindTime: registered.remindTime,
            timeZone: registered.timeZone,
          };
          saveSubscriptionHandle(store, activeSub);
          setFeedback(`매일 ${activeSub.remindTime}에 알림을 받도록 저장했어요.`);
        } catch (err) {
          setFeedback(formatApiErrorMessage(err));
        } finally {
          isBusy = false;
          renderNotificationState();
        }
      };

      const onUpdateClick = async () => {
        if (isBusy || !activeSub) return;
        setFeedback("");
        const remindTime = timeInput.value;
        const timeZone = tzSelect.value;
        if (!isValidRemindTime(remindTime)) {
          setFeedback("알림 시각을 시:분(00:00~23:59) 형식으로 골라 주세요.");
          return;
        }
        isBusy = true;
        renderNotificationState();
        try {
          const updated = await pushClient.update({
            id: activeSub.id,
            manageToken: activeSub.manageToken,
            remindTime,
            timeZone,
          });
          activeSub = {
            ...activeSub,
            remindTime: updated.remindTime,
            timeZone: updated.timeZone,
          };
          saveSubscriptionHandle(store, activeSub);
          setFeedback(`알림 시각을 ${activeSub.remindTime} (${activeSub.timeZone})으로 바꿨어요.`);
        } catch (err) {
          if (
            err instanceof NotificationApiError &&
            (err.status === 409 || err.status === 404 || err.status === 401 || err.status === 403)
          ) {
            activeSub = null;
            clearSubscriptionHandle(store);
          }
          setFeedback(formatApiErrorMessage(err));
        } finally {
          isBusy = false;
          renderNotificationState();
        }
      };

      const onDisableClick = async () => {
        if (isBusy || !activeSub) return;
        setFeedback("");
        isBusy = true;
        renderNotificationState();
        const target = activeSub;
        let serverError = null;
        try {
          if (pushClient.isConfigured) {
            await pushClient.unsubscribe({ id: target.id, manageToken: target.manageToken });
          }
        } catch (err) {
          if (
            !(
              err instanceof NotificationApiError &&
              (err.status === 404 || err.status === 409 || err.status === 401 || err.status === 403)
            )
          ) {
            serverError = err;
          }
        }
        await bestEffortBrowserUnsubscribe(runtimeEnv);
        activeSub = null;
        clearSubscriptionHandle(store);
        isBusy = false;
        setFeedback(
          serverError
            ? "이 기기의 알림을 껐어요. 서버 확인이 잠시 지연되었을 수 있어요."
            : "알림을 껐어요. 필요할 때 언제든 다시 켤 수 있어요."
        );
        renderNotificationState();
      };

      scope.addEventListener(subscribeBtn, "click", onEnableClick);
      scope.addEventListener(updateBtn, "click", onUpdateClick);
      scope.addEventListener(disableBtn, "click", onDisableClick);

      if (runtimeEnv && runtimeEnv.navigator && runtimeEnv.navigator.serviceWorker && typeof runtimeEnv.navigator.serviceWorker.addEventListener === "function") {
        scope.addEventListener(runtimeEnv.navigator.serviceWorker, "message", (event) => {
          if (event && event.data && event.data.type === "PUSH_SUBSCRIPTION_CHANGED") {
            activeSub = null;
            clearSubscriptionHandle(store);
            setFeedback("브라우저 알림 구독이 바뀌었어요. 알림이 필요하면 다시 '알림 받기'를 눌러 주세요.");
            renderNotificationState();
          }
        });
      }

      renderNotificationState();

      // 하단 공통 액션 및 인라인 삭제 확인
      const actions = doc.createElement("div");
      actions.className = "step-actions";

      const safetyBtn = doc.createElement("button");
      safetyBtn.type = "button";
      safetyBtn.className = "btn btn-safety";
      safetyBtn.dataset.action = "open-safety";
      safetyBtn.textContent = "도움받을 곳";

      const clearBtn = doc.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "btn btn-ghost";
      clearBtn.dataset.action = "clear-device-data";
      clearBtn.textContent = "기기 저장 기록 지우고 첫 방문으로";

      const confirmBox = doc.createElement("div");
      confirmBox.className = "settings-confirm-card notice-card";
      confirmBox.dataset.role = "delete-confirm";
      confirmBox.setAttribute("role", "alertdialog");
      confirmBox.setAttribute("aria-label", "저장 기록 삭제 확인");
      confirmBox.hidden = true;

      const confirmText = doc.createElement("p");
      confirmText.className = "settings-confirm-text";
      confirmText.textContent = "저장된 이름, 편지, 답장, 기록이 모두 지워져요. 되돌릴 수 없어요.";

      const confirmActions = doc.createElement("div");
      confirmActions.className = "settings-confirm-actions";

      const cancelDeleteBtn = doc.createElement("button");
      cancelDeleteBtn.type = "button";
      cancelDeleteBtn.className = "btn btn-secondary";
      cancelDeleteBtn.dataset.action = "cancel-clear-device-data";
      cancelDeleteBtn.textContent = "취소";

      const confirmDeleteBtn = doc.createElement("button");
      confirmDeleteBtn.type = "button";
      confirmDeleteBtn.className = "btn btn-ghost";
      confirmDeleteBtn.dataset.action = "confirm-clear-device-data";
      confirmDeleteBtn.textContent = "정말 지우기";

      confirmActions.appendChild(cancelDeleteBtn);
      confirmActions.appendChild(confirmDeleteBtn);
      confirmBox.appendChild(confirmText);
      confirmBox.appendChild(confirmActions);

      let isConfirmOpen = false;
      const closeConfirm = () => {
        isConfirmOpen = false;
        confirmBox.hidden = true;
        clearBtn.hidden = false;
        if (typeof clearBtn.focus === "function") clearBtn.focus();
      };

      scope.addEventListener(safetyBtn, "click", () => {
        navigate("S09", {
          origin: "S10-link",
          returnTo: { screenId: "S10", params: {} },
        });
      });

      scope.addEventListener(clearBtn, "click", () => {
        isConfirmOpen = true;
        clearBtn.hidden = true;
        confirmBox.hidden = false;
        if (typeof cancelDeleteBtn.focus === "function") cancelDeleteBtn.focus();
      });

      scope.addEventListener(cancelDeleteBtn, "click", closeConfirm);

      scope.addEventListener(confirmDeleteBtn, "click", () => {
        // 활성 알림 구독이 있으면 best-effort 해지(로컬 삭제를 막지 않음)
        if (activeSub) {
          const target = activeSub;
          activeSub = null;
          if (pushClient.isConfigured) {
            pushClient.unsubscribe({ id: target.id, manageToken: target.manageToken }).catch(() => {});
          }
          bestEffortBrowserUnsubscribe(runtimeEnv).catch(() => {});
        }
        if (store) {
          store.clearAll();
        }
        if (audio && typeof audio.setEnabled === "function") {
          audio.setEnabled(false);
        }
        if (audio && typeof audio.stopAll === "function") {
          audio.stopAll();
        }
        state.set({
          soundEnabled: false,
          reducedMotion: Boolean(defaults && defaults.reducedMotion),
          userName: DEFAULT_USER_NAME,
          rememberName: false,
          firstVisitDone: false,
          lastExitReason: null,
          lastChoiceId: null,
          memoryRecords: createInitialMemoryRecords(),
          routineVariationSeed: 0,
          routineSessionSeq: 0,
        });
        navigate("S01");
      });

      const backHomeBtn = doc.createElement("button");
      backHomeBtn.type = "button";
      backHomeBtn.className = "btn btn-primary";
      backHomeBtn.dataset.action = "back-home";
      backHomeBtn.textContent = "오두막으로 돌아가기";

      scope.addEventListener(backHomeBtn, "click", () => navigate("S02"));
      actions.appendChild(safetyBtn);
      actions.appendChild(clearBtn);
      actions.appendChild(backHomeBtn);

      section.appendChild(confirmBox);
      section.appendChild(actions);
      container.appendChild(section);

      scope.addEventListener(goHomeBtn, "click", () => navigate("S02"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          if (isConfirmOpen) {
            closeConfirm();
            return;
          }
          navigate("S02");
        }
      });
    },
  };
}
