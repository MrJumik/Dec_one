"use client";

import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface PositionDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}

function PositionDatePicker({
  value,
  onChange,
  className,
  disabled = false,
  placeholder,
}: PositionDatePickerProps) {
  const t = useTranslations("positions.datePicker");
  const [open, setOpen] = useState(false);
  const selectedDate = value ? parseISO(`${value}T00:00:00`) : undefined;
  const [viewMonth, setViewMonth] = useState(selectedDate ?? new Date());

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const handleSelect = (day: Date) => {
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "w-full justify-start gap-2 rounded-xl font-normal",
              !value && "text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon className="size-4 shrink-0 opacity-70" aria-hidden />
        {value ? format(parseISO(`${value}T00:00:00`), "MMM d, yyyy") : (placeholder ?? t("pickDeadline"))}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-lg"
              aria-label={t("previousMonth")}
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <span className="text-sm font-semibold text-foreground">
              {format(viewMonth, "MMMM yyyy")}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-lg"
              aria-label={t("nextMonth")}
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
            >
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {(["mo", "tu", "we", "th", "fr", "sa", "su"] as const).map((day) => (
              <span
                key={day}
                className="py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                {t(`weekdays.${day}`)}
              </span>
            ))}
            {days.map((day) => {
              const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
              const inMonth = isSameMonth(day, viewMonth);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={cn(
                    "size-8 rounded-lg text-xs font-medium transition-colors",
                    inMonth ? "text-foreground" : "text-muted-foreground/40",
                    isToday(day) && !isSelected && "border border-primary/40",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted/60"
                  )}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { PositionDatePicker };
