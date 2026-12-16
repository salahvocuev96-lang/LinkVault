import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Sparkles,
  CodeXml,
  Palette,
  Clapperboard,
  Box,
  Images,
  GraduationCap,
  BriefcaseBusiness,
  Layers,
  Ellipsis,
  Music,
  Book,
  Globe,
  Folder,
  Bookmark,
  Star,
  X,
  Heart,
  GripVertical,
  Pin,
  Check,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { domain, type Cat, type Site } from "../lib/model";
export const symbols = [
  Sparkles,
  CodeXml,
  Palette,
  Clapperboard,
  Box,
  Images,
  GraduationCap,
  BriefcaseBusiness,
  Layers,
  Ellipsis,
  Music,
  Book,
  Globe,
  Folder,
  Bookmark,
  Star,
];
export function Icon({ cat }: { cat?: Cat }) {
  const I = cat ? symbols[cat.icon] : Folder;
  return <I style={{ color: cat?.color }} />;
}
export function Art({ s, large = false }: { s: Site; large?: boolean }) {
  const path = large ? s.cover : s.icon;
  const [bad, fail] = useState("");
  const src = path.startsWith("/")
    ? path
    : "/api/image?" +
      (large ? "" : "icon&") +
      "url=" +
      encodeURIComponent(path);
  return (
    <span className={large ? "art" : "logo"}>
      {path && bad !== src ? (
        <img
          className={path === "/brands/2-1.webp" ? "gitlogo" : ""}
          loading="lazy"
          decoding="async"
          alt=""
          src={src}
          onError={() => fail(src)}
        />
      ) : large ? (
        <span className="fallback">
          <Globe />
          {domain(s.url)}
        </span>
      ) : (
        s.title[0]?.toUpperCase() || <Globe />
      )}
    </span>
  );
}
export function Modal({
  children,
  title,
  close,
  klass = "",
}: {
  children: ReactNode;
  title: string;
  close: () => void;
  klass?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLElement>("[data-focus]")?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={klass}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button className="ico" aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Reorder({
  items,
  move,
  children,
}: {
  items: { id: string }[];
  move: (a: string, b: string) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          move(String(active.id), String(over.id));
      }}
    >
      <SortableContext items={items}>{children}</SortableContext>
    </DndContext>
  );
}
export function Sortable({
  id,
  children,
  manual = false,
}: {
  id: string;
  children: ReactNode;
  manual?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className="sortable"
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 5 : undefined,
      }}
      {...(!manual ? listeners : {})}
    >
      <button
        title="Перетащите для сортировки"
        {...attributes}
        {...listeners}
        aria-label="Перетащите для сортировки"
        className="grip"
      >
        <GripVertical />
      </button>
      {children}
    </div>
  );
}
export function Mark({ value, q }: { value: string; q: string }) {
  const i = value.toLowerCase().indexOf(q.toLowerCase());
  return !q || i < 0 ? (
    <>{value}</>
  ) : (
    <>
      {value.slice(0, i)}
      <mark>{value.slice(i, i + q.length)}</mark>
      {value.slice(i + q.length)}
    </>
  );
}
export function Card({
  s,
  cat,
  q,
  selecting,
  selected,
  open,
  favorite,
  menu,
}: {
  s: Site;
  cat?: Cat;
  q: string;
  selecting: boolean;
  selected: boolean;
  open: () => void;
  favorite: () => void;
  menu: () => void;
}) {
  return (
    <article
      className={selected ? "selected" : ""}
      onContextMenu={(e) => {
        e.preventDefault();
        menu();
      }}
    >
      <button
        className="cardLink"
        onClick={open}
        aria-label={(selecting ? "Выбрать " : "Открыть ") + s.title}
      />
      <div className="cardHead">
        <Art s={s} />
        <div className="titles">
          <h3 title={s.title}>
            <Mark value={s.title} q={q} />
            {s.pin ? <Pin className="pinned" /> : <ArrowUpRight />}
          </h3>
          <small>
            <Mark value={domain(s.url)} q={q} />
          </small>
        </div>
        {selecting ? (
          <span className="tick">{selected && <Check />}</span>
        ) : (
          <div className="actions">
            <button
              aria-label={s.fav ? "Убрать из избранного" : "В избранное"}
              className={"ico " + (s.fav ? "liked" : "")}
              onClick={favorite}
            >
              <Heart />
            </button>
            <button
              className="ico"
              aria-label={"Действия · " + s.title}
              onClick={menu}
            >
              <Ellipsis />
            </button>
          </div>
        )}
      </div>
      <p>
        <Mark value={s.desc || s.note || s.url} q={q} />
      </p>
      <div className="chips">
        <span style={{ color: cat?.color }}>
          <Icon cat={cat} />
          <Mark value={cat?.name || "Без категории"} q={q} />
        </span>
        {s.tags.slice(0, 2).map((t) => (
          <small key={t}>
            #<Mark value={t} q={q} />
          </small>
        ))}
      </div>
      <Art s={s} large />
      <ExternalLink className="external" />
    </article>
  );
}
