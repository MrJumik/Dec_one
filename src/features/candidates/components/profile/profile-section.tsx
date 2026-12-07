import { cn } from "@/lib/utils";

interface ProfileSectionProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

function ProfileSection({
  title,
  description,
  action,
  children,
  className,
}: ProfileSectionProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/80 bg-card/60 p-5 backdrop-blur-sm md:p-6",
        className
      )}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
          {description && (
            <p className="text-sm font-normal text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export { ProfileSection };
