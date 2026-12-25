export interface AddRequest {
  into?: string;
  text?: string;
  from?: string;
  about?: string;
  kinds?: boolean;
  saved?: (name: string) => string;
  save?: (text: string) => Promise<boolean>;
}

const EVENT = "brain:add-request";
let pending: AddRequest | null = null;

export function requestAdd(request: AddRequest = {}) {
  pending = request;
  dispatchEvent(new Event(EVENT));
}

export function takeAddRequest(): AddRequest | null {
  const request = pending;
  pending = null;
  return request;
}

export function onAddRequest(fn: () => void): () => void {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
}
