import { SceneEngine } from "../core/sceneEngine.js";
import { createCharacterElement } from "../content/characters.js";

/**
 * 데이터 주도 장면 플레이어 (V2-P1-03, PRD RTN-04·RTN-05).
 *
 * - 사용자 이름 및 모든 대사·화자·선택지는 반드시 textContent로만 렌더한다(innerHTML 미사용).
 * - 화면 이동/종료 시 scope.dispose()가 타이머·리스너·엔진·오디오를 일괄 해제한다.
 */
export function createScenePlayerScreen(scenario) {
  return {
    mount({ container, scope, state, audio, navigate, params = {}, setSnapshotProvider }) {
      const doc = container.ownerDocument || globalThis.document;

      const engine = new SceneEngine(scenario, {
        userName: state.get("userName"),
        defaultReturnTarget: "S02",
        onExit: ({ reason, target, selectedChoices }) => {
          const lastChoice = selectedChoices.at(-1)?.choiceId ?? null;
          audio.stopAll();
          if (target === "S05") {
            state.set({ lastChoiceId: lastChoice });
            navigate("S05", { entry: "relief" });
            return;
          }
          state.set({
            lastExitReason: reason,
            lastChoiceId: lastChoice,
          });
          navigate(target, { exitReason: reason });
        },
      });

      if (typeof setSnapshotProvider === "function") {
        setSnapshotProvider(() => ({
          resumeNodeId: engine.getSnapshot().nodeId,
        }));
      }

      scope.addDisposer(() => engine.dispose());
      scope.addDisposer(() => audio.stopAll());

      const section = doc.createElement("section");
      section.className = "screen scene-player";
      section.setAttribute("aria-label", "이야기 장면");
      section.dataset.screenId = "S04-sample";

      // 상단 바: 장면 배지 + 오두막으로 (크기를 통일해 한 줄에 배치)
      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.dataset.role = "badge";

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

      // 캐릭터 무대
      const stageEl = doc.createElement("div");
      stageEl.className = "character-stage";
      stageEl.dataset.role = "stage";
      section.appendChild(stageEl);

      // 대화 카드
      const dialogueCard = doc.createElement("div");
      dialogueCard.className = "dialogue-card";
      dialogueCard.dataset.role = "dialogue-card";

      const speakerEl = doc.createElement("p");
      speakerEl.className = "dialogue-speaker";
      speakerEl.dataset.role = "speaker";

      const speechBubble = doc.createElement("div");
      speechBubble.className = "speech-bubble speech-bubble--scene";

      const textEl = doc.createElement("p");
      textEl.className = "dialogue-text";
      textEl.dataset.role = "text";
      speechBubble.appendChild(textEl);

      const hintEl = doc.createElement("p");
      hintEl.className = "dialogue-hint";
      hintEl.dataset.role = "hint";

      const choicesEl = doc.createElement("div");
      choicesEl.className = "choice-list";
      choicesEl.dataset.role = "choices";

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
      nextBtn.textContent = "다음";

      dialogueActions.appendChild(skipBtn);
      dialogueActions.appendChild(nextBtn);

      dialogueCard.appendChild(speakerEl);
      dialogueCard.appendChild(speechBubble);
      dialogueCard.appendChild(choicesEl);
      dialogueCard.appendChild(hintEl);
      dialogueCard.appendChild(dialogueActions);
      section.appendChild(dialogueCard);

      container.appendChild(section);

      let transitionTimerId = null;

      const render = (snapshot) => {
        if (!snapshot.node) return;
        const { node } = snapshot;

        section.dataset.nodeId = node.id;
        section.dataset.nodeType = node.type;

        // 모든 텍스트는 textContent로만 설정 (XSS 방지, v1 L1258 결함 비이월)
        badgeEl.textContent = node.badge || "";
        speakerEl.textContent = node.speaker || "";
        speakerEl.hidden = !node.speaker;
        textEl.textContent = node.renderedText || "";
        hintEl.textContent = node.hint || "";
        hintEl.hidden = !node.hint;

        // 캐릭터 영역 재구성 (replaceChildren 사용, innerHTML 미사용)
        stageEl.replaceChildren();
        const castList =
          Array.isArray(node.cast) && node.cast.length > 0
            ? node.cast
            : node.characterId
              ? [{ characterId: node.characterId }]
              : [];
        for (const member of castList) {
          stageEl.appendChild(
            createCharacterElement(doc, member.characterId, { pose: member.pose, showRole: false })
          );
        }

        // 선택지 영역
        choicesEl.replaceChildren();
        if (node.type === "choice" && Array.isArray(node.choices)) {
          choicesEl.hidden = false;
          nextBtn.hidden = true;

          for (const choice of node.choices) {
            const btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-choice";
            btn.dataset.choiceId = choice.id;
            btn.textContent = choice.renderedLabel;
            choicesEl.appendChild(btn);
          }
        } else {
          choicesEl.hidden = true;
          nextBtn.hidden = false;
          nextBtn.textContent = node.type === "ending" ? "오두막으로 돌아가기" : "다음";
        }

        // 모션 감소가 꺼져 있을 때만 짧은 전환 클래스 표시 (scope 타이머로 자동 해제)
        if (transitionTimerId !== null) {
          scope.clearTimeout(transitionTimerId);
          transitionTimerId = null;
        }
        if (!state.get("reducedMotion")) {
          dialogueCard.classList.add("is-entering");
          transitionTimerId = scope.setTimeout(() => {
            dialogueCard.classList.remove("is-entering");
            transitionTimerId = null;
          }, 180);
        }
      };

      const unsubscribe = engine.subscribe(render);
      scope.addDisposer(unsubscribe);

      scope.addEventListener(nextBtn, "click", () => {
        audio.playChime(["E5", "G5"]);
        engine.next();
      });

      // 선택지 클릭은 이벤트 위임으로 처리해 노드 변경마다 리스너가 쌓이지 않게 함
      scope.addEventListener(choicesEl, "click", (event) => {
        const target = event.target;
        const btn =
          target && typeof target.closest === "function"
            ? target.closest("[data-choice-id]")
            : target && target.dataset && target.dataset.choiceId
              ? target
              : null;
        if (!btn) return;
        audio.playChime(["C5", "E5", "G5"]);
        engine.selectChoice(btn.dataset.choiceId);
      });

      scope.addEventListener(skipBtn, "click", () => {
        audio.playChime(["G4", "B4"]);
        engine.skip();
      });

      scope.addEventListener(abortBtn, "click", () => {
        engine.abort("S02");
      });

      // 키보드 접근성: Escape로 즉시 오두막 복귀
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          engine.abort("S02");
        }
      });

      engine.start({
        userName: state.get("userName"),
        startNodeId: params.resumeNodeId,
      });
    },
  };
}
