import { createCharacterElement } from "../content/characters.js";
import { createRoutineDraft, formatLocalDate } from "../core/routineDomain.js";

/**
 * S05 덜어내기 (3단계 자리 & 그냥 쉬러 왔어 입구, V2-P2-01, PRD RLF-04~06·RTN-03·04).
 *
 * - entry === "routine": 감정 단어별 추천 덜어내기 표시, 다른 항목 선택, 건너뛰기/다음으로 S06 이동.
 * - entry !== "routine"("relief"): 그냥 쉬러 왔어 단독 진입이므로 S02로만 복귀한다.
 */
export function createReliefStepScreen(content) {
  return {
    mount({ container, scope, state, audio, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;
      const isRoutine = params.entry === "routine";

      const exitToCabin = (reason = null) => {
        audio.stopAll();
        if (reason) {
          state.set({ lastExitReason: reason });
          navigate("S02", { exitReason: reason });
          return;
        }
        navigate("S02");
      };

      if (!isRoutine) {
        const section = doc.createElement("section");
        section.className = "screen placeholder-screen routine-relief-standalone";
        section.setAttribute("aria-label", "그냥 쉬러 왔어");
        section.dataset.screenId = "S05";
        section.dataset.entry = "relief";

        const topBar = doc.createElement("header");
        topBar.className = "scene-topbar";

        const badgeEl = doc.createElement("span");
        badgeEl.className = "scene-badge";
        badgeEl.textContent = "잠시 쉬어가기";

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
        heading.textContent = "그냥 쉬러 왔어";

        const noticeCard = doc.createElement("div");
        noticeCard.className = "notice-card";

        const descEl = doc.createElement("p");
        descEl.textContent = "마음이 복잡할 때 잠시 숨을 고를 수 있는 쉬어가기 공간을 준비하고 있어요.";
        noticeCard.appendChild(descEl);

        const actions = doc.createElement("div");
        actions.className = "step-actions";

        const backHomeBtn = doc.createElement("button");
        backHomeBtn.type = "button";
        backHomeBtn.className = "btn btn-primary";
        backHomeBtn.dataset.action = "back-home";
        backHomeBtn.textContent = "오두막으로 돌아가기";

        actions.appendChild(backHomeBtn);
        section.appendChild(heading);
        section.appendChild(noticeCard);
        section.appendChild(actions);
        container.appendChild(section);

        scope.addEventListener(goHomeBtn, "click", () => exitToCabin());
        scope.addEventListener(backHomeBtn, "click", () => exitToCabin());
        scope.addEventListener(doc, "keydown", (event) => {
          if (event.key === "Escape") {
            exitToCabin();
          }
        });
        return;
      }

      const activeDraft =
        params.draft ||
        createRoutineDraft({
          sessionId: Number(state.get("routineSessionSeq") ?? 0) + 1,
          entrySource: "S02",
          todayLocalDate: formatLocalDate(),
          variationSeed: Number(state.get("routineVariationSeed") ?? 0),
        });

      const reliefList = Object.values(content.reliefs);
      const emoMeta = activeDraft.emotionId ? content.emotions[activeDraft.emotionId] : null;
      const recommendedReliefId =
        (activeDraft.recommendedReliefId && content.reliefs[activeDraft.recommendedReliefId]
          ? activeDraft.recommendedReliefId
          : emoMeta?.recommendedReliefId) || reliefList[0]?.reliefId;
      const recommendedRelief = content.reliefs[recommendedReliefId] || reliefList[0];

      let selectedReliefId =
        params.selectedReliefId && content.reliefs[params.selectedReliefId]
          ? params.selectedReliefId
          : recommendedReliefId;

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          entry: "routine",
          draft: activeDraft,
          selectedReliefId,
        }));
      }

      scope.addDisposer(() => audio.stopAll());

      const section = doc.createElement("section");
      section.className = "screen scene-player routine-relief";
      section.setAttribute("aria-label", "잠시 숨 고르기");
      section.dataset.screenId = "S05";
      section.dataset.entry = "routine";
      section.dataset.recommendedReliefId = recommendedReliefId || "";

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = "잠시 숨 고르기";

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
      section.appendChild(stageEl);

      const dialogueCard = doc.createElement("div");
      dialogueCard.className = "dialogue-card";
      dialogueCard.dataset.role = "dialogue-card";

      const speakerEl = doc.createElement("p");
      speakerEl.className = "dialogue-speaker";
      speakerEl.dataset.role = "speaker";

      const SPEAKER_NAMES = { banjjak: "별둥", pogeun: "버몽", todak: "잎콩" };

      const speechBubble = doc.createElement("div");
      speechBubble.className = "speech-bubble speech-bubble--scene";

      const textEl = doc.createElement("p");
      textEl.className = "dialogue-text";
      textEl.dataset.role = "text";
      textEl.textContent = emoMeta && recommendedRelief
        ? `${emoMeta.shortLabel}에는 '${recommendedRelief.label}'부터 골라 볼 수 있어. 다른 걸 골라도 좋고 건너뛰어도 돼.`
        : "잠깐 숨을 고를 방법을 골라 볼래? 편한 대로 선택하거나 건너뛰어도 괜찮아.";
      speechBubble.appendChild(textEl);

      const optionsEl = doc.createElement("div");
      optionsEl.className = "relief-options";
      optionsEl.dataset.role = "relief-options";
      optionsEl.setAttribute("role", "group");
      optionsEl.setAttribute("aria-label", "쉬어 가는 방법");

      const descCard = doc.createElement("div");
      descCard.className = "notice-card";
      descCard.dataset.role = "relief-description";

      const descText = doc.createElement("p");
      descCard.appendChild(descText);

      const hintEl = doc.createElement("p");
      hintEl.className = "dialogue-hint";
      hintEl.dataset.role = "hint";
      hintEl.textContent = "가볍게 고르고 이어 가거나 건너뛰기로 다음 단계에 갈 수 있어.";

      const dialogueActions = doc.createElement("div");
      dialogueActions.className = "dialogue-actions";

      const skipBtn = doc.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn btn-secondary dialogue-skip";
      skipBtn.dataset.action = "skip";
      skipBtn.textContent = "건너뛰기";

      const nextBtn = doc.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "btn btn-primary dialogue-next";
      nextBtn.dataset.action = "next";
      nextBtn.textContent = "한 걸음으로";

      dialogueActions.appendChild(skipBtn);
      dialogueActions.appendChild(nextBtn);

      dialogueCard.appendChild(speakerEl);
      dialogueCard.appendChild(speechBubble);
      dialogueCard.appendChild(optionsEl);
      dialogueCard.appendChild(descCard);
      dialogueCard.appendChild(hintEl);
      dialogueCard.appendChild(dialogueActions);
      section.appendChild(dialogueCard);
      container.appendChild(section);

      const renderOptions = () => {
        section.dataset.selectedReliefId = selectedReliefId || "";
        optionsEl.replaceChildren();
        for (const relief of reliefList) {
          const isSelected = relief.reliefId === selectedReliefId;
          const isRecommended = relief.reliefId === recommendedReliefId;
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = isSelected ? "btn btn-choice btn-relief is-selected" : "btn btn-choice btn-relief";
          btn.dataset.reliefId = relief.reliefId;
          btn.setAttribute("aria-pressed", String(isSelected));
          const prefix =
            isSelected && isRecommended
              ? "선택됨 · 추천 · "
              : isSelected
                ? "선택됨 · "
                : isRecommended
                  ? "추천 · "
                  : "";
          btn.textContent = `${prefix}${relief.label}`;
          optionsEl.appendChild(btn);
        }
        const selectedMeta = content.reliefs[selectedReliefId] || recommendedRelief;
        descText.textContent = selectedMeta ? selectedMeta.description : "";
        const companionId = selectedMeta?.companionCharacterId || "pogeun";
        const companionPose = selectedMeta?.companionPose || "comfort";
        stageEl.replaceChildren(createCharacterElement(doc, companionId, { pose: companionPose, showRole: false }));
        speakerEl.textContent = SPEAKER_NAMES[companionId] || "버몽";
      };

      scope.addEventListener(optionsEl, "click", (event) => {
        const target = event.target;
        const btn =
          target && typeof target.closest === "function"
            ? target.closest("[data-relief-id]")
            : target && target.dataset && target.dataset.reliefId
              ? target
              : null;
        if (!btn) return;
        selectedReliefId = btn.dataset.reliefId;
        renderOptions();
      });

      scope.addEventListener(skipBtn, "click", () => {
        audio.playChime(["G4", "B4"]);
        navigate("S06", {
          draft: {
            ...activeDraft,
            selectedReliefId: null,
            reliefSkipped: true,
          },
        });
      });

      scope.addEventListener(nextBtn, "click", () => {
        audio.playChime(["E5", "G5"]);
        navigate("S06", {
          draft: {
            ...activeDraft,
            selectedReliefId,
            reliefSkipped: false,
          },
        });
      });

      scope.addEventListener(abortBtn, "click", () => exitToCabin("abort"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          exitToCabin("abort");
        }
      });

      renderOptions();
    },
  };
}
