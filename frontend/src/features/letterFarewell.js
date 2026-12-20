import { createCharacterElement } from "../content/characters.js";
import { svgStringToElement } from "../content/svgDom.js";
import {
  composeRoutineLetter,
  createInitialMemoryRecords,
  createRoutineDraft,
  formatLocalDate,
} from "../core/routineDomain.js";

const DELIVERY_LETTER_SVG =
  '<svg viewBox="0 0 64 50" class="delivery-letter-svg" role="img" aria-label="내일 배달할 편지">' +
  '<title>내일 배달할 편지</title>' +
  '<path d="M4 12 C4 8 7 6 11 6 L53 6 C57 6 60 8 60 12 L60 40 C60 44 57 46 53 46 L11 46 C7 46 4 44 4 40 Z" fill="#FFF8E7" stroke="#4A3C36" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M6 10 L32 28 L58 10" fill="none" stroke="#4A3C36" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M32 34 C32 34 25 29 25 24 C25 21 28 20 30 22 L32 24 L34 22 C36 20 39 21 39 24 C39 29 32 34 32 34 Z" fill="#F29CB0" stroke="#4A3C36" stroke-width="2" stroke-linejoin="round"/>' +
  '</svg>';

/**
 * S07 편지·기본 배웅 (루틴 5단계 및 30초 모드, V2-P2-01, PRD LTR-01~06·10·RTN-02~05).
 *
 * - 편지·답장 예정 레코드는 `state.get("memoryRecords")`에 기록하고 main.js가 이 기기의 localStorage에 동기화한다(D-025·V2-P0-15).
 * - 안전 경로(mode === "crisis")에서는 편지를 절대 생성하지 않고 S02로 되돌린다.
 */
export function createLetterFarewellScreen(content) {
  return {
    mount({ container, scope, state, audio, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;
      const incomingDraft = params.draft || null;

      if (incomingDraft && incomingDraft.mode === "crisis") {
        audio.stopAll();
        navigate("S02", { exitReason: "safety" });
        return;
      }

      const activeDraft =
        incomingDraft ||
        createRoutineDraft({
          sessionId: Number(state.get("routineSessionSeq") ?? 0) + 1,
          entrySource: "S02",
          todayLocalDate: formatLocalDate(),
          variationSeed: Number(state.get("routineVariationSeed") ?? 0),
        });

      const isQuick = activeDraft.mode === "quick-30s";

      let composed = params.composed || null;
      if (!composed) {
        const currentRecords = state.get("memoryRecords") || createInitialMemoryRecords();
        const seq = Number(currentRecords.nextSeq ?? 1);
        const todayLocalDate = activeDraft.createdLocalDate || formatLocalDate();
        const letterId = `ltr-${todayLocalDate}-${seq}`;
        const replyId = `rpl-${todayLocalDate}-${seq}`;

        composed = composeRoutineLetter({
          content,
          draft: activeDraft,
          userName: state.get("userName"),
          activity: currentRecords.activity,
          todayLocalDate,
          letterId,
          replyId,
        });

        state.set({
          memoryRecords: {
            ...currentRecords,
            letters: [...currentRecords.letters, composed.letterRecord],
            replies: [...currentRecords.replies, composed.pendingReplyRecord],
            nextSeq: seq + 1,
          },
          routineVariationSeed: Number(state.get("routineVariationSeed") ?? 0) + 1,
        });
      }

      const splitLetter = !isQuick && composed.letterRecord.paragraphs.length > 3;
      let phase =
        params.phase === "farewell"
          ? "farewell"
          : params.phase === "letter-enc" && splitLetter
            ? "letter-enc"
            : "letter";

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          draft: activeDraft,
          composed,
          phase,
        }));
      }

      scope.addDisposer(() => audio.stopAll());

      const section = doc.createElement("section");
      section.className = "screen scene-player routine-letter";
      section.setAttribute("aria-label", isQuick ? "짧은 편지" : "오늘의 편지");
      section.dataset.screenId = "S07";
      section.dataset.mode = isQuick ? "quick-30s" : "full";
      section.dataset.phase = phase;

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = isQuick ? "짧은 편지" : splitLetter ? "오늘의 편지 1/2" : "오늘의 편지";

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
      stageEl.className = "character-stage character-stage--close-trio";
      stageEl.dataset.role = "stage";
      section.appendChild(stageEl);

      const dialogueCard = doc.createElement("div");
      dialogueCard.className = "dialogue-card";
      dialogueCard.dataset.role = "dialogue-card";
      section.appendChild(dialogueCard);
      container.appendChild(section);

      let transitionTimerId = null;
      let phaseListeners = [];
      const clearPhaseListeners = () => {
        for (const off of phaseListeners) off();
        phaseListeners = [];
      };
      scope.addDisposer(clearPhaseListeners);

      const bindPhaseListener = (target, type, fn) => {
        target.addEventListener(type, fn);
        phaseListeners.push(() => target.removeEventListener(type, fn));
      };

      const exitToCabin = (reason) => {
        audio.stopAll();
        state.set({ lastExitReason: reason });
        navigate("S02", { exitReason: reason });
      };

      const renderStageForPhase = () => {
        stageEl.replaceChildren();
        if (phase === "farewell") {
          stageEl.className = "character-stage character-stage--solo character-stage--farewell";
          const deliveryCard = createCharacterElement(doc, "todak", { pose: "cheer", showRole: false });
          deliveryCard.className = "character-card character-card--deliver";
          const letterBadge = doc.createElement("div");
          letterBadge.className = "delivery-letter-badge";
          letterBadge.setAttribute("aria-hidden", "true");
          letterBadge.appendChild(svgStringToElement(doc, DELIVERY_LETTER_SVG));
          deliveryCard.appendChild(letterBadge);
          stageEl.appendChild(deliveryCard);
          return;
        }
        stageEl.className = "character-stage character-stage--close-trio";
        for (const charId of ["banjjak", "pogeun", "todak"]) {
          stageEl.appendChild(
            createCharacterElement(doc, charId, {
              pose: "comfort",
              smile: false,
              showRole: false,
            })
          );
        }
      };

      const renderPhase = () => {
        clearPhaseListeners();
        dialogueCard.replaceChildren();
        section.dataset.phase = phase;
        badgeEl.textContent =
          phase === "farewell"
            ? "배웅"
            : phase === "letter-enc"
              ? "오늘의 편지 2/2"
              : isQuick
                ? "짧은 편지"
                : splitLetter
                  ? "오늘의 편지 1/2"
                  : "오늘의 편지";
        renderStageForPhase();

        if (transitionTimerId !== null) {
          scope.clearTimeout(transitionTimerId);
          transitionTimerId = null;
        }

        if (phase === "letter" || phase === "letter-enc") {
          const isPartOneSplit = phase === "letter" && splitLetter;
          const visibleParagraphs = isPartOneSplit
            ? composed.letterRecord.paragraphs.slice(0, 3)
            : phase === "letter-enc"
              ? composed.letterRecord.paragraphs.slice(3)
              : composed.letterRecord.paragraphs;

          const speakerEl = doc.createElement("p");
          speakerEl.className = "dialogue-speaker";
          speakerEl.dataset.role = "speaker";
          speakerEl.textContent = "오두막 친구들";

          const letterPaper = doc.createElement("div");
          letterPaper.className = "letter-paper speech-bubble speech-bubble--scene";
          letterPaper.dataset.role = "letter-body";
          letterPaper.dataset.intensity = composed.letterRecord.intensity;

          for (const paraText of visibleParagraphs) {
            const p = doc.createElement("p");
            p.className = "letter-paragraph";
            p.textContent = paraText;
            letterPaper.appendChild(p);
          }

          dialogueCard.appendChild(speakerEl);
          dialogueCard.appendChild(letterPaper);

          if (!isPartOneSplit) {
            if (composed.letterRecord.stepLabel) {
              const stepCard = doc.createElement("div");
              stepCard.className = "step-note-card";
              stepCard.dataset.role = "step-note";

              const stepTitle = doc.createElement("p");
              stepTitle.className = "step-note-title";
              stepTitle.textContent = "챙겨 둔 한 걸음";

              const stepBody = doc.createElement("p");
              stepBody.className = "step-note-body";
              const modeLabel =
                composed.letterRecord.stepMode === "now"
                  ? "지금 바로 골라 둔 한 걸음"
                  : "생각만 해 두기로 한 한 걸음";
              stepBody.textContent = `${composed.letterRecord.stepLabel} (${modeLabel})`;

              stepCard.appendChild(stepTitle);
              stepCard.appendChild(stepBody);
              dialogueCard.appendChild(stepCard);
            }

            const replyNotice = doc.createElement("div");
            replyNotice.className = "notice-card";
            replyNotice.dataset.role = "reply-notice";

            const replyText = doc.createElement("p");
            replyText.textContent = composed.noticeText;
            replyNotice.appendChild(replyText);
            dialogueCard.appendChild(replyNotice);
          }

          const actions = doc.createElement("div");
          actions.className = "dialogue-actions";

          const skipBtn = doc.createElement("button");
          skipBtn.type = "button";
          skipBtn.className = "btn btn-secondary dialogue-skip";
          skipBtn.dataset.action = "skip";
          skipBtn.textContent = "건너뛰기";

          const nextBtn = doc.createElement("button");
          nextBtn.type = "button";
          nextBtn.className = "btn btn-primary dialogue-next";
          if (isPartOneSplit) {
            nextBtn.dataset.action = "letter-next";
            nextBtn.textContent = "이어서 읽기";
          } else {
            nextBtn.dataset.action = "farewell";
            nextBtn.textContent = composed.letterRecord.stepLabel
              ? "쪽지 챙기고 배웅받기"
              : "배웅받고 돌아가기";
          }

          actions.appendChild(skipBtn);
          actions.appendChild(nextBtn);
          dialogueCard.appendChild(actions);

          bindPhaseListener(skipBtn, "click", () => {
            audio.playChime(["G4", "B4"]);
            exitToCabin("skip");
          });
          bindPhaseListener(nextBtn, "click", () => {
            audio.playChime(["E5", "G5"]);
            phase = isPartOneSplit ? "letter-enc" : "farewell";
            renderPhase();
          });
          return;
        }

        // phase === "farewell" — 잎콩(todak)이 중앙에서 편지지 들고 배달·감사 배웅 (D-026)
        const speakerEl = doc.createElement("p");
        speakerEl.className = "dialogue-speaker";
        speakerEl.dataset.role = "speaker";
        speakerEl.textContent = "잎콩";

        const farewellCard = doc.createElement("div");
        farewellCard.className = "farewell-card";
        farewellCard.dataset.role = "farewell-card";

        const bubble = doc.createElement("div");
        bubble.className = "speech-bubble speech-bubble--scene";

        const fwText = doc.createElement("p");
        fwText.className = "dialogue-text";
        fwText.dataset.role = "text";
        fwText.textContent = composed.farewellText;
        bubble.appendChild(fwText);
        farewellCard.appendChild(bubble);

        if (composed.letterRecord.stepLabel) {
          const bagNote = doc.createElement("p");
          bagNote.className = "step-note-body";
          bagNote.textContent = `가방에 '${composed.letterRecord.stepLabel}' 쪽지를 넣어 뒀어.`;
          farewellCard.appendChild(bagNote);
        }

        const calmNotice = doc.createElement("div");
        calmNotice.className = "notice-card";

        const calmText = doc.createElement("p");
        calmText.textContent = "다음에 들를 때도 지난 한 걸음을 묻지 않아. 편할 때 다시 와 줘.";
        calmNotice.appendChild(calmText);

        const actions = doc.createElement("div");
        actions.className = "dialogue-actions";

        const skipBtn = doc.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "btn btn-secondary dialogue-skip";
        skipBtn.dataset.action = "skip";
        skipBtn.textContent = "건너뛰기";

        const finishBtn = doc.createElement("button");
        finishBtn.type = "button";
        finishBtn.className = "btn btn-primary dialogue-next";
        finishBtn.dataset.action = "finish-routine";
        finishBtn.textContent = "오두막으로 돌아가기";

        actions.appendChild(skipBtn);
        actions.appendChild(finishBtn);

        dialogueCard.appendChild(speakerEl);
        dialogueCard.appendChild(farewellCard);
        dialogueCard.appendChild(calmNotice);
        dialogueCard.appendChild(actions);

        if (!state.get("reducedMotion")) {
          farewellCard.classList.add("is-entering");
          transitionTimerId = scope.setTimeout(() => {
            farewellCard.classList.remove("is-entering");
            transitionTimerId = null;
          }, 180);
        }

        bindPhaseListener(skipBtn, "click", () => {
          audio.playChime(["G4", "B4"]);
          exitToCabin("skip");
        });
        bindPhaseListener(finishBtn, "click", () => {
          audio.playChime(["C5", "E5", "G5"]);
          const currentRecords = state.get("memoryRecords") || createInitialMemoryRecords();
          const prevActivity = currentRecords.activity || { visitCount: 0, doneCount: 0, lastVisitLocalDate: null };
          state.set({
            memoryRecords: {
              ...currentRecords,
              activity: {
                ...prevActivity,
                visitCount: Number(prevActivity.visitCount ?? 0) + 1,
                lastVisitLocalDate: composed.letterRecord.createdLocalDate,
              },
            },
            lastExitReason: "complete",
          });
          audio.stopAll();
          navigate("S02", { exitReason: "complete" });
        });
      };

      scope.addEventListener(abortBtn, "click", () => exitToCabin("abort"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          exitToCabin("abort");
        }
      });

      renderPhase();
    },
  };
}
