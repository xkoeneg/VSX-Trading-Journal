import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ImageStrip } from "@/features/playbook/image-strip";

const upload = vi.hoisted(() => vi.fn(async (_u: string, _s: string, f: File) => `u/${f.name}`));

vi.mock("@/lib/supabase/playbook-storage", () => ({
  MAX_IMAGE_BYTES: 10 * 1024 * 1024,
  uploadPlaybookImage: upload,
  signedPlaybookImageUrl: async (p: string) => `https://signed/${p}`,
}));
vi.mock("@/providers/auth-provider", () => ({ useUser: () => ({ id: "user-1" }) }));

const png = (name: string) => new File(["x"], name, { type: "image/png" });

function setup(paths: string[] = []) {
  const onChange = vi.fn();
  const onUploaded = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImageStrip
        strategyId="s1"
        label="example picture"
        paths={paths}
        onChange={onChange}
        onUploaded={onUploaded}
      />
    </QueryClientProvider>,
  );
  return { onChange, onUploaded, strip: screen.getByLabelText("example pictures") };
}

describe("ImageStrip adds pictures like the trade's Charts tab", () => {
  beforeEach(() => {
    upload.mockClear();
  });

  it("adds a picture that is pasted with Ctrl+V on the strip", async () => {
    const { strip, onUploaded } = setup();
    fireEvent.paste(strip, { clipboardData: { files: [png("a.png")], items: [], types: [] } });
    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith("u/a.png"));
  });

  it("adds pictures dropped on the strip, and ignores files that are not pictures", async () => {
    const { strip, onChange } = setup();
    const files = [png("b.png"), new File(["t"], "notes.txt", { type: "text/plain" })];
    fireEvent.drop(strip, { dataTransfer: { files, types: ["Files"] } });
    await waitFor(() => expect(onChange).toHaveBeenCalledOnce());
    expect(upload).toHaveBeenCalledTimes(1);
    const update = onChange.mock.calls[0]?.[0] as (p: string[]) => string[];
    expect(update(["old"])).toEqual(["old", "u/b.png"]);
  });

  it("has a Paste button next to Add pictures", () => {
    setup();
    expect(screen.getByRole("button", { name: "Paste example picture" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add pictures" })).toBeTruthy();
  });

  it("opens a picture in the same zoom viewer the trade charts use", async () => {
    setup(["u/c.png"]);
    fireEvent.click(screen.getByRole("button", { name: "Open example picture 1 at full size" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(await within(dialog).findByAltText("Picture")).toBeTruthy();
    // The viewer's own zoom controls are there (scroll, drag and double-click work on this stage).
    expect(within(dialog).getAllByRole("button").length).toBeGreaterThan(1);
  });

  it("numbers the pictures and takes one off with its ✕", () => {
    const { onChange } = setup(["u/a.png", "u/b.png"]);
    expect(screen.getByLabelText("Picture 1")).toBeTruthy();
    expect(screen.getByLabelText("Picture 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove example picture 2" }));
    const update = onChange.mock.calls[0]?.[0] as (p: string[]) => string[];
    expect(update(["u/a.png", "u/b.png"])).toEqual(["u/a.png"]);
  });
});
