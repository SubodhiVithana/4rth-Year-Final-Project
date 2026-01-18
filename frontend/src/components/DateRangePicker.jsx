import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function DateRangePicker({ dateRange, onDateRangeChange, className }) {
  const [date, setDate] = React.useState(dateRange || {
    from: new Date(new Date().getFullYear(), 0, 1),
    to: new Date()
  });

  React.useEffect(() => {
    if (dateRange) {
      setDate(dateRange);
    }
  }, [dateRange]);

  const handleSelect = (newDate) => {
    setDate(newDate);
    if (onDateRangeChange && newDate?.from && newDate?.to) {
      onDateRangeChange(newDate);
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant="outline"
            className={cn(
              "w-[280px] justify-start text-left font-normal bg-black/50 border-white/10 text-white hover:bg-white/10",
              !date && "text-neutral-500"
            )}
            data-testid="date-range-picker"
          >
            <CalendarIcon className="mr-2 h-4 w-4 text-sky-500" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}
                </>
              ) : (
                format(date.from, "LLL dd, y")
              )
            ) : (
              <span>Pick a date range</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 bg-neutral-900 border-white/10" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={handleSelect}
            numberOfMonths={2}
            className="bg-neutral-900 text-white"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
