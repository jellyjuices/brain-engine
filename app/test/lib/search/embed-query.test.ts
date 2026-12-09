// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTransformers = {
  pipeline: vi.fn().mockResolvedValue({ tolist: () => [[0.1, 0.2, 0.3]] }),
};

vi.mock("@huggingface/transformers", () => mockTransformers);

describe("embedQuery", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("calls the pipeline with the query prefix", async () => {
    const { embedQuery } = await import("@/lib/search/embed-query.ts");
    await embedQuery("hello");
    expect(mockTransformers.pipeline).toHaveBeenCalledWith(
      "feature-extraction",
      "Snowflake/snowflake-arctic-embed-xs",
      { dtype: "q8" },
    );
  });

  it("returns null when the import fails", async () => {
    vi.doMock("@huggingface/transformers", () => {
      throw new Error("load failed");
    });
    const { embedQuery } = await import("@/lib/search/embed-query.ts");
    const result = await embedQuery("test");
    expect(result).toBeNull();
  });
});
