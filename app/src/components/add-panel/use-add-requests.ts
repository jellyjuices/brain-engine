import { useEffect, useRef } from "react";
import { onAddRequest, takeAddRequest, type AddRequest } from "./add-request.ts";

export function useAddRequests(onRequest: (request: AddRequest) => void) {
  const latest = useRef(onRequest);
  useEffect(() => {
    latest.current = onRequest;
  });
  useEffect(() => {
    function open() {
      const request = takeAddRequest();
      if (request) latest.current(request);
    }
    open();
    return onAddRequest(open);
  }, []);
}
