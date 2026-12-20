import { createCharacterElement } from "../content/characters.js";
import { createRoutineDraft, formatLocalDate, selectStepEncouragement } from "../core/routineDomain.js";

/**
 * S06 한 걸음 (루틴 4단계, V2-P2-01, PRD LTR-03~05·RTN-03·04).
 *
 * - 감정 무게에 따른 응원 세기(permit / suggest / nudge)와 기록 근거 응원(방문·해냄 횟수만)을 표시한다.
 * - "지금 바로 해 볼래" / "생각만 해 둘게" / "건너뛰기" 모두 S07 편지·배웅으로 이어진다.
 */
export function createOneStepScreen(content) {
  return {
    mount({ container, scope, state, audio, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;
      const activeDraft =
        params.draft ||
        createRoutineDraft({
          sessionId: Number(state.get("routineSessionSeq") ?? 0) + 1,
          entrySource: "S02",
          todayLocalDate: formatLocalDate(),
          variationSeed: Number(state.get("routineVariationSeed") ?? 0),
        });

      const situation = activeDraft.situationId ? content.situations[activeDraft.situationId] : null;
      const stepIds =
        situation && Array.isArray(situation.stepIds) && situation.stepIds.length > 0
          ? situation.stepIds
          : Object.keys(content.steps);

      let selectedStepId =
        params.selectedStepId && stepIds.includes(params.selectedStepId)
          ? params.selectedStepId
          : stepIds[0] || null;

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          draft: activeDraft,
          selectedStepId,
        }));
      }

      scope.addDisposer(() => audio.stopAll());

      const enc = selectStepEncouragement({
        content,
        emotionWeight: activeDraft.emotionWeight || "normal",
        activity: state.get("memoryRecords")?.activity,
        variationSeed: activeDraft.variationSeed || 0,
      });

      const section = doc.createElement("section");
      section.className = "screen scene-player routine-step";
      section.setAttribute("aria-label", "작은 한 걸음");
      section.dataset.screenId = "S06";
      section.dataset.intensity = enc.intensity;

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = "작은 한 걸음";

      const abortBtn = doc.createElement("button");
      abortBtn.type = "button";
      abortBtn.className = "topbar-btn";
      abortBtn.dataset.action = "abort";

      const abortPill = doc.createElement("span");
      abortPill.className = "topbar-pill";
      abortPill.textContent = "오두막으로";
      abortBtn.appendChild(abortPill);

      topBar.appendChild(badgeEl);
      topBar.appendChild(abortBtn);
      section.appendChild(topBar);

      const stageEl = doc.createElement("div");
      stageEl.className = "character-stage character-stage--solo";
      stageEl.dataset.role = "stage";
      stageEl.appendChild(createCharacterElement(doc, "todak", { pose: "cheer", showRole: false }));
      section.appendChild(stageEl);

      const dialogueCard = doc.createElement("div");
      dialogueCard.className = "dialogue-card";
      dialogueCard.dataset.role = "dialogue-card";

      const speakerEl = doc.createElement("p");
      speakerEl.className = "dialogue-speaker";
      speakerEl.dataset.role = "speaker";
      speakerEl.textContent = "잎콩";

      const speechBubble = doc.createElement("div");
      speechBubble.className = "speech-bubble speech-bubble--scene";
      speechBubble.dataset.role = "encouragement";
      speechBubble.dataset.intensity = enc.intensity;

      const textEl = doc.createElement("p");
      textEl.className = "dialogue-text";
      textEl.dataset.role = "text";
      textEl.textContent = enc.text;
      speechBubble.appendChild(textEl);

      const stepChoices = doc.createElement("div");
      stepChoices.className = "step-options";
      stepChoices.dataset.role = "step-choices";
      stepChoices.setAttribute("role", "group");
      stepChoices.setAttribute("aria-label", "작은 한 걸음 후보");

      const hintEl = doc.createElement("p");
      hintEl.className = "dialogue-hint";
      hintEl.dataset.role = "hint";
      hintEl.textContent = "지금 바로 해도 좋고, 생각만 해 두거나 건너뛰어도 괜찮아. 다음에 확인하지 않아.";

      const modeActions = doc.createElement("div");
      modeActions.className = "step-mode-actions";

      const nowBtn = doc.createElement("button");
      nowBtn.type = "button";
      nowBtn.className = "btn btn-primary";
      nowBtn.dataset.action = "step-now";
      nowBtn.textContent = "지금 바로 해 볼래";

      const thinkBtn = doc.createElement("button");
      thinkBtn.type = "button";
      thinkBtn.className = "btn btn-secondary";
      thinkBtn.dataset.action = "step-think";
      thinkBtn.textContent = "생각만 해 둘게";

      const skipBtn = doc.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn btn-secondary dialogue-skip";
      skipBtn.dataset.action = "skip";
      skipBtn.textContent = "오늘은 건너뛸게";

      modeActions.appendChild(nowBtn);
      modeActions.appendChild(thinkBtn);
      modeActions.appendChild(skipBtn);

      dialogueCard.appendChild(speakerEl);
      dialogueCard.appendChild(speechBubble);
      dialogueCard.appendChild(stepChoices);
      dialogueCard.appendChild(hintEl);
      dialogueCard.appendChild(modeActions);
      section.appendChild(dialogueCard);
      container.appendChild(section);

      const renderSteps = () => {
        stepChoices.replaceChildren();
        for (const stepId of stepIds) {
          const step = content.steps[stepId];
          if (!step) continue;
          const isSelected = stepId === selectedStepId;
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = isSelected ? "btn btn-choice btn-step is-selected" : "btn btn-choice btn-step";
          btn.dataset.stepId = stepId;
          btn.setAttribute("aria-pressed", String(isSelected));
          btn.textContent = isSelected ? `선택됨 · ${step.label}` : step.label;
          stepChoices.appendChild(btn);
        }
      };

      const goLetter = (stepMode) => {
        audio.playChime(stepMode === "skipped" ? ["G4", "B4"] : ["C5", "E5", "G5"]);
        navigate("S07", {
          draft: {
            ...activeDraft,
            selectedStepId: stepMode === "skipped" ? null : selectedStepId,
            stepMode,
          },
        });
      };

      const exitToCabin = (reason) => {
        audio.stopAll();
        state.set({ lastExitReason: reason });
        navigate("S02", { exitReason: reason });
      };

      scope.addEventListener(stepChoices, "click", (event) => {
        const target = event.target;
        const btn =
          target && typeof target.closest === "function"
            ? target.closest("[data-step-id]")
            : target && target.dataset && target.dataset.stepId
              ? target
              : null;
        if (!btn) return;
        selectedStepId = btn.dataset.stepId;
        renderSteps();
      });

      scope.addEventListener(nowBtn, "click", () => goLetter("now"));
      scope.addEventListener(thinkBtn, "click", () => goLetter("think"));
      scope.addEventListener(skipBtn, "click", () => goLetter("skipped"));
      scope.addEventListener(abortBtn, "click", () => exitToCabin("abort"));

      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          exitToCabin("abort");
        }
      });

      renderSteps();
    },
  };
}
