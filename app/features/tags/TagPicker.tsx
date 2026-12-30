import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { filterTagOptions, type TagOption } from "~/lib/tag-options";
import { cn } from "~/lib/utils";

type TagPickerProps = {
  id?: string;
  availableTags: TagOption[];
  defaultSelectedSlugs?: string[];
  maxTags?: number;
  invalid?: boolean;
};

export function TagPicker({
  id = "tags-input",
  availableTags,
  defaultSelectedSlugs = [],
  maxTags = 5,
  invalid = false,
}: TagPickerProps) {
  const tagBySlug = useMemo(
    () => new Map(availableTags.map((tag) => [tag.slug, tag])),
    [availableTags],
  );

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    defaultSelectedSlugs.filter((slug) => tagBySlug.has(slug)),
  );
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Sync from fresh loader/action data (e.g. validation error) without clobbering typing.
  const selectionKey = defaultSelectedSlugs.join("\u0000");
  const [lastSelectionKey, setLastSelectionKey] = useState(selectionKey);
  if (lastSelectionKey !== selectionKey) {
    setLastSelectionKey(selectionKey);
    setSelectedSlugs(
      defaultSelectedSlugs.filter((slug) => tagBySlug.has(slug)),
    );
  }

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const suppressOpenOnFocusRef = useRef(false);

  const atLimit = selectedSlugs.length >= maxTags;
  const suggestions = useMemo(
    () => filterTagOptions(availableTags, query, selectedSlugs, 8),
    [availableTags, query, selectedSlugs],
  );
  const safeActiveIndex =
    suggestions.length === 0
      ? -1
      : Math.min(activeIndex, suggestions.length - 1);
  const listboxId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function addTag(slug: string) {
    if (atLimit || selectedSlugs.includes(slug) || !tagBySlug.has(slug)) return;
    const nextCount = selectedSlugs.length + 1;
    setSelectedSlugs((prev) => [...prev, slug]);
    setQuery("");
    setActiveIndex(0);
    setOpen(nextCount < maxTags);
    if (nextCount < maxTags) inputRef.current?.focus();
  }

  function removeTag(slug: string) {
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug));
    setOpen(false);
    // Restore keyboard focus without popping the suggestions list over form buttons.
    suppressOpenOnFocusRef.current = true;
    inputRef.current?.focus();
    suppressOpenOnFocusRef.current = false;
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (suggestions.length > 0) {
        setActiveIndex((i) => (i + 1) % suggestions.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (open && suggestions.length > 0) {
        setActiveIndex(
          (i) => (i - 1 + suggestions.length) % suggestions.length,
        );
      }
    } else if (event.key === "Enter") {
      if (open) {
        if (safeActiveIndex >= 0 && suggestions[safeActiveIndex]) {
          event.preventDefault();
          addTag(suggestions[safeActiveIndex].slug);
        } else if (query.trim() !== "") {
          // Never submit or create a tag for free text that matches nothing.
          event.preventDefault();
        }
      }
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    } else if (
      event.key === "Backspace" &&
      query === "" &&
      selectedSlugs.length > 0
    ) {
      event.preventDefault();
      removeTag(selectedSlugs[selectedSlugs.length - 1]);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {selectedSlugs.map((slug) => (
        <input key={slug} type="hidden" name="tags" value={slug} />
      ))}

      <div
        onClick={() => {
          if (!atLimit) {
            inputRef.current?.focus();
            setOpen(true);
          }
        }}
        className={cn(
          "flex min-h-11 flex-wrap items-center gap-1.5 rounded-xs border bg-surface px-2.5 py-2",
          invalid ? "border-danger" : "border-line",
          !atLimit && "focus-within:border-accent",
        )}
      >
        {selectedSlugs.map((slug) => {
          const tag = tagBySlug.get(slug);
          if (!tag) return null;
          return (
            <span
              key={slug}
              className="inline-flex items-center gap-1 rounded-xs border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-xs text-fg"
            >
              {tag.name}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  removeTag(slug);
                }}
                aria-label={`Remove ${tag.name} tag`}
                className="ml-0.5 leading-none text-muted hover:text-danger"
              >
                ×
              </button>
            </span>
          );
        })}

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && !atLimit}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && safeActiveIndex >= 0 ? optionId(safeActiveIndex) : undefined
          }
          aria-invalid={invalid || undefined}
          autoComplete="off"
          value={query}
          disabled={atLimit}
          placeholder={
            atLimit
              ? `Maximum ${maxTags} tags selected`
              : selectedSlugs.length === 0
                ? "Search existing tags..."
                : "Add another tag..."
          }
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => {
            if (!atLimit && !suppressOpenOnFocusRef.current) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="min-w-36 flex-1 bg-transparent px-1 py-0.5 text-sm text-fg placeholder:text-muted/75 focus:outline-none disabled:cursor-not-allowed disabled:placeholder:text-muted"
        />
      </div>

      {open && !atLimit && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Tag suggestions"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-x-hidden overflow-y-auto rounded-xs border border-line bg-surface"
        >
          {suggestions.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-muted">
              {query.trim()
                ? `No existing tags match “${query.trim()}”.`
                : "No tags available."}
            </p>
          ) : (
            suggestions.map((tag, index) => (
              <div
                key={tag.slug}
                id={optionId(index)}
                role="option"
                aria-label={tag.name}
                aria-selected={index === safeActiveIndex}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => addTag(tag.slug)}
                className={cn(
                  "cursor-pointer px-3 py-2",
                  index === safeActiveIndex && "bg-accent-soft",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium text-fg">
                    {tag.name}
                  </span>
                  {typeof tag.questionCount === "number" && (
                    <span className="font-mono text-[11px] text-muted">
                      × {tag.questionCount}
                    </span>
                  )}
                </div>
                {tag.description && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                    {tag.description}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      <noscript>
        <select
          name="tags"
          multiple
          defaultValue={selectedSlugs}
          className="mt-2 w-full rounded-xs border border-line bg-surface p-2 text-sm text-fg"
        >
          {availableTags.map((tag) => (
            <option key={tag.slug} value={tag.slug}>
              {tag.name}
            </option>
          ))}
        </select>
      </noscript>
    </div>
  );
}
