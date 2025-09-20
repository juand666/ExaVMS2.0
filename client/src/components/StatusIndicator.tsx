import { cn } from "@/lib/utils";

type StatusType = "online" | "offline" | "warning" | "error" | "loading";

interface StatusIndicatorProps {
  status: StatusType;
  label?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

const statusConfig = {
  online: {
    color: "bg-green-500",
    label: "Online",
    pulse: true,
  },
  offline: {
    color: "bg-gray-400",
    label: "Offline",
    pulse: false,
  },
  warning: {
    color: "bg-amber-500",
    label: "Warning",
    pulse: true,
  },
  error: {
    color: "bg-red-500",
    label: "Error",
    pulse: false,
  },
  loading: {
    color: "bg-blue-500",
    label: "Loading",
    pulse: true,
  },
};

const sizeConfig = {
  sm: "w-2 h-2",
  md: "w-3 h-3",
  lg: "w-4 h-4",
};

export default function StatusIndicator({
  status,
  label,
  showLabel = false,
  size = "md",
}: StatusIndicatorProps) {
  const config = statusConfig[status];
  const displayLabel = label || config.label;

  return (
    <div className="flex items-center gap-2" data-testid={`status-${status}`}>
      <div className="relative">
        <div
          className={cn(
            "rounded-full",
            sizeConfig[size],
            config.color,
            config.pulse && "animate-pulse"
          )}
        />
      </div>
      {showLabel && (
        <span className="text-sm text-muted-foreground font-medium">
          {displayLabel}
        </span>
      )}
    </div>
  );
}