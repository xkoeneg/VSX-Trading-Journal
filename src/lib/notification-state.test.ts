import { forgetCleared, type NotificationState } from "@/lib/notification-state";

const state: NotificationState = {
  read: ["limit-daily|a|1|hit", "breach|t1", "news|e1"],
  alerted: ["limit-daily|a|1|hit", "breach|t1", "news|e1"],
  arrived: { "limit-daily|a|1|hit": 5, "breach|t1": 6, "news|e1": 7 },
};

describe("forgetCleared", () => {
  it("forgets a limit or rule break that is gone, so it is new when it comes back", () => {
    const next = forgetCleared(state, new Set(["news|e1"]));
    expect(next).toEqual({
      read: ["news|e1"],
      alerted: ["news|e1"],
      arrived: { "news|e1": 7 },
    });
  });

  it("keeps the ones that are still there", () => {
    const next = forgetCleared(state, new Set(["limit-daily|a|1|hit"]));
    expect(next?.read).toEqual(["limit-daily|a|1|hit", "news|e1"]);
    expect(next?.alerted).toEqual(["limit-daily|a|1|hit", "news|e1"]);
  });

  it("never forgets news or sessions: they can be missing only while the calendar loads", () => {
    expect(
      forgetCleared({ read: ["news|e1", "killzone|x|1"], alerted: [], arrived: {} }, new Set()),
    ).toBeNull();
  });

  it("gives null when there is nothing to forget", () => {
    expect(forgetCleared({ read: [], alerted: [], arrived: {} }, new Set())).toBeNull();
    expect(forgetCleared(state, new Set(state.read))).toBeNull();
  });
});
