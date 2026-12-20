import { formatLocalDate } from "../core/routineDomain.js";
import {
  listLettersWithReplies,
  markReplyOpened,
  markStepDone,
} from "../storage/routineMemoryStore.js";

/**
 * S08 우편함 화면 (V2-P2-02, PRD LTR-07·LTR-10, QA07·QA14 메모리 범위).
 *
 * - 편지·답장·[해냈어] 기록은 AppState.memoryRecords에 두고 main.js가 이 기기의 localStorage에
 *   동기화한다(D-025·V2-P0-15). 서버로 전송하지 않으며 설정(S10)에서 전체 삭제할 수 있다.
 * - 다음 날 답장 해금은 기기 로컬 날짜(`unlockLocalDate`)로 판정하며, 열지 않아도 사라지지 않는다.
 * - 완료율이나 미완료 개수는 표시하지 않으며 [해냈어]는 사용자가 직접 누를 때만 1회 기록한다.
 * - 사용자 화면에 내부 개발 표기(화면 ID·작업 ID·Phase·임시 등)를 노출하지 않는다(L10).
 */
export function createMailboxScreen() {
  return {
    mount({ container, scope, state, audio, navigate, params = {} }) {
      const doc = container.ownerDocument || globalThis.document;
      const getToday = () => params.todayLocalDate || formatLocalDate();

      const section = doc.createElement("section");
      section.className = "screen mailbox-screen";
      section.setAttribute("aria-label", "우편함");
      section.dataset.screenId = "S08";

      const topBar = doc.createElement("header");
      topBar.className = "scene-topbar";

      const badgeEl = doc.createElement("span");
      badgeEl.className = "scene-badge";
      badgeEl.textContent = "우편함";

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
      heading.textContent = "우편함";
      section.appendChild(heading);

      const storageNotice = doc.createElement("div");
      storageNotice.className = "notice-card mailbox-notice";
      storageNotice.dataset.role = "mailbox-notice";

      const noticeText = doc.createElement("p");
      noticeText.textContent =
        "편지와 다음 날 답장은 이 기기에만 보관돼요. 서버로 보내지 않고, 설정에서 언제든 모두 지울 수 있어요.";
      storageNotice.appendChild(noticeText);
      section.appendChild(storageNotice);

      const listEl = doc.createElement("div");
      listEl.className = "mailbox-list";
      listEl.dataset.role = "mailbox-list";
      section.appendChild(listEl);

      const reactionEl = doc.createElement("p");
      reactionEl.className = "mailbox-reaction";
      reactionEl.dataset.role = "mailbox-reaction";
      reactionEl.setAttribute("role", "status");
      reactionEl.hidden = true;
      section.appendChild(reactionEl);

      const actions = doc.createElement("div");
      actions.className = "step-actions";

      const backHomeBtn = doc.createElement("button");
      backHomeBtn.type = "button";
      backHomeBtn.className = "btn btn-primary";
      backHomeBtn.dataset.action = "back-home";
      backHomeBtn.textContent = "오두막으로 돌아가기";

      actions.appendChild(backHomeBtn);
      section.appendChild(actions);
      container.appendChild(section);

      const renderList = () => {
        const currentRecords = state.get("memoryRecords") || {
          letters: [],
          replies: [],
          activity: { visitCount: 0, doneCount: 0, lastVisitLocalDate: null },
          nextSeq: 1,
        };
        const { entries, unreadCount } = listLettersWithReplies({
          letters: currentRecords.letters,
          replies: currentRecords.replies,
          todayLocalDate: getToday(),
        });
        section.dataset.unreadReplyCount = String(unreadCount);
        listEl.replaceChildren();

        if (entries.length === 0) {
          const emptyCard = doc.createElement("div");
          emptyCard.className = "notice-card mailbox-empty";
          emptyCard.dataset.role = "mailbox-empty";

          const emptyP = doc.createElement("p");
          emptyP.textContent =
            "아직 받은 편지가 없어요. 오두막에서 이야기를 나누면 오늘의 편지와 내일 도착할 답장이 이곳에 모여요.";
          emptyCard.appendChild(emptyP);
          listEl.appendChild(emptyCard);
          return;
        }

        for (const { letter, reply } of entries) {
          const card = doc.createElement("article");
          card.className = "mailbox-card";
          card.dataset.letterId = letter.letterId;
          card.dataset.replyStatus = reply ? reply.status : "none";

          const header = doc.createElement("div");
          header.className = "mailbox-card-header";

          const dateEl = doc.createElement("p");
          dateEl.className = "mailbox-date";
          dateEl.textContent = `${letter.createdLocalDate} · ${letter.mode === "quick-30s" ? "짧은 편지" : "오늘의 편지"}`;
          header.appendChild(dateEl);

          if (reply) {
            const statusTag = doc.createElement("span");
            statusTag.className =
              reply.status === "arrived"
                ? "mailbox-status mailbox-status--arrived"
                : "mailbox-status";
            statusTag.dataset.role = "reply-status";
            statusTag.textContent =
              reply.status === "arrived"
                ? "새 답장 도착"
                : reply.status === "opened"
                  ? "답장 읽음"
                  : `${reply.unlockLocalDate} 도착 예정`;
            header.appendChild(statusTag);
          }

          card.appendChild(header);

          const body = doc.createElement("div");
          body.className = "mailbox-body";
          for (const paraText of letter.paragraphs || []) {
            const p = doc.createElement("p");
            p.className = "mailbox-paragraph";
            p.textContent = paraText;
            body.appendChild(p);
          }
          card.appendChild(body);

          if (letter.stepLabel) {
            const stepRow = doc.createElement("div");
            stepRow.className = "mailbox-step-row";

            const stepLabel = doc.createElement("p");
            stepLabel.className = "mailbox-step-label";
            stepLabel.textContent = `챙겨 둔 한 걸음: ${letter.stepLabel}`;
            stepRow.appendChild(stepLabel);

            if (letter.doneAtLocalDate) {
              const doneBadge = doc.createElement("span");
              doneBadge.className = "mailbox-done-label";
              doneBadge.dataset.role = "step-done-label";
              doneBadge.textContent = `해냈어 · ${letter.doneAtLocalDate}`;
              stepRow.appendChild(doneBadge);
            } else {
              const doneBtn = doc.createElement("button");
              doneBtn.type = "button";
              doneBtn.className = "btn btn-secondary mailbox-action-btn";
              doneBtn.dataset.action = "mark-step-done";
              doneBtn.dataset.letterId = letter.letterId;
              doneBtn.textContent = "해냈어";
              stepRow.appendChild(doneBtn);
            }
            card.appendChild(stepRow);
          }

          if (reply) {
            const replyBox = doc.createElement("div");
            replyBox.className = "mailbox-reply-box";
            replyBox.dataset.role = "reply-box";

            if (reply.status === "pending") {
              const waitText = doc.createElement("p");
              waitText.className = "mailbox-paragraph";
              waitText.textContent = `잎콩이의 긴 답장은 ${reply.unlockLocalDate}부터 열어 볼 수 있어.`;
              replyBox.appendChild(waitText);
            } else if (reply.status === "arrived") {
              const openBtn = doc.createElement("button");
              openBtn.type = "button";
              openBtn.className = "btn btn-primary mailbox-action-btn";
              openBtn.dataset.action = "open-reply";
              openBtn.dataset.replyId = reply.replyId;
              openBtn.textContent = "도착한 답장 열어 보기";
              replyBox.appendChild(openBtn);
            } else {
              const openedTitle = doc.createElement("p");
              openedTitle.className = "step-note-title";
              openedTitle.textContent = `잎콩이의 답장 (${reply.openedAtLocalDate} 읽음)`;
              const openedBody = doc.createElement("p");
              openedBody.className = "mailbox-paragraph";
              openedBody.textContent = reply.bodyText || reply.previewText;
              replyBox.appendChild(openedTitle);
              replyBox.appendChild(openedBody);
            }
            card.appendChild(replyBox);
          }

          listEl.appendChild(card);
        }
      };

      const findButtonWithAttr = (event, attrName) => {
        const target = event.target;
        if (target && typeof target.closest === "function") {
          return target.closest(`[${attrName}]`);
        }
        return null;
      };

      scope.addEventListener(listEl, "click", (event) => {
        const openBtn = findButtonWithAttr(event, "data-reply-id");
        if (openBtn && openBtn.dataset.action === "open-reply") {
          const nextRecords = markReplyOpened(state.get("memoryRecords"), {
            replyId: openBtn.dataset.replyId,
            openedAtLocalDate: getToday(),
          });
          state.set({ memoryRecords: nextRecords });
          reactionEl.hidden = false;
          reactionEl.textContent = "잎콩이의 답장을 열어 봤어. 언제든 다시 꺼내 읽을 수 있어.";
          audio.playChime(["E5", "G5"]);
          renderList();
          return;
        }

        const doneBtn = findButtonWithAttr(event, "data-letter-id");
        if (doneBtn && doneBtn.dataset.action === "mark-step-done") {
          const res = markStepDone(state.get("memoryRecords"), {
            letterId: doneBtn.dataset.letterId,
            doneAtLocalDate: getToday(),
          });
          if (res.changed) {
            state.set({ memoryRecords: res.records });
            reactionEl.hidden = false;
            reactionEl.textContent = "해냈다고 알려 줘서 정말 반가워! 작은 한 걸음을 직접 밟아 냈구나.";
            audio.playChime(["C5", "E5", "G5"]);
            renderList();
          }
        }
      });

      scope.addEventListener(goHomeBtn, "click", () => navigate("S02"));
      scope.addEventListener(backHomeBtn, "click", () => navigate("S02"));
      scope.addEventListener(doc, "keydown", (event) => {
        if (event.key === "Escape") {
          navigate("S02");
        }
      });

      renderList();
    },
  };
}
