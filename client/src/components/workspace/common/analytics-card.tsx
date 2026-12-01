import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader } from "lucide-react";

const AnalyticsCard = (props: {
  title: string;
  value: number;
  isLoading: boolean;
}) => {
  const { title, value, isLoading } = props;

  const getDotColor = () => {
    const normalized = title.toLowerCase();
    if (normalized.includes("overdue")) {
      return value > 0 ? "bg-rose-500" : "bg-emerald-500";
    }
    if (normalized.includes("completed")) {
      return "bg-emerald-500";
    }
    if (normalized.includes("progress")) {
      return "bg-amber-500";
    }
    return "bg-zinc-400";
  };

  return (
    <Card className="shadow-none w-full transition-colors hover:border-foreground/25">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <span className={`h-2 w-2 rounded-full ${getDotColor()}`} />
      </CardHeader>
      <CardContent className="w-full">
        <div className="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
          {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : value}
        </div>
      </CardContent>
    </Card>
  );
};

export default AnalyticsCard;
