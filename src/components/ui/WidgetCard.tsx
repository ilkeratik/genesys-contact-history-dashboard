import type { ReactNode } from "react";
import { GripHorizontal } from "lucide-react";
import { WidgetErrorBoundary } from "./WidgetErrorBoundary";

interface WidgetCardProps {
  title: string;
  icon?: ReactNode;
  headerRight?: ReactNode;
  editMode?: boolean;
  children: ReactNode;
}

export function WidgetCard({ title, icon, headerRight, editMode, children }: WidgetCardProps) {
  return (
    <section className="widget-card" aria-label={title}>
      <div className="widget-header">
        <div className="widget-title-wrap">
          {editMode && (
            <span className="widget-drag-handle" title="Drag to move">
              <GripHorizontal size={15} />
            </span>
          )}
          {icon && (
            <span className="widget-title-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <h2>{title}</h2>
        </div>
        {headerRight && <div className="widget-header-right">{headerRight}</div>}
      </div>
      <div className="widget-body">
        <WidgetErrorBoundary title={title}>{children}</WidgetErrorBoundary>
      </div>
    </section>
  );
}
