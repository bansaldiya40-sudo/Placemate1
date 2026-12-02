import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  DIALOGFLOW_CONFIG,
  DIALOGFLOW_MESSENGER_SCRIPT_URL,
  type DialogflowConfig,
  isDialogflowConfigured,
} from '../config/dialogflowConfig';
import { openDialogflowChat } from '../utils/dialogflowControls';
import {
  type ParsedOpportunityCard,
  parseOpportunityReply,
} from '../utils/parseOpportunityReply';
import { Mate } from './Mate';

export type DialogflowWidgetStatus = 'unconfigured' | 'loading' | 'ready' | 'error';

const MATE_CHAT_ICON_SRC = '/mate-badge-icon.svg';
const DF_PORTAL_ID = 'placemate-df-portal';

interface DfMessengerElement extends HTMLElement {
  botWriting?: boolean;
  apiUri?: string;
  renderCustomText?: (text: string, isBot?: boolean) => void;
  requestUpdate?: () => void;
}

interface DfChatElement extends HTMLElement {
  botWriting?: boolean;
  requestUpdate?: () => void;
}

interface DfMessageListElement extends HTMLElement {
  showBotWriting?: boolean;
  requestUpdate?: () => void;
}

interface DfMessageElement extends HTMLElement {
  text?: string;
}

/**
 * Ensures there is strictly ONE fixed-position portal container directly under
 * `document.body` (completely outside `#root` and normal document flow), and
 * strictly ONE `<df-messenger>` custom element mounted for the entire session.
 */
function getOrCreateSingletonMessenger(config: DialogflowConfig): DfMessengerElement | null {
  if (typeof document === 'undefined') return null;

  let portal = document.getElementById(DF_PORTAL_ID);
  if (!portal) {
    portal = document.createElement('div');
    portal.id = DF_PORTAL_ID;
    document.body.appendChild(portal);
  }

  // Deduplicate if any extra <df-messenger> ever existed
  const existingNodes = Array.from(
    document.querySelectorAll<DfMessengerElement>('df-messenger')
  );
  let messenger = existingNodes[0] ?? null;

  if (existingNodes.length > 1) {
    existingNodes.slice(1).forEach((dup) => dup.remove());
  }

  if (!messenger) {
    messenger = document.createElement('df-messenger') as DfMessengerElement;
    messenger.setAttribute('intent', config.intent);
    messenger.setAttribute('chat-title', config.chatTitle);
    messenger.setAttribute('agent-id', config.agentId);
    messenger.setAttribute('language-code', config.languageCode);
    messenger.setAttribute('chat-icon', MATE_CHAT_ICON_SRC);
    if (config.apiUri) {
      messenger.setAttribute('api-uri', config.apiUri);
    }
    portal.appendChild(messenger);
  } else {
    if (config.apiUri && messenger.getAttribute('api-uri') !== config.apiUri) {
      messenger.setAttribute('api-uri', config.apiUri);
      messenger.apiUri = config.apiUri;
    }
    if (messenger.parentElement !== portal) {
      portal.appendChild(messenger);
    }
  }

  return messenger;
}

/**
 * Explicitly clears Dialogflow Messenger's internal three-dot typing indicator
 * (`botWriting` / `showBotWriting`). Google's bundled `messenger-internal.min.js`
 * fails to reset `botWriting` on network-level XHR errors, which otherwise leaves
 * the typing indicator animating indefinitely.
 */
function clearMessengerTypingState(el: DfMessengerElement | null): void {
  if (!el) return;
  try {
    el.botWriting = false;
    el.requestUpdate?.();

    const dfChat = el.shadowRoot?.querySelector<DfChatElement>('df-messenger-chat');
    if (dfChat) {
      dfChat.botWriting = false;
      dfChat.requestUpdate?.();

      const messageList =
        dfChat.shadowRoot?.querySelector<DfMessageListElement>('df-message-list');
      if (messageList) {
        messageList.showBotWriting = false;
        messageList.requestUpdate?.();
      }
    }
  } catch {
    // Best-effort recovery only
  }
}

/**
 * Safely renders a parsed opportunity item using pure DOM nodes + textContent
 * (never innerHTML) so bot replies remain completely XSS-safe.
 */
function buildOpportunityCardElement(item: ParsedOpportunityCard): HTMLElement {
  const card = document.createElement('div');
  card.className = 'mate-opp-card';

  const header = document.createElement('div');
  header.className = 'mate-opp-header';

  const companyEl = document.createElement('div');
  companyEl.className = 'mate-opp-company';
  companyEl.textContent = item.company;
  header.appendChild(companyEl);

  if (item.type) {
    const typeChip = document.createElement('span');
    typeChip.className = 'mate-opp-type';
    typeChip.textContent = item.type;
    header.appendChild(typeChip);
  }

  card.appendChild(header);

  const roleEl = document.createElement('div');
  roleEl.className = 'mate-opp-role';
  roleEl.textContent = item.role;
  card.appendChild(roleEl);

  if (item.package || item.location) {
    const chips = document.createElement('div');
    chips.className = 'mate-opp-chips';

    if (item.package) {
      const pkgChip = document.createElement('span');
      pkgChip.className = 'mate-opp-chip mate-opp-chip-mint';
      pkgChip.textContent = item.package;
      chips.appendChild(pkgChip);
    }

    if (item.location) {
      const locChip = document.createElement('span');
      locChip.className = 'mate-opp-chip mate-opp-chip-cream';
      locChip.textContent = item.location;
      chips.appendChild(locChip);
    }

    card.appendChild(chips);
  }

  if (item.deadline) {
    const deadlineEl = document.createElement('div');
    deadlineEl.className = 'mate-opp-deadline';
    deadlineEl.textContent = `Deadline: ${item.deadline}`;
    card.appendChild(deadlineEl);
  }

  return card;
}

function upsertStyle(root: ShadowRoot | null | undefined, id: string, css: string): void {
  if (!root) return;
  let style = root.querySelector<HTMLStyleElement>(`style[data-mate-theme="${id}"]`);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('data-mate-theme', id);
    root.appendChild(style);
  }
  if (style.textContent !== css) {
    style.textContent = css;
  }
}

/**
 * Scrolls ONLY the internal `#messageList` container to its newest message and
 * resets any accidental scroll offset on `.chat-wrapper` so header and input stay locked.
 */
function scrollMessageListToBottom(
  messageListRoot: ShadowRoot | null | undefined,
  chatRoot?: ShadowRoot | null
): void {
  if (!messageListRoot) return;
  try {
    const listEl = messageListRoot.querySelector<HTMLElement>('#messageList');
    const chatWrapper = chatRoot?.querySelector<HTMLElement>('.chat-wrapper');
    window.requestAnimationFrame(() => {
      if (chatWrapper && chatWrapper.scrollTop !== 0) {
        chatWrapper.scrollTop = 0;
      }
      if (listEl) {
        listEl.scrollTop = listEl.scrollHeight;
      }
    });
  } catch {
    // Safe no-op
  }
}

/**
 * Styles any dynamically inserted `df-chips` nodes inside `df-message-list`.
 */
function styleDynamicChips(messageListRoot: ShadowRoot | null | undefined): void {
  if (!messageListRoot) return;
  try {
    const chipsElements = messageListRoot.querySelectorAll<HTMLElement>('df-chips');
    chipsElements.forEach((chipHost) => {
      upsertStyle(
        chipHost.shadowRoot,
        'chips',
        `
          .df-chips-wrapper {
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
            padding: 2px 0 !important;
          }
          .df-chips-wrapper a {
            border-radius: 9999px !important;
            border: 2px solid #14213D !important;
            background-color: #FFFFFF !important;
            color: #14213D !important;
            font-weight: 700 !important;
            box-shadow: 2px 2px 0 #14213D !important;
          }
          .df-chips-wrapper a:hover {
            background-color: #CFF3E0 !important;
          }
        `
      );
    });
  } catch {
    // Cosmetic only
  }
}

/**
 * Scans bot message bubbles inside `df-message-list` and upgrades structured
 * opportunity list replies into compact Buddy System cards without mutating
 * LitElement's template children inside `.message.bot-message`. If parsing
 * returns null or fails, the original bot text stays completely untouched.
 */
function enhanceBotOpportunityMessages(messageListRoot: ShadowRoot | null | undefined): boolean {
  if (!messageListRoot) return false;
  let upgradedAny = false;

  try {
    const botBubbles = messageListRoot.querySelectorAll<HTMLElement>(
      '#messageList .message.bot-message:not(.mate-opp-bubble)'
    );

    botBubbles.forEach((bubble) => {
      if (bubble.dataset.mateParsed) return;

      const dfMessage = bubble.closest('df-message') as DfMessageElement | null;
      let originalText = typeof dfMessage?.text === 'string' ? dfMessage.text.trim() : '';

      if (!originalText) {
        const clone = bubble.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('.visually-hidden').forEach((node) => node.remove());
        originalText = (clone.textContent || '').trim();
      }

      if (!originalText) return;

      const parsed = parseOpportunityReply(originalText);
      if (!parsed || parsed.opportunities.length === 0) {
        bubble.dataset.mateParsed = 'text';
        return;
      }

      const hostParent = bubble.parentElement;
      if (!hostParent) {
        bubble.dataset.mateParsed = 'text';
        return;
      }

      let cardBubble: HTMLDivElement | null = null;
      try {
        cardBubble = document.createElement('div');
        cardBubble.className = 'message bot-message mate-opp-bubble';
        cardBubble.dataset.mateParsed = 'cards';

        if (parsed.intro) {
          const introEl = document.createElement('p');
          introEl.className = 'mate-opp-intro';
          introEl.textContent = parsed.intro;
          cardBubble.appendChild(introEl);
        }

        const listEl = document.createElement('div');
        listEl.className = 'mate-opp-list';
        parsed.opportunities.forEach((opp) => {
          listEl.appendChild(buildOpportunityCardElement(opp));
        });
        cardBubble.appendChild(listEl);

        if (parsed.outro) {
          const outroEl = document.createElement('p');
          outroEl.className = 'mate-opp-outro';
          outroEl.textContent = parsed.outro;
          cardBubble.appendChild(outroEl);
        }

        // Preserve LitElement's template children intact by inserting a sibling
        // card container and hiding the original bubble via CSS.
        hostParent.insertBefore(cardBubble, bubble.nextSibling);
        bubble.classList.add('mate-opp-source-hidden');
        bubble.dataset.mateParsed = 'cards';
        upgradedAny = true;
      } catch {
        // Guaranteed fallback to original bot text if DOM rendering fails
        cardBubble?.remove();
        bubble.classList.remove('mate-opp-source-hidden');
        bubble.dataset.mateParsed = 'text';
      }
    });
  } catch {
    // Safe no-op if Shadow DOM structure is inaccessible
  }

  return upgradedAny;
}

/**
 * Attaches a non-invasive scroll-position guard to the native launcher toggle
 * button so opening or closing the floating widget never shifts the page scroll.
 */
function attachLauncherScrollGuard(root: ShadowRoot): void {
  try {
    const widgetIcon = root.querySelector<HTMLButtonElement>('button#widgetIcon');
    if (!widgetIcon || widgetIcon.dataset.mateScrollGuard === '1') return;
    widgetIcon.dataset.mateScrollGuard = '1';

    widgetIcon.addEventListener(
      'click',
      () => {
        const savedX = window.scrollX;
        const savedY = window.scrollY;
        const restore = () => {
          if (window.scrollX !== savedX || window.scrollY !== savedY) {
            window.scrollTo({ left: savedX, top: savedY, behavior: 'instant' as ScrollBehavior });
          }
        };
        window.requestAnimationFrame(restore);
        window.setTimeout(restore, 140);
      },
      { capture: true, passive: true }
    );
  } catch {
    // Best-effort guard only
  }
}

/**
 * Safely injects Buddy System cosmetic & layout-containment rules into open
 * Shadow DOM roots of the official `<df-messenger>` widget without altering
 * Dialogflow behavior, network calls, or intents.
 */
function applyMateShadowTheme(el: HTMLElement | null): {
  chatRoot: ShadowRoot | null;
  messageListRoot: ShadowRoot | null;
} {
  if (!el) return { chatRoot: null, messageListRoot: null };

  try {
    const root = el.shadowRoot;
    if (!root) return { chatRoot: null, messageListRoot: null };

    upsertStyle(
      root,
      'launcher',
      `
        .df-messenger-wrapper {
          position: fixed !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 0 !important;
          height: 0 !important;
          overflow: visible !important;
          box-sizing: border-box !important;
        }
        button#widgetIcon {
          position: fixed !important;
          right: 16px !important;
          bottom: 16px !important;
          box-sizing: border-box !important;
          border: 2px solid #14213D !important;
          box-shadow: 3px 3px 0 #14213D !important;
          background-color: #1F7A5C !important;
        }
        button#widgetIcon:focus-visible {
          outline: 3px solid #1F7A5C !important;
          outline-offset: 3px !important;
        }
        button#widgetIcon .df-chat-icon {
          height: 44px !important;
          width: 44px !important;
          left: 4px !important;
          top: 4px !important;
          border-radius: 9999px !important;
        }
        @media (max-width: 767px) {
          button#widgetIcon {
            bottom: 76px !important;
            right: 14px !important;
          }
        }
      `
    );

    attachLauncherScrollGuard(root);

    const dfChat = root.querySelector<HTMLElement>('df-messenger-chat');
    if (dfChat?.shadowRoot) {
      // Clean up any legacy stylesheet tag from an earlier mount
      dfChat.shadowRoot.querySelector('style[data-mate-theme="chat-frame"]')?.remove();

      upsertStyle(
        dfChat.shadowRoot,
        'chat-frame-v2',
        `
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          .chat-wrapper {
            position: fixed !important;
            right: 16px !important;
            bottom: 88px !important;
            left: auto !important;
            top: auto !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: flex-start !important;
            width: min(370px, calc(100vw - 24px)) !important;
            max-width: calc(100vw - 24px) !important;
            /* Use clip (not hidden) so scrollIntoView can never scroll .chat-wrapper itself */
            overflow: clip !important;
            contain: layout style !important;
          }
          .chat-wrapper:not(.chat-open) {
            height: 0 !important;
            min-height: 0 !important;
            max-height: 0 !important;
            opacity: 0 !important;
            border: none !important;
            box-shadow: none !important;
            pointer-events: none !important;
          }
          .chat-wrapper.chat-open {
            opacity: 1 !important;
            pointer-events: auto !important;
            border: 2px solid #14213D !important;
            border-radius: 20px !important;
            box-shadow: 4px 4px 0 #14213D !important;
            background-color: #FFF8EC !important;
          }
          .chat-wrapper.chat-open:not(.chat-min) {
            height: min(560px, calc(100dvh - 164px)) !important;
            min-height: min(360px, calc(100dvh - 164px)) !important;
            max-height: calc(100dvh - 164px) !important;
          }
          .chat-wrapper.chat-open.chat-min {
            height: auto !important;
            max-height: 160px !important;
          }
          df-messenger-titlebar {
            display: block !important;
            flex: 0 0 auto !important;
            width: 100% !important;
            z-index: 2 !important;
          }
          df-message-list {
            display: flex !important;
            flex: 1 1 0% !important;
            flex-direction: column !important;
            min-height: 0 !important;
            min-width: 0 !important;
            width: 100% !important;
            overflow: clip !important;
            background-color: #FFF8EC !important;
          }
          df-messenger-user-input {
            display: block !important;
            flex: 0 0 auto !important;
            width: 100% !important;
            z-index: 2 !important;
          }
          @media (max-width: 767px) {
            .chat-wrapper {
              right: 12px !important;
              bottom: 144px !important;
              left: auto !important;
              top: auto !important;
              width: calc(100vw - 24px) !important;
              max-width: 400px !important;
            }
            .chat-wrapper.chat-open:not(.chat-min) {
              height: min(66dvh, calc(100dvh - 224px)) !important;
              min-height: min(320px, calc(100dvh - 224px)) !important;
              max-height: calc(100dvh - 224px) !important;
            }
          }
        `
      );

      // Lock titlebar height and crisp bottom divider
      const titlebar = dfChat.shadowRoot.querySelector<HTMLElement>('df-messenger-titlebar');
      if (titlebar?.shadowRoot) {
        upsertStyle(
          titlebar.shadowRoot,
          'titlebar',
          `
            .title-wrapper {
              border-radius: 0 !important;
              height: 52px !important;
              min-height: 52px !important;
              border-bottom: 2px solid #14213D !important;
              box-shadow: none !important;
              font-family: "Bricolage Grotesque", "DM Sans", ui-sans-serif, system-ui, sans-serif !important;
            }
            .title-wrapper h2 {
              font-family: "Bricolage Grotesque", "DM Sans", ui-sans-serif, system-ui, sans-serif !important;
              font-weight: 800 !important;
              font-size: 17px !important;
              letter-spacing: -0.01em !important;
            }
          `
        );
      }

      // Lock input bar at bottom with crisp top divider and clip overflow
      const userInput = dfChat.shadowRoot.querySelector<HTMLElement>('df-messenger-user-input');
      if (userInput?.shadowRoot) {
        upsertStyle(
          userInput.shadowRoot,
          'user-input',
          `
            .input-container {
              border-radius: 0 !important;
              overflow: clip !important;
            }
            .input-box-wrapper {
              height: 52px !important;
              min-height: 52px !important;
              border-top: 2px solid #14213D !important;
              background-color: #FFFFFF !important;
              padding-right: 6px !important;
            }
            .input-container input {
              border-radius: 0 !important;
              font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif !important;
              font-size: 14px !important;
              color: #14213D !important;
            }
          `
        );
      }

      const messageList = dfChat.shadowRoot.querySelector<HTMLElement>('df-message-list');
      if (messageList?.shadowRoot) {
        upsertStyle(
          messageList.shadowRoot,
          'message-bubbles',
          `
            *, *::before, *::after {
              box-sizing: border-box !important;
            }
            :host {
              display: flex !important;
              flex-direction: column !important;
              flex: 1 1 0% !important;
              min-height: 0 !important;
              min-width: 0 !important;
              height: 100% !important;
              width: 100% !important;
              overflow: clip !important;
            }
            .message-list-wrapper {
              display: flex !important;
              flex-direction: column !important;
              flex: 1 1 0% !important;
              min-height: 0 !important;
              min-width: 0 !important;
              height: 100% !important;
              width: 100% !important;
              overflow: clip !important;
              background-color: #FFF8EC !important;
            }
            .message-list-wrapper.minimized {
              flex-direction: row !important;
            }
            #messageList {
              display: flex !important;
              flex-direction: column !important;
              flex: 1 1 0% !important;
              min-height: 0 !important;
              min-width: 0 !important;
              width: 100% !important;
              gap: 10px !important;
              padding: 12px 12px 14px 12px !important;
              background-color: #FFF8EC !important;
              font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif !important;
              overflow-y: auto !important;
              overflow-x: hidden !important;
              overscroll-behavior: contain !important;
              -webkit-overflow-scrolling: touch !important;
              word-break: break-word !important;
              overflow-wrap: anywhere !important;
            }
            #messageList > :first-child {
              margin-top: 0 !important;
            }
            #messageList > .animation {
              display: flex !important;
              flex-direction: column !important;
              flex: 0 0 auto !important;
              width: 100% !important;
              min-width: 0 !important;
              margin: 0 !important;
            }
            #messageList df-message {
              display: flex !important;
              flex-direction: column !important;
              flex: 0 0 auto !important;
              width: 100% !important;
              min-width: 0 !important;
              align-self: stretch !important;
            }
            #messageList df-chips,
            #messageList df-card,
            #messageList df-description,
            #messageList df-list,
            #messageList df-accordion,
            #messageList df-button {
              flex: 0 0 auto !important;
              max-width: 100% !important;
              min-width: 0 !important;
            }
            #messageList .message {
              flex: 0 0 auto !important;
              margin-top: 0 !important;
              max-width: 88% !important;
              min-width: 0 !important;
              white-space: pre-line !important;
              word-break: break-word !important;
              overflow-wrap: anywhere !important;
            }
            #messageList .message.bot-message {
              align-self: flex-start !important;
              margin-left: 0 !important;
              margin-right: 0 !important;
              background-color: #FFFFFF !important;
              color: #14213D !important;
              border: 2px solid #14213D !important;
              border-radius: 18px 18px 18px 4px !important;
              box-shadow: 2px 2px 0 #14213D !important;
              padding: 9px 13px !important;
              line-height: 1.45 !important;
            }
            #messageList .message.bot-message.mate-opp-source-hidden {
              display: none !important;
            }
            #messageList .message.bot-message.mate-opp-bubble {
              width: 100% !important;
              max-width: 96% !important;
              padding: 10px 12px !important;
              background-color: #FFF8EC !important;
              white-space: normal !important;
            }
            #messageList .message.user-message {
              align-self: flex-end !important;
              margin-left: 0 !important;
              margin-right: 0 !important;
              background-color: #1F7A5C !important;
              color: #FFFFFF !important;
              border: 2px solid #14213D !important;
              border-radius: 18px 18px 4px 18px !important;
              box-shadow: 2px 2px 0 #14213D !important;
              padding: 9px 13px !important;
              line-height: 1.45 !important;
            }
            .mate-opp-intro,
            .mate-opp-outro {
              margin: 0 0 8px 0;
              font-size: 13px;
              line-height: 1.45;
              color: #14213D;
              font-weight: 500;
            }
            .mate-opp-outro {
              margin: 8px 0 0 0;
            }
            .mate-opp-list {
              display: flex;
              flex-direction: column;
              gap: 8px;
            }
            .mate-opp-card {
              background: #FFFFFF;
              border: 2px solid #14213D;
              border-radius: 14px;
              padding: 10px 11px;
              box-shadow: 2px 2px 0 #14213D;
              min-width: 0;
            }
            .mate-opp-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 8px;
            }
            .mate-opp-company {
              font-family: "Bricolage Grotesque", "DM Sans", sans-serif;
              font-size: 14px;
              font-weight: 800;
              color: #14213D;
              line-height: 1.2;
              min-width: 0;
            }
            .mate-opp-type {
              flex-shrink: 0;
              border: 1.5px solid #14213D;
              background: #C8F169;
              color: #14213D;
              border-radius: 9999px;
              padding: 1px 8px;
              font-size: 10px;
              font-weight: 700;
            }
            .mate-opp-role {
              margin-top: 3px;
              font-size: 12.5px;
              font-weight: 600;
              color: rgba(20, 33, 61, 0.85);
            }
            .mate-opp-chips {
              margin-top: 7px;
              display: flex;
              flex-wrap: wrap;
              gap: 5px;
            }
            .mate-opp-chip {
              display: inline-flex;
              align-items: center;
              border-radius: 9999px;
              border: 1px solid rgba(20, 33, 61, 0.22);
              padding: 2px 8px;
              font-size: 11px;
              font-weight: 700;
              color: #14213D;
            }
            .mate-opp-chip-mint {
              background: #CFF3E0;
              font-family: "JetBrains Mono", ui-monospace, monospace;
            }
            .mate-opp-chip-cream {
              background: #FFF8EC;
            }
            .mate-opp-deadline {
              margin-top: 7px;
              padding-top: 6px;
              border-top: 1px dashed rgba(20, 33, 61, 0.22);
              font-family: "JetBrains Mono", ui-monospace, monospace;
              font-size: 10.5px;
              font-weight: 700;
              color: rgba(20, 33, 61, 0.8);
            }
          `
        );

        styleDynamicChips(messageList.shadowRoot);
        const upgraded = enhanceBotOpportunityMessages(messageList.shadowRoot);
        if (upgraded) {
          scrollMessageListToBottom(messageList.shadowRoot, dfChat.shadowRoot);
        }
        return { chatRoot: dfChat.shadowRoot, messageListRoot: messageList.shadowRoot };
      }

      return { chatRoot: dfChat.shadowRoot, messageListRoot: null };
    }
  } catch {
    // Shadow DOM enhancement is strictly cosmetic; ignore safely if unavailable
  }

  return { chatRoot: null, messageListRoot: null };
}

interface DialogflowMessengerProps {
  /** Optional config override; defaults to DIALOGFLOW_CONFIG */
  config?: DialogflowConfig;
  /** Increment this counter to programmatically expand the official floating widget */
  openSignal?: number;
  /** Reports widget script/custom-element load state */
  onStatusChange?: (status: DialogflowWidgetStatus) => void;
}

/**
 * Official Google Dialogflow ES Messenger Singleton Component
 * -----------------------------------------------------------
 * Mounts strictly ONE `<df-messenger>` element inside a dedicated fixed-position
 * portal directly under `document.body` (completely isolated from `#root` and the
 * page's normal flex/block layout flow), preventing duplicate initialization,
 * page reflows, or scroll jumps across React re-renders.
 */
export const DialogflowMessenger = memo(function DialogflowMessenger({
  config = DIALOGFLOW_CONFIG,
  openSignal = 0,
  onStatusChange,
}: DialogflowMessengerProps) {
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isWaitingForReply, setIsWaitingForReply] = useState(false);
  const onStatusChangeRef = useRef(onStatusChange);
  const replyTimeoutRef = useRef<number | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const rafEnhanceRef = useRef<number | null>(null);
  const isEnhancingRef = useRef(false);

  onStatusChangeRef.current = onStatusChange;

  const configured = isDialogflowConfigured(config);
  const { agentId, chatTitle, intent, languageCode, apiUri } = config;

  useEffect(() => {
    if (!configured) {
      onStatusChangeRef.current?.('unconfigured');
      return;
    }

    let cancelled = false;
    setLoadError(null);
    onStatusChangeRef.current?.('loading');

    const el = getOrCreateSingletonMessenger({
      agentId,
      chatTitle,
      intent,
      languageCode,
      apiUri,
    });

    const runSafeEnhance = (messageListRoot: ShadowRoot, chatRoot: ShadowRoot | null) => {
      if (isEnhancingRef.current || cancelled) return;
      isEnhancingRef.current = true;
      try {
        enhanceBotOpportunityMessages(messageListRoot);
        styleDynamicChips(messageListRoot);
        scrollMessageListToBottom(messageListRoot, chatRoot);
      } finally {
        isEnhancingRef.current = false;
      }
    };

    const attachMessageListObserver = (
      messageListRoot: ShadowRoot | null,
      chatRoot: ShadowRoot | null
    ) => {
      if (!messageListRoot || observerRef.current) return;
      try {
        const listContainer =
          messageListRoot.querySelector('#messageList') ?? messageListRoot;

        const observer = new MutationObserver(() => {
          // Ignore our own DOM updates and coalesce bursts into a single rAF
          if (isEnhancingRef.current || cancelled) return;
          if (rafEnhanceRef.current !== null) return;
          rafEnhanceRef.current = window.requestAnimationFrame(() => {
            rafEnhanceRef.current = null;
            runSafeEnhance(messageListRoot, chatRoot);
          });
        });

        // Observe direct message additions only (prevents deep-subtree feedback loops)
        observer.observe(listContainer, { childList: true, subtree: false });
        observerRef.current = observer;
      } catch {
        // Ignore observer failures safely
      }
    };

    const syncThemeAndObserver = (scrollToBottom = false) => {
      if (cancelled) return;
      const { chatRoot, messageListRoot } = applyMateShadowTheme(el);
      if (messageListRoot) {
        attachMessageListObserver(messageListRoot, chatRoot);
        if (scrollToBottom) {
          scrollMessageListToBottom(messageListRoot, chatRoot);
        }
      }
    };

    const emitThinkingState = (thinking: boolean) => {
      setIsWaitingForReply(thinking);
      window.dispatchEvent(
        new CustomEvent('placemate-df-thinking', { detail: { thinking } })
      );
    };

    const clearReplyTimer = () => {
      if (replyTimeoutRef.current !== null) {
        window.clearTimeout(replyTimeoutRef.current);
        replyTimeoutRef.current = null;
      }
    };

    const markReady = () => {
      if (!cancelled) {
        onStatusChangeRef.current?.('ready');
        syncThemeAndObserver();
        window.setTimeout(() => syncThemeAndObserver(false), 450);
      }
    };

    const showChatError = (message: string, renderInsideChat: boolean) => {
      if (cancelled) return;
      clearReplyTimer();
      clearMessengerTypingState(el);
      emitThinkingState(false);
      setLoadError(message);
      if (renderInsideChat) {
        try {
          el?.renderCustomText?.(message);
          window.setTimeout(() => syncThemeAndObserver(true), 80);
        } catch {
          // Toast remains visible even if custom text render is unavailable
        }
      }
    };

    const handleDfLoaded = () => {
      markReady();
    };

    const handleDfRequestSent = () => {
      if (cancelled) return;
      clearReplyTimer();
      setLoadError(null);
      emitThinkingState(true);
      syncThemeAndObserver(true);
      // Safety fallback: if a network-level error leaves df-messenger's internal
      // typing dots running without firing df-response-received or df-messenger-error,
      // explicitly clear botWriting and surface a clear message.
      replyTimeoutRef.current = window.setTimeout(() => {
        showChatError(
          'PlaceMate took too long to respond. Please check your connection and try sending your message again.',
          true
        );
      }, 22000);
    };

    const handleDfResponseReceived = () => {
      if (cancelled) return;
      clearReplyTimer();
      setLoadError(null);
      emitThinkingState(false);
      onStatusChangeRef.current?.('ready');
      // Parse new bot opportunity lists into cards, style dynamic chips, and scroll newest reply into view
      window.setTimeout(() => syncThemeAndObserver(true), 100);
    };

    const handleDfError = (event: Event) => {
      if (cancelled) return;
      const customEvent = event as CustomEvent<{
        error?: { message?: string; code?: number };
      }>;
      const detailMessage = customEvent.detail?.error?.message;
      const friendlyMessage =
        typeof detailMessage === 'string' && detailMessage.trim().length > 0
          ? detailMessage.trim()
          : 'Unable to reach PlaceMate right now. Please try sending your question again.';

      showChatError(friendlyMessage, true);
    };

    el?.addEventListener('df-messenger-loaded', handleDfLoaded);
    el?.addEventListener('df-request-sent', handleDfRequestSent);
    el?.addEventListener('df-response-received', handleDfResponseReceived);
    el?.addEventListener('df-messenger-error', handleDfError);

    // Ensure bootstrap script exists (loaded async in index.html; injected as fallback if absent)
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${DIALOGFLOW_MESSENGER_SCRIPT_URL}"]`
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = DIALOGFLOW_MESSENGER_SCRIPT_URL;
      script.async = true;
      script.onerror = () => {
        if (!cancelled) {
          setLoadError('Unable to load PlaceMate chat right now. Please refresh the page.');
          onStatusChangeRef.current?.('error');
        }
      };
      document.body.appendChild(script);
    }

    // Fallback check via CustomElementRegistry in case df-messenger-loaded fired before mount
    if ('customElements' in window) {
      if (window.customElements.get('df-messenger')) {
        markReady();
      } else {
        window.customElements
          .whenDefined('df-messenger')
          .then(() => markReady())
          .catch(() => {
            if (!cancelled) {
              setLoadError('Unable to start PlaceMate chat right now. Please refresh the page.');
              onStatusChangeRef.current?.('error');
            }
          });
      }
    }

    return () => {
      cancelled = true;
      clearReplyTimer();
      if (rafEnhanceRef.current !== null) {
        window.cancelAnimationFrame(rafEnhanceRef.current);
        rafEnhanceRef.current = null;
      }
      observerRef.current?.disconnect();
      observerRef.current = null;
      el?.removeEventListener('df-messenger-loaded', handleDfLoaded);
      el?.removeEventListener('df-request-sent', handleDfRequestSent);
      el?.removeEventListener('df-response-received', handleDfResponseReceived);
      el?.removeEventListener('df-messenger-error', handleDfError);
    };
  }, [configured, agentId, chatTitle, intent, languageCode, apiUri]);

  // Programmatically open the official floating Dialogflow Messenger when requested
  useEffect(() => {
    if (!configured || openSignal === 0) return;
    void openDialogflowChat();
  }, [configured, openSignal]);

  if (!configured || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <>
      {/* Non-blocking thinking-mood Mate indicator positioned beside the launcher so it never overlaps the chat input */}
      {isWaitingForReply && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-[80px] right-[80px] z-[60] flex items-center gap-2.5 rounded-full border-2 border-[#14213D] bg-white px-3.5 py-2 shadow-[3px_3px_0_#14213D] md:bottom-5 md:right-[84px]"
        >
          <Mate mood="thinking" size={28} />
          <span className="font-display text-xs font-extrabold text-[#14213D]">
            Mate is thinking
          </span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="buddy-thinking-dot h-1.5 w-1.5 rounded-full bg-[#1F7A5C]" />
            <span className="buddy-thinking-dot buddy-thinking-dot-2 h-1.5 w-1.5 rounded-full bg-[#1F7A5C]" />
            <span className="buddy-thinking-dot buddy-thinking-dot-3 h-1.5 w-1.5 rounded-full bg-[#1F7A5C]" />
          </span>
        </div>
      )}

      {/* Dismissible, non-blocking error toast positioned beside the launcher */}
      {loadError && (
        <div
          role="alert"
          className="fixed bottom-[80px] right-[80px] z-[60] flex max-w-[260px] items-start gap-2.5 rounded-2xl border-2 border-[#14213D] bg-[#FFD9D2] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#8F2412] shadow-[3px_3px_0_#14213D] md:bottom-5 md:right-[84px] md:max-w-xs"
        >
          <p className="flex-1">{loadError}</p>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            aria-label="Dismiss chat notice"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8F2412] transition-colors hover:bg-[#14213D]/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>,
    document.body
  );
});
