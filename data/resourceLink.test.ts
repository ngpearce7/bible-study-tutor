import { expect, test, vi } from "vitest";
import { Linking } from "react-native";
import { resourceLinkProps } from "../components/resourceLink";

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
  Linking: { openURL: vi.fn(async () => undefined) },
  Alert: { alert: vi.fn() }
}));

test.each([
  ["/study-examples#bible-books", "https://biblestudytutor.org/study-examples#bible-books"],
  ["https://www.anselm-project.com/atlas/", "https://www.anselm-project.com/atlas/"]
])("native resource links open the correct address for %s", async (path, expected) => {
  await resourceLinkProps(path).onPress?.();
  expect(Linking.openURL).toHaveBeenLastCalledWith(expected);
});
