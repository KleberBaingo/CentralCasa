"use client";

import clsx from "clsx";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { TaskCard } from "./task-card";

/** Card que pode ser arrastado e que também recebe outros cards (para reordenar). */
export function DraggableCard(props: React.ComponentProps<typeof TaskCard>) {
  const id = props.task.id;
  const drag = useDraggable({ id: `drag:${id}` });
  const drop = useDroppable({ id: `task:${id}` });
  return (
    <div
      ref={(node) => {
        drag.setNodeRef(node);
        drop.setNodeRef(node);
      }}
      {...drag.attributes}
      {...drag.listeners}
      className={clsx(
        "relative touch-manipulation",
        drag.isDragging && "opacity-30",
        drop.isOver &&
          !drag.isDragging &&
          "before:absolute before:-top-1.5 before:inset-x-2 before:h-[3px] before:rounded-full before:bg-terracotta",
      )}
    >
      <TaskCard {...props} />
    </div>
  );
}

/** Área que recebe cards soltos. */
export function DropZone({
  id,
  className,
  overClassName = "ring-2 ring-terracotta/50 bg-terracotta/10",
  children,
}: {
  id: string;
  className?: string;
  overClassName?: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={clsx(className, "transition", isOver && overClassName)}>
      {children}
    </div>
  );
}
