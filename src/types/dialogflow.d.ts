import type { DetailedHTMLProps, HTMLAttributes } from 'react';

export interface DfMessengerAttributes
  extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  intent?: string;
  'chat-title'?: string;
  'agent-id'?: string;
  'api-uri'?: string;
  'language-code'?: string;
  'chat-icon'?: string;
  'wait-open'?: string | boolean;
  expand?: string | boolean;
  'session-id'?: string;
  'user-id'?: string;
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'df-messenger': DfMessengerAttributes;
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'df-messenger': DfMessengerAttributes;
    }
  }
}
