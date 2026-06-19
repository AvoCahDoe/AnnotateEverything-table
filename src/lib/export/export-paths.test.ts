import { describe, expect, it } from "vitest";
import { documentFolderName, exportImagePath } from "./export-paths";

describe("export-paths", () => {
  it("keeps document folders unique when filenames match", () => {
    const first = documentFolderName({ id: 1, filename: "report.pdf" });
    const second = documentFolderName({ id: 2, filename: "report.pdf" });
    expect(first).not.toBe(second);
    expect(first).toBe("report__doc1");
    expect(second).toBe("report__doc2");
  });

  it("builds stable per-document image paths", () => {
    expect(exportImagePath("report__doc2", 4, "png")).toBe(
      "report__doc2/page_004.png",
    );
  });
});
