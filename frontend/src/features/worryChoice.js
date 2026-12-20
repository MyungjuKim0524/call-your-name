import { createCharacterElement } from "../content/characters.js";
import { createRoutineDraft, formatLocalDate } from "../core/routineDomain.js";

/**
 * S03 고민 고르기 (루틴 1단계, V2-P2-01, PRD RTN-02·SCN-01·SAFE-01·RLF-06).
 *
 * - 고민 축 → 상황 문장 → S04 이야기로 잇는다.
 * - "오늘은 말하기 어려워" → S07(30초 모드), "그냥 쉬러 왔어" → S05(entry: "relief"),
 *   위기 선택지 → S09(origin: "crisis", 편지·응원 미생성).
 * - 위기 선택지는 다른 선택지와 동일한 스타일을 사용한다(경고 색·아이콘 없음).
 */
export function createWorryChoiceScreen(content) {
  return {
    mount({ container, scope, state, audio, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;

      let activeDraft = params.draft || null;
      if (!activeDraft) {
        const nextSeq = Number(state.get("routineSessionSeq") ?? 0) + 1;
        const seed = Number(state.get("routineVariationSeed") ?? 0);
        state.set({ routineSessionSeq: nextSeq });
        activeDraft = createRoutineDraft({
          sessionId: nextSeq,
          entrySource: params.entrySource || "S02",
          todayLocalDate: formatLocalDate(),
          variationSeed: seed,
        });
      }

      const defaultAxisId = content.axes[0]?.axisId || null;
      let selectedAxisId =
        params.selectedAxisId && content.axes.some((a) => a.axisId === params.selectedAxisId)
          ? params.selectedAxisId
          : activeDraft.axisId && content.axes.some((a) => a.axisId === activeDraft.axisId)
            ? activeDraft.axisId
            : defaultAxisId;

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          selectedAxisId,
          draft: activeDraft,
          entrySource: activeDraft.entrySource,
        }));
      }

      scope.addDisposer(() => audio.stopAll());

      const section = doc.createElement("section");
      section.className = "screen scene-player routine-worry";
      section.setAttribute("aria-label", "고민 고르기");
      section.dataset.screenId = "S03";

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.dataset.role = "badge";
      badgeEl.textContent = "고민 고르기";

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
      stageEl.appendChild(createCharacterElement(doc, "pogeun", { pose: "listen", showRole: false }));
      section.appendChild(stageEl);

      const dialogueCard = doc.createElement("div");
      dialogueCard.className = "dialogue-card";
      dialogueCard.dataset.role = "dialogue-card";

      const speakerEl = doc.createElement("p");
      speakerEl.className = "dialogue-speaker";
      speakerEl.dataset.role = "speaker";
      speakerEl.textContent = "버몽";

      const speechBubble = doc.createElement("div");
      speechBubble.className = "speech-bubble speech-bubble--scene";

      const textEl = doc.createElement("p");
      textEl.className = "dialogue-text";
      textEl.dataset.role = "text";
      textEl.textContent = `${state.get("userName")}, 오늘 마음에 걸린 이야기가 있었어? 가까운 문장을 골라 줘.`;
      speechBubble.appendChild(textEl);

      const topicGroup = doc.createElement("div");
      topicGroup.className = "worry-topic-group";
      topicGroup.dataset.role = "topic-group";

      const topicLabel = doc.createElement("p");
      topicLabel.className = "worry-group-label";
      topicLabel.textContent = "이야기 주제 고르기";

      const axisList = doc.createElement("div");
      axisList.className = "axis-list";
      axisList.dataset.role = "axis-list";
      axisList.setAttribute("role", "group");
      axisList.setAttribute("aria-label", "고민 주제");

      const situationChoices = doc.createElement("div");
      situationChoices.className = "choice-list";
      situationChoices.dataset.role = "situation-choices";

      topicGroup.appendChild(topicLabel);
      topicGroup.appendChild(axisList);
      topicGroup.appendChild(situationChoices);

      const specialGroup = doc.createElement("div");
      specialGroup.className = "worry-special-group";
      specialGroup.dataset.role = "special-group";

      const specialLabel = doc.createElement("p");
      specialLabel.className = "worry-group-label";
      specialLabel.textContent = "지금 이야기하기 어렵다면";

      const specialChoices = doc.createElement("div");
      specialChoices.className = "choice-list";
      specialChoices.dataset.role = "special-choices";

      for (const special of content.specialChoices) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-choice";
        btn.dataset.choiceId = special.id;
        btn.dataset.choiceKind = special.kind;
        btn.textContent = special.label;
        specialChoices.appendChild(btn);
      }

      specialGroup.appendChild(specialLabel);
      specialGroup.appendChild(specialChoices);

      const hintEl = doc.createElement("p");
      hintEl.className = "dialogue-hint";
      hintEl.dataset.role = "hint";
      hintEl.textContent = "가까운 이야기를 고르거나 건너뛰기로 오두막으로 돌아갈 수 있어.";

      const dialogueActions = doc.createElement("div");
      dialogueActions.className = "dialogue-actions";

      const skipBtn = doc.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn btn-secondary dialogue-skip";
      skipBtn.dataset.action = "skip";
      skipBtn.textContent = "건너뛰기";

      dialogueActions.appendChild(skipBtn);

      dialogueCard.appendChild(speakerEl);
      dialogueCard.appendChild(speechBubble);
      dialogueCard.appendChild(topicGroup);
      dialogueCard.appendChild(specialGroup);
      dialogueCard.appendChild(hintEl);
      dialogueCard.appendChild(dialogueActions);
      section.appendChild(dialogueCard);
      container.appendChild(section);

      const renderAxisAndSituations = () => {
        axisList.replaceChildren();
        for (const axis of content.axes) {
          const isSelected = axis.axisId === selectedAxisId;
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = isSelected ? "btn btn-axis is-selected" : "btn btn-axis";
          btn.dataset.axisId = axis.axisId;
          btn.setAttribute("aria-pressed", String(isSelected));
          btn.textContent = isSelected ? `선택됨 · ${axis.label}` : axis.label;
          axisList.appendChild(btn);
        }

        situationChoices.replaceChildren();
        const activeAxis = content.axes.find((a) => a.axisId === selectedAxisId) || content.axes[0];
        if (activeAxis) {
          for (const sitId of activeAxis.situationIds) {
            const sit = content.situations[sitId];
            if (!sit) continue;
            const btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-choice";
            btn.dataset.choiceKind = "situation";
            btn.dataset.situationId = sit.situationId;
            btn.dataset.sceneId = sit.sceneId;
            btn.textContent = sit.label;
            situationChoices.appendChild(btn);
          }
        }
      };

      const findTargetButton = (event, selectorAttr) => {
        const target = event.target;
        if (target && typeof target.closest === "function") {
          return target.closest(`[${selectorAttr}]`);
        }
        return null;
      };

      scope.addEventListener(axisList, "click", (event) => {
        const btn =
          findTargetButton(event, "data-axis-id") ||
          (event.target && event.target.dataset && event.target.dataset.axisId ? event.target : null);
        if (!btn) return;
        selectedAxisId = btn.dataset.axisId;
        renderAxisAndSituations();
      });

      scope.addEventListener(situationChoices, "click", (event) => {
        const btn =
          findTargetButton(event, "data-situation-id") ||
          (event.target && event.target.dataset && event.target.dataset.situationId ? event.target : null);
        if (!btn) return;
        const sit = content.situations[btn.dataset.situationId];
        if (!sit) return;
        const nextDraft = {
          ...activeDraft,
          mode: "full",
          axisId: sit.axisId,
          situationId: sit.situationId,
          sceneId: sit.sceneId,
        };
        state.set({ lastChoiceId: sit.situationId });
        audio.playChime(["C5", "E5", "G5"]);
        navigate("S04", { draft: nextDraft });
      });

      scope.addEventListener(specialChoices, "click", (event) => {
        const btn =
          findTargetButton(event, "data-choice-id") ||
          (event.target && event.target.dataset && event.target.dataset.choiceId ? event.target : null);
        if (!btn) return;
        const special = content.specialChoices.find((s) => s.id === btn.dataset.choiceId);
        if (!special) return;

        state.set({ lastChoiceId: special.id });
        if (special.kind === "quick-30s") {
          audio.playChime(["E5", "G5"]);
          navigate("S07", { draft: { ...activeDraft, mode: "quick-30s" } });
          return;
        }
        if (special.kind === "relief") {
          audio.playChime(["E5", "G5"]);
          navigate("S05", { entry: "relief" });
          return;
        }
        if (special.kind === "crisis") {
          // 안전 경로: 일반 편지·응원·답장을 만들지 않고 S09(crisis)로만 이동한다(SAFE-01, LTR-03).
          audio.stopAll();
          navigate("S09", { origin: "crisis", returnTo: null });
        }
      });

      const exitToCabin = (reason) => {
        audio.stopAll();
        state.set({ lastExitReason: reason });
        navigate("S02", { exitReason: reason });
      };

      scope.addEventListener(skipBtn, "click", () => {
        audio.playChime(["G4", "B4"]);
        exitToCabin("skip");
      });

      scope.addEventListener(abortBtn, "click", () => exitToCabin("abort"));

      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          exitToCabin("abort");
        }
      });

      renderAxisAndSituations();
    },
  };
}
