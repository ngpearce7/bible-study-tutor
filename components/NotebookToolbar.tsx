import Ionicons from "@expo/vector-icons/Ionicons";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  notebookInks,
  notebookMarkers,
  contrastInk,
} from "@/data/notebookColours";
import { studyPalette } from "./StudyWorkspace";

type Menu =
  | "Text colour"
  | "Highlight colour"
  | "Lists"
  | "Editing tools"
  | "Note starters";
type Format =
  | "bold"
  | "italic"
  | "underline"
  | "undo"
  | "redo"
  | "highlight"
  | "clear"
  | "bullet"
  | "number";
type Props = {
  active: Format[];
  dark: boolean;
  expanded: boolean;
  ink?: string;
  marker: string;
  format: (action: Format) => void;
  colour: (marker: boolean, value: string) => void;
  scripture: ReactNode;
  starters: (close: () => void) => ReactNode;
  expand: () => void;
  settings: () => void;
  tips: () => void;
  defaultMarker: () => void;
};
const css = `
.bst-tools,.bst-tools-menu {box-sizing:border-box;color:var(--fg);font:14px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;border:1px solid var(--line)}
.bst-tools {display:flex;align-items:center;gap:3px;border-radius:12px 12px 0 0;padding:6px;background:var(--bar);position:sticky;top:var(--editor-top,0px);z-index:90}
.bst-tools button,.bst-tools-menu button{font:inherit;color:inherit;background:none;border:1px solid transparent;display:inline-flex;align-items:center;justify-content:center;gap:3px;border-radius:7px;min-width:34px;padding:0 5px;height:36px;cursor:pointer}
.bst-tools button{font-size:16px}
.bst-tools button:hover,.bst-tools-menu button:hover{background:var(--hover)}
.bst-tools button[aria-pressed=true],.bst-tools button[aria-expanded=true]{background:var(--active);border-color:var(--outline)}
.bst-tools button:focus-visible,.bst-tools-menu button:focus-visible{outline:2px solid var(--fg);outline-offset:-2px}
.bst-tools .gap{border-left:1px solid var(--line);height:20px;margin:0 3px}
.bst-tools .sample{line-height:20px;height:21px;border-bottom:3px solid;display:flex;align-items:center}
.bst-tools .book{display:flex;width:36px}
.bst-tools.small{gap:0;justify-content:space-between;padding:4px 0}
.bst-tools.small button,.bst-tools.small .book{min-width:44px;height:44px;padding:0 3px}
.bst-tools-menu{position:fixed;z-index:99999;overflow-y:auto;overscroll-behavior:contain;scroll-padding-block:58px 14px;border-radius:15px;box-shadow:0 12px 42px #071c3630;background:linear-gradient(transparent,var(--paper) 65%) bottom/100% 36px no-repeat local,linear-gradient(transparent,var(--line)) bottom/100% 12px no-repeat scroll,var(--paper);padding:10px;width:min(300px,96vw)}
.bst-tools-menu>button,.bst-tools-menu>label{display:flex;justify-content:flex-start;gap:10px;width:100%;min-height:44px;padding:0 10px;align-items:center}
.bst-tools-menu header{position:sticky;top:-10px;background:var(--paper);z-index:1;display:flex;justify-content:space-between;align-items:center;padding-left:10px}
.bst-tools-menu header button{width:44px;height:44px}
.bst-tools-menu .swatches{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin:3px 0 6px}
.bst-tools-menu .swatches button{height:44px}
.bst-tools-menu .swatches span{border:1px solid #8885;border-radius:50%;width:28px;height:28px;display:grid;place-items:center}
`;
export function NotebookToolbar(p: Props) {
  const c = studyPalette(p.dark);
  const vars = {
    "--fg": c.ink,
    "--line": c.line,
    "--hover": c.soft,
    "--active": c.active,
    "--outline": p.dark ? "#5781a8" : "#a5c3db",
    "--paper": c.surface,
    "--bar": p.dark ? "#222d38" : "#f8fafc",
  } as CSSProperties;
  const root = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement | null>(null);
  const keyboard = useRef(false);
  const [custom, setCustom] = useState("");
  const [width, setWidth] = useState(0),
    [menu, setMenu] = useState<Menu | null>(null);
  const small = width < 510,
    phone = width < 380,
    tight = width < 280;
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(
        entry.borderBoxSize?.[0]?.inlineSize ||
          entry.target.getBoundingClientRect().width,
      ),
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    setCustom("");
    if (!menu) return;
    const view = window.visualViewport;
    function position() {
      if (!panel.current || !trigger.current) return;
      const box = panel.current,
        r = trigger.current.getBoundingClientRect();
      const top = view?.offsetTop || 0,
        height = view?.height || innerHeight,
        bottom = top + height;
      const sheet = innerWidth < 760;
      box.style.maxHeight = Math.max(0, height - 16) + "px";
      box.style.width = sheet ? "min(96vw,420px)" : "min(96vw,300px)";
      box.style.left =
        (sheet
          ? (innerWidth - box.offsetWidth) / 2
          : Math.max(
              5,
              Math.min(r.left - 10, innerWidth - box.offsetWidth - 6),
            )) + "px";
      box.style.top =
        (sheet
          ? bottom - box.offsetHeight - 5
          : Math.max(
              top + 5,
              Math.min(r.bottom + 5, bottom - box.offsetHeight - 5),
            )) + "px";
    }
    if (panel.current) panel.current.scrollTop = 0;
    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel.current!);
    function outside(e: Event) {
      if (
        !panel.current?.contains(e.target as Node) &&
        !root.current?.contains(e.target as Node)
      )
        setMenu(null);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenu(null);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    view?.addEventListener("resize", position);
    view?.addEventListener("scroll", position);
    if (keyboard.current)
      panel.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      view?.removeEventListener("resize", position);
      view?.removeEventListener("scroll", position);
    };
  }, [menu, width]);
  const run = (f: () => void) => {
    if (panel.current?.contains(document.activeElement))
      trigger.current?.focus({ preventScroll: true });
    setMenu(null);
    f();
  };
  const icon = (
    name: React.ComponentProps<typeof Ionicons>["name"],
    size = 18,
  ) => <Ionicons name={name} color={c.ink} size={size} />;
  const button = (
    label: string,
    body: ReactNode,
    action: Menu | (() => void),
    pressed?: boolean,
  ) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={typeof action === "string" ? menu === action : undefined}
      onClick={(e) => {
        if (typeof action === "function") run(action);
        else {
          keyboard.current = e.detail === 0;
          if (root.current?.contains(e.currentTarget))
            trigger.current = e.currentTarget;
          setMenu(menu === action ? null : action);
        }
      }}
    >
      {body}
    </button>
  );
  const format = (kind: Format, label: string, body: ReactNode) =>
    button(
      label,
      body,
      () => p.format(kind),
      ["undo", "redo", "clear"].includes(kind)
        ? undefined
        : p.active.includes(kind),
    );
  const item = (
    label: string,
    action: Menu | (() => void),
    glyph: React.ComponentProps<typeof Ionicons>["name"],
  ) =>
    button(
      label,
      <>
        {icon(glyph)}
        {label}
      </>,
      action,
    );
  const separator = !small && <span className="gap" />;
  const marker = menu === "Highlight colour",
    current = marker ? p.marker : p.ink;
  const swatch = (color: string | undefined, children: ReactNode) => (
    <>
      <span className="sample" style={{ borderColor: color }}>
        {children}
      </span>
      {icon("chevron-down", 11)}
    </>
  );
  const palette = marker ? notebookMarkers : notebookInks;
  const keepSelection = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("button")) e.preventDefault();
  };
  return (
    <>
      <style>{css}</style>
      <div
        ref={root}
        style={vars}
        role="group"
        aria-label="Formatting"
        className={"bst-tools" + (small ? " small" : "")}
        onMouseDown={keepSelection}
      >
        {!tight && format("undo", "Undo", icon("arrow-undo-outline"))}
        {!small && format("redo", "Redo", icon("arrow-redo-outline"))}
        {separator}
        {format("bold", "Bold", <b>B</b>)}
        {format("italic", "Italic", <em>I</em>)}
        {!phone && format("underline", "Underline", <u>U</u>)}
        {separator}
        {button(
          "Text colour",
          swatch(
            p.dark
              ? notebookInks.find(([, light]) => light === p.ink)?.[2] || p.ink
              : p.ink,
            <b>A</b>,
          ),
          "Text colour",
        )}
        {width >= 325 &&
          button(
            "Highlight colour",
            swatch(p.marker, icon("brush-outline")),
            "Highlight colour",
            p.active.includes("highlight"),
          )}
        {separator}
        {width >= 425 &&
          button(
            "Lists",
            <>
              {icon("list-outline")}
              {icon("chevron-down", 11)}
            </>,
            "Lists",
            p.active.includes("bullet") || p.active.includes("number"),
          )}
        <div className="book" onClick={() => setMenu(null)}>
          {p.scripture}
        </div>
        {!small && <span style={{ flex: 1 }} />}
        {button(
          "Show editing tools",
          icon("ellipsis-horizontal"),
          "Editing tools",
        )}
        {!small &&
          button(
            p.expanded ? "Restore writing area" : "Expand writing area",
            icon(p.expanded ? "contract-outline" : "expand-outline"),
            p.expand,
          )}
      </div>
      {menu &&
        createPortal(
          <div
            ref={panel}
            role="group"
            aria-label={menu}
            className="bst-tools-menu"
            style={vars}
            onMouseDown={keepSelection}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const controls = panel.current?.querySelectorAll<HTMLElement>(
                'button:not(:disabled),input,[tabindex="0"]',
              );
              if (!controls?.length) return;
              const first = controls[0],
                last = controls[controls.length - 1];
              if (event.target === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
              }
            }}
          >
            <header>
              <strong>{menu}</strong>
              {button("Close editing tools", icon("close"), () =>
                trigger.current?.focus({ preventScroll: true }),
              )}
            </header>
            {menu === "Editing tools" ? (
              <>
                {tight &&
                  item("Undo", () => p.format("undo"), "arrow-undo-outline")}
                {small &&
                  item("Redo", () => p.format("redo"), "arrow-redo-outline")}
                {phone && format("underline", "Underline", <u>Underline</u>)}
                {width < 325 &&
                  item("Highlight colour", "Highlight colour", "brush-outline")}
                {width < 425 && item("Lists", "Lists", "list-outline")}
                {item(
                  "Clear formatting",
                  () => p.format("clear"),
                  "remove-circle-outline",
                )}
                {item("Note starters", "Note starters", "bulb-outline")}
                {small &&
                  item(
                    p.expanded ? "Restore writing area" : "Expand writing area",
                    p.expand,
                    "expand-outline",
                  )}
                {item(
                  "Scripture insertion style",
                  p.settings,
                  "settings-outline",
                )}
                {item(
                  "Default highlight colour",
                  p.defaultMarker,
                  "brush-outline",
                )}
                {item("Editor tips", p.tips, "help-circle-outline")}
              </>
            ) : menu === "Note starters" ? (
              p.starters(() => setMenu(null))
            ) : menu === "Lists" ? (
              <>
                {format(
                  "bullet",
                  "Bullet list",
                  <>{icon("list-outline")}Bullet list</>,
                )}
                {format("number", "Numbered list", <>1. Numbered list</>)}
              </>
            ) : (
              <>
                {item(
                  marker ? "Remove highlight" : "Automatic",
                  () => p.colour(marker, ""),
                  "remove-circle-outline",
                )}
                <div className="swatches">
                  {palette.map(([name, value, dark]) => {
                    const bg = p.dark ? dark : value;
                    return (
                      <button
                        type="button"
                        key={value}
                        title={name}
                        aria-label={name}
                        aria-pressed={current === value}
                        onClick={() => run(() => p.colour(marker, value))}
                      >
                        <span
                          style={{ background: bg, color: contrastInk(bg) }}
                        >
                          {current === value ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <label>
                  <input
                    type="color"
                    defaultValue={
                      current?.match(/^#[a-f0-9]{6}$/i)?.[0] || palette[0][1]
                    }
                    onChange={(e) => setCustom(e.target.value)}
                  />{" "}
                  Custom colour
                </label>
                {custom &&
                  item(
                    "Apply custom colour",
                    () => p.colour(marker, custom),
                    "checkmark-outline",
                  )}
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
