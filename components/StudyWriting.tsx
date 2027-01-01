import Ionicons from "@expo/vector-icons/Ionicons";
import {
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import storage from "@/data/deviceStorage";
import {
  fitSplit,
  readWritingPrefs,
  splitBounds,
  writingDefaults,
  writingLeading,
  type WritingPrefs,
} from "@/data/studyWriting";
import { serif } from "./scriptureType";
import { studyPanelProps, studyPalette, w } from "./StudyWorkspace";

export const WritingContext = createContext(writingDefaults);
export function useStudyWriting(profile: string) {
  const key = "bible-study-tutor-writing-" + profile;
  const [saved, setSaved] = useState({ key: "", value: writingDefaults });
  const pending = useRef(Promise.resolve());
  const [unavailable, setUnavailable] = useState("");
  useEffect(() => {
    let stale = false;
    pending.current
      .then(() => storage.getItem(key))
      .then((raw) => {
        if (!stale)
          setSaved((prev) =>
            prev.key === key ? prev : { key, value: readWritingPrefs(raw) },
          );
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [key]);
  const prefs = saved.key === key ? saved.value : writingDefaults;
  function change(update: Partial<WritingPrefs>) {
    const value = { ...prefs, ...update };
    setSaved({ key, value });
    pending.current = pending.current
      .then(() => storage.setItem(key, JSON.stringify(value)))
      .then(() =>
        setUnavailable((previous) => (previous === key ? "" : previous)),
      )
      .catch(() => setUnavailable(key));
  }
  return { prefs, change, key, temporary: unavailable === key };
}
type Writing = ReturnType<typeof useStudyWriting>;

// Keep drag frames local. Neither the notebook nor its selection is replaced.
export function ScripturePane({
  tabbed,
  children,
  desktop,
  hidden,
  wide,
  dark,
  writing,
  width,
}: {
  children: ReactNode;
  tabbed: boolean;
  desktop: boolean;
  hidden: boolean;
  wide: boolean;
  dark: boolean;
  writing: Writing;
  width: number;
}) {
  const [preview, setPreview] = useState<number | null>(null);
  const drag = useRef<{
    id: number;
    x: number;
    start: number;
    next: number;
  } | null>(null);
  const { prefs, change } = writing;
  const share = fitSplit(preview ?? prefs.split ?? (wide ? 58 : 52), width);
  const { min, max } = splitBounds(width);
  const c = studyPalette(dark);
  const active = desktop && !hidden && Platform.OS === "web";
  const cancel = () => {
    drag.current = null;
    setPreview(null);
  };
  useEffect(() => {
    cancel();
    if (!active) return;
    // Pointer capture leaves focus in the editor so selection survives dragging.
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && drag.current) {
        event.preventDefault();
        cancel();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [active, writing.key, width]);
  return (
    <View
      {...studyPanelProps(tabbed, "Scripture")}
      style={[
        desktop ? w.pane : w.mobile,
        desktop && { zIndex: 1 },
        desktop &&
          (preview === null &&
          prefs.split === null &&
          share === (wide ? 58 : 52)
            ? { flex: wide ? 1.4 : 1.08 }
            : { flexGrow: 0, flexShrink: 0, flexBasis: `${share}%` }),
        hidden && { display: "none" },
      ]}
    >
      {children}
      {active && (
        <>
          <style>{`
.bst-divider{position:absolute;right:-12px;top:142px;bottom:12px;width:24px;min-height:64px;display:flex;justify-content:center;cursor:col-resize;touch-action:none;user-select:none;z-index:2}
.bst-divider:before{content:"";width:1px;background:currentColor;opacity:.16}
.bst-divider span{position:absolute;top:12px;height:52px;width:6px;background:currentColor;opacity:.42;border-radius:6px}
.bst-divider:hover span,.bst-divider:focus-visible span,.bst-divider:active span{opacity:1}
.bst-divider:focus-visible{outline:2px solid currentColor;border-radius:8px}
`}</style>
          <div
            role="separator"
            aria-label="Resize Scripture and notebook"
            aria-orientation="vertical"
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={share}
            aria-valuetext={`Scripture ${share}%, notebook ${100 - share}%`}
            title="Drag or use arrow keys to resize. Double-click for equal widths."
            tabIndex={0}
            className="bst-divider"
            style={{ color: c.blue }}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary || !width) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                id: e.pointerId,
                x: e.clientX,
                start: share,
                next: share,
              };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              d.next = fitSplit(
                d.start + ((e.clientX - d.x) * 100) / width,
                width,
              );
              setPreview(d.next);
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              if (d.next !== d.start) change({ split: d.next });
              cancel();
            }}
            onLostPointerCapture={cancel}
            onPointerCancel={cancel}
            onDoubleClick={() => change({ split: 50 })}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 5 : 1;
              const values: Record<string, number> = {
                ArrowLeft: share - step,
                ArrowRight: share + step,
                Home: min,
                End: max,
                Enter: 50,
              };
              if (e.key === "Escape") {
                cancel();
                return;
              }
              if (!Object.hasOwn(values, e.key)) return;
              e.preventDefault();
              change({ split: fitSplit(values[e.key], width) });
            }}
          >
            <span />
          </div>
        </>
      )}
    </View>
  );
}

export function WritingSettings({
  writing,
  dark,
  desktop,
  width,
}: {
  writing: Writing;
  dark: boolean;
  desktop: boolean;
  width: number;
}) {
  const [open, setOpen] = useState(false);
  const { prefs: p, change } = writing;
  const c = studyPalette(dark);
  const close = () => setOpen(false);
  const label = (s: string) => (
    <Text style={[w.label, { color: c.gold, marginTop: 6 }]}>{s}</Text>
  );
  function choices(
    labels: string[],
    selected: number,
    select: (n: number) => void,
  ) {
    return (
      <View
        style={{
          flexDirection: "row",
          borderRadius: 12,
          padding: 4,
          backgroundColor: c.soft,
        }}
      >
        {labels.map((s, i) => (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === i }}
            aria-pressed={selected === i}
            onPress={() => select(i)}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              minHeight: 44,
              borderRadius: 9,
              backgroundColor: selected === i ? c.blue : undefined,
            }}
          >
            <Text
              style={{
                textAlign: "center",
                fontSize: 13,
                fontWeight: "600",
                color: selected === i ? c.on : c.blue,
              }}
            >
              {s}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }
  function adjust(name: string, n: number, disabled: boolean) {
    return (
      <Pressable
        accessibilityLabel={name}
        accessibilityRole="button"
        disabled={disabled}
        accessibilityState={{ disabled }}
        onPress={() => change({ size: p.size + n })}
        style={[
          w.icon,
          {
            backgroundColor: c.soft,
            borderRadius: 10,
            opacity: disabled ? 0.4 : 1,
          },
        ]}
      >
        <Ionicons name={n > 0 ? "add" : "remove"} size={21} color={c.blue} />
      </Pressable>
    );
  }
  const share = p.split === null ? null : fitSplit(p.split, width);
  return (
    <>
      <Pressable
        accessibilityLabel="Writing preferences"
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={w.icon}
      >
        <Ionicons name="options-outline" size={20} color={c.blue} />
      </Pressable>
      {open && (
        <Modal visible transparent aria-labelledby="study-writing-title" animationType="fade" onRequestClose={close}>
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              padding: 12,
              backgroundColor: "#0b1a3166",
            }}
          >
            <Pressable
              accessible={false}
              onPress={close}
              style={{ position: "absolute", inset: 0 }}
            />
            <View
              accessibilityViewIsModal={Platform.OS !== "web" ? true : undefined}
              style={{
                backgroundColor: c.surface,
                width: "100%",
                maxWidth: 460,
                maxHeight: "92%",
                paddingHorizontal: 18,
                paddingVertical: 12,
                borderRadius: 18,
              }}
            >
              <View style={[w.row, { justifyContent: "space-between" }]}>
                <Text
                  nativeID="study-writing-title"
                  accessibilityRole="header"
                  style={{
                    color: c.ink,
                    fontSize: 21,
                    fontWeight: "700",
                    flexShrink: 1,
                  }}
                >
                  Writing preferences
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close writing preferences"
                  style={w.icon}
                  onPress={close}
                >
                  <Ionicons name="close" size={22} color={c.blue} />
                </Pressable>
              </View>
              <ScrollView
                style={{ flexGrow: 0 }}
                contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
              >
                <Text
                  style={{
                    backgroundColor: c.soft,
                    color: c.ink,
                    padding: 14,
                    borderRadius: 12,
                    fontFamily: p.serif ? serif : undefined,
                    fontSize: p.size,
                    lineHeight: Math.round(p.size * writingLeading[p.spacing]),
                  }}
                >
                  I notice how the shepherd leads and restores.
                </Text>
                <View style={[w.row, { justifyContent: "space-between" }]}>
                  {label("Text size")}
                  <View style={w.row}>
                    {adjust("Decrease writing size", -1, p.size <= 14)}
                    <Text
                      accessibilityLiveRegion="polite"
                      style={{
                        color: c.ink,
                        textAlign: "center",
                        minWidth: 52,
                      }}
                    >
                      {p.size} px
                    </Text>
                    {adjust("Increase writing size", 1, p.size >= 26)}
                  </View>
                </View>
                {label("Typeface")}
                {choices(["Modern", "Serif"], Number(p.serif), (i) =>
                  change({ serif: !!i }),
                )}
                {label("Line spacing")}
                {choices(
                  ["Compact", "Regular", "Relaxed"],
                  p.spacing,
                  (spacing) => change({ spacing }),
                )}
                <View
                  style={[
                    w.row,
                    { justifyContent: "space-between", minHeight: 44 },
                  ]}
                >
                  <Text style={{ fontWeight: "600", color: c.ink }}>
                    Show word count
                  </Text>
                  <Switch
                    accessibilityLabel="Show word count"
                    value={p.count}
                    onValueChange={(count) => change({ count })}
                    trackColor={{ true: c.blue }}
                    thumbColor={p.count ? c.on : undefined}
                  />
                </View>
                {desktop && (
                  <>
                    <View style={[w.row, { justifyContent: "space-between" }]}>
                      {label("Desktop layout")}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: p.split === null && !p.hidden,
                        }}
                        onPress={() => change({ split: null, hidden: false })}
                        style={{
                          minHeight: 44,
                          justifyContent: "center",
                          paddingHorizontal: 6,
                        }}
                      >
                        <Text style={{ color: c.blue, fontWeight: "600" }}>
                          Auto
                        </Text>
                      </Pressable>
                    </View>
                    {choices(
                      ["Reading", "Balanced", "Writing"],
                      p.hidden ? -1 : [60, 50, 35].indexOf(p.split ?? -1),
                      (i) => change({ split: [60, 50, 35][i], hidden: false }),
                    )}
                    <Text style={{ color: c.muted, lineHeight: 20 }}>
                      {p.hidden
                        ? "Notebook only"
                        : share === null
                          ? "Automatic split"
                          : `Scripture ${share}% · Notebook ${100 - share}%`}
                      {p.hidden
                        ? ". Choose a layout to show Scripture."
                        : Platform.OS === "web"
                          ? ". Drag the divider or use its arrow keys to adjust."
                          : "."}
                    </Text>
                  </>
                )}
                <Text style={{ color: c.muted, lineHeight: 20 }}>
                  {writing.temporary
                    ? "Storage is unavailable. Changes apply for this session only."
                    : "Preferences stay on this device. Your notes are unchanged."}
                </Text>
              </ScrollView>
              <View
                style={[
                  w.row,
                  { justifyContent: "space-between", paddingTop: 8 },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    change(
                      desktop
                        ? writingDefaults
                        : {
                            ...writingDefaults,
                            split: p.split,
                            hidden: p.hidden,
                          },
                    )
                  }
                  style={{
                    justifyContent: "center",
                    minHeight: 44,
                    paddingHorizontal: 8,
                  }}
                >
                  <Text style={{ color: c.blue, fontWeight: "600" }}>
                    Reset
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={close}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: 20,
                    justifyContent: "center",
                    borderRadius: 10,
                    backgroundColor: c.blue,
                  }}
                >
                  <Text style={{ fontWeight: "600", color: c.on }}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
