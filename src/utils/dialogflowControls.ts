/**
 * Helper utilities to interact safely with the existing official
 * Google Dialogflow ES Messenger (`<df-messenger>`) element and clipboard.
 *
 * - Never creates a second chatbot or modifies Dialogflow agent configuration.
 * - Handles asynchronous script loading and Shadow DOM safely without throwing.
 * - Preserves the user's current page scroll position when opening or focusing chat.
 */

interface DfMessengerElement extends HTMLElement {
  expand?: boolean;
}

function getDfMessengerElement(): DfMessengerElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector<DfMessengerElement>('df-messenger');
}

function getDfChatElement(dfMessenger: DfMessengerElement): HTMLElement | null {
  try {
    return dfMessenger.shadowRoot?.querySelector<HTMLElement>('df-messenger-chat') ?? null;
  } catch {
    return null;
  }
}

/**
 * Restores the exact viewport scroll coordinates immediately (without smooth
 * scroll animation) if a focus/click operation nudged the page.
 */
function preserveScrollPosition(savedX: number, savedY: number): void {
  if (typeof window === 'undefined') return;
  if (window.scrollX !== savedX || window.scrollY !== savedY) {
    window.scrollTo({ left: savedX, top: savedY, behavior: 'instant' as ScrollBehavior });
  }
}

/**
 * Checks whether the existing Dialogflow Messenger chat panel is currently open.
 */
export function isDialogflowChatOpen(dfMessenger?: DfMessengerElement | null): boolean {
  const el = dfMessenger ?? getDfMessengerElement();
  if (!el) return false;

  try {
    const root = el.shadowRoot;
    if (root) {
      const wrapper = root.querySelector<HTMLElement>('.df-messenger-wrapper');
      if (wrapper?.classList.contains('expanded')) {
        return true;
      }

      const dfChat = root.querySelector<HTMLElement>('df-messenger-chat');
      if (dfChat) {
        const openedAttr = dfChat.getAttribute('opened');
        if (dfChat.hasAttribute('opened') && openedAttr !== 'false') {
          return true;
        }

        const chatWrapper = dfChat.shadowRoot?.querySelector<HTMLElement>('.chat-wrapper');
        if (chatWrapper) {
          if (
            chatWrapper.classList.contains('chat-open') ||
            chatWrapper.classList.contains('expanded') ||
            chatWrapper.getAttribute('opened') === 'true'
          ) {
            return true;
          }
          const style = window.getComputedStyle(chatWrapper);
          const isVisible =
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            parseFloat(style.opacity || '1') > 0.1;
          const rect = chatWrapper.getBoundingClientRect();
          if (isVisible && rect.width > 100 && rect.height > 100) {
            return true;
          }
        }
      }
    }
  } catch {
    // Ignore Shadow DOM access errors safely
  }

  return false;
}

/**
 * Safely focuses the message input inside the expanded Dialogflow Messenger chat
 * WITHOUT scrolling the host page.
 */
function focusDialogflowInput(dfMessenger: DfMessengerElement): void {
  const savedX = window.scrollX;
  const savedY = window.scrollY;
  try {
    const dfChat = getDfChatElement(dfMessenger);
    const userInput = dfChat?.shadowRoot?.querySelector<HTMLElement>(
      'df-messenger-user-input'
    );
    const inputEl = userInput?.shadowRoot?.querySelector<HTMLInputElement>(
      'input[type="text"], input, textarea'
    );
    if (inputEl) {
      inputEl.focus({ preventScroll: true });
      preserveScrollPosition(savedX, savedY);
    }
  } catch {
    // Focus is best-effort only
  }
}

/**
 * Attempts to open the existing Dialogflow Messenger element synchronously
 * while strictly preserving the user's current scroll position.
 */
function tryOpenMessengerNow(dfMessenger: DfMessengerElement): boolean {
  const savedX = window.scrollX;
  const savedY = window.scrollY;

  try {
    if (isDialogflowChatOpen(dfMessenger)) {
      focusDialogflowInput(dfMessenger);
      return true;
    }

    const root = dfMessenger.shadowRoot;
    if (!root) {
      return false;
    }

    // 1. Primary path: click the real floating launcher button inside df-messenger's Shadow DOM.
    // This triggers Google's native open handler, welcome flow, and keeps toggle state synced.
    const widgetIcon = root.querySelector<HTMLButtonElement>(
      'button#widgetIcon, button[aria-label*="chat" i], button[aria-label*="open" i], button'
    );

    if (widgetIcon) {
      widgetIcon.click();
      preserveScrollPosition(savedX, savedY);

      // Verify on the next frame; apply attribute fallback only if click did not expand it
      window.requestAnimationFrame(() => {
        preserveScrollPosition(savedX, savedY);
        if (!isDialogflowChatOpen(dfMessenger)) {
          dfMessenger.expand = true;
          dfMessenger.setAttribute('expand', 'true');
          const dfChat = getDfChatElement(dfMessenger);
          dfChat?.setAttribute('opened', 'true');
        }
        window.setTimeout(() => {
          focusDialogflowInput(dfMessenger);
          preserveScrollPosition(savedX, savedY);
        }, 120);
      });

      return true;
    }

    // 2. Fallback path: expand via property and attribute if launcher button wasn't present
    dfMessenger.expand = true;
    dfMessenger.setAttribute('expand', 'true');
    const dfChat = getDfChatElement(dfMessenger);
    dfChat?.setAttribute('opened', 'true');
    preserveScrollPosition(savedX, savedY);
    window.setTimeout(() => {
      focusDialogflowInput(dfMessenger);
      preserveScrollPosition(savedX, savedY);
    }, 150);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the existing official Dialogflow Messenger floating chat window.
 * If the widget is still initializing, waits safely up to `timeoutMs` and retries
 * without throwing errors.
 */
export async function openDialogflowChat(timeoutMs = 3500): Promise<boolean> {
  const existing = getDfMessengerElement();
  if (existing && tryOpenMessengerNow(existing)) {
    return true;
  }

  // Wait safely for the custom element definition and Shadow DOM hydration
  const deadline = Date.now() + timeoutMs;

  try {
    if ('customElements' in window && !window.customElements.get('df-messenger')) {
      await Promise.race([
        window.customElements.whenDefined('df-messenger'),
        new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
      ]);
    }
  } catch {
    // Continue to polling check
  }

  return new Promise<boolean>((resolve) => {
    const attempt = () => {
      const el = getDfMessengerElement();
      if (el && tryOpenMessengerNow(el)) {
        resolve(true);
        return;
      }

      if (Date.now() >= deadline) {
        // Final non-throwing attempt via attribute if element exists without hydrated shadowRoot
        if (el) {
          const savedX = window.scrollX;
          const savedY = window.scrollY;
          try {
            el.expand = true;
            el.setAttribute('expand', 'true');
            preserveScrollPosition(savedX, savedY);
          } catch {
            // Safe no-op
          }
        }
        resolve(false);
        return;
      }

      window.setTimeout(attempt, 120);
    };

    attempt();
  });
}

/**
 * Copies text to the clipboard safely, using the Clipboard API first and falling
 * back to a fixed, zero-scroll textarea copy if clipboard API permissions are restricted.
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return false;

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy fallback
  }

  const savedX = window.scrollX;
  const savedY = window.scrollY;

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '1px';
    textarea.style.height = '1px';
    textarea.style.padding = '0';
    textarea.style.border = '0';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    preserveScrollPosition(savedX, savedY);
    return copied;
  } catch {
    preserveScrollPosition(savedX, savedY);
    return false;
  }
}
