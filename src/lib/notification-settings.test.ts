import {
  DEFAULT_NOTIFICATION_SETTINGS,
  parseNotificationSettings,
  serializeNotificationSettings,
} from "@/lib/notification-settings";

describe("parseNotificationSettings", () => {
  it("gives the defaults for nothing, for broken text and for the wrong kind of value", () => {
    expect(parseNotificationSettings(null)).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    expect(parseNotificationSettings("{nope")).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    expect(parseNotificationSettings("[1,2]")).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
  });

  it("keeps what is valid and replaces what is not", () => {
    const parsed = parseNotificationSettings(
      JSON.stringify({ news: false, lead: 30, recapHour: 7, newsCurrency: "EUR", sessions: "yes" }),
    );
    expect(parsed).toMatchObject({
      news: false,
      lead: 30,
      recapHour: DEFAULT_NOTIFICATION_SETTINGS.recapHour,
      newsCurrency: "USD",
      sessions: DEFAULT_NOTIFICATION_SETTINGS.sessions,
    });
  });

  it("reads back what was written", () => {
    const changed = { ...DEFAULT_NOTIFICATION_SETTINGS, sessions: true, lead: 5 as const };
    expect(parseNotificationSettings(serializeNotificationSettings(changed))).toEqual(changed);
  });
});
