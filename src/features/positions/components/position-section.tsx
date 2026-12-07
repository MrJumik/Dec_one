import { cn } from "@/lib/utils";

interface PositionSectionProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

function PositionSection({
  title,
  description,
  action,
  children,
  className,
}: PositionSectionProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm md:p-7",
        className
      )}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
          {description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export { PositionSection };
