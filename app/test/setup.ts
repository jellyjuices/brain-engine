import "@testing-library/jest-dom/vitest";

function offline(): Promise<Response> {
  return Promise.reject(new TypeError("offline"));
}

globalThis.fetch = offline;
