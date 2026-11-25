import { describe, expect, it } from "vitest";
import { pastedImages, tradingViewLink } from "@/lib/chart-paste";

const png = new File(["x"], "image.png", { type: "image/png" });

describe("pastedImages", () => {
  it("finds pictures in files and in items, once each", () => {
    const data = {
      files: [png],
      items: [{ kind: "file", getAsFile: () => png }],
    } as unknown as DataTransfer;
    expect(pastedImages(data)).toEqual([png]);
  });

  it("finds a picture that is only in items, and skips other files and text", () => {
    const text = new File(["x"], "a.txt", { type: "text/plain" });
    const data = {
      files: [],
      items: [
        { kind: "string", getAsFile: () => null },
        { kind: "file", getAsFile: () => text },
        { kind: "file", getAsFile: () => png },
      ],
    } as unknown as DataTransfer;
    expect(pastedImages(data)).toEqual([png]);
    expect(pastedImages(null)).toEqual([]);
  });
});

describe("tradingViewLink", () => {
  it("recognises a snapshot link and works out the picture's address", () => {
    expect(tradingViewLink(" https://www.tradingview.com/x/AbCdEf12/ ")).toEqual({
      url: "https://www.tradingview.com/x/AbCdEf12/",
      id: "AbCdEf12",
      imageUrl: "https://s3.tradingview.com/snapshots/a/AbCdEf12.png",
    });
    expect(tradingViewLink("https://ph.tradingview.com/x/Zz9/")?.id).toBe("Zz9");
  });

  it("ignores anything else", () => {
    expect(tradingViewLink("hello")).toBeNull();
    expect(tradingViewLink("https://www.tradingview.com/chart/abc/")).toBeNull();
    expect(tradingViewLink("see https://www.tradingview.com/x/AbCd/ ok")).toBeNull();
  });
});
