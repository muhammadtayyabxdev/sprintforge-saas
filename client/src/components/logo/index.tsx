import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const Logo = (props: { url?: string; className?: string }) => {
  const { url = "/", className } = props;
  return (
    <div className="flex items-center justify-center sm:justify-start">
      <Link to={url} aria-label="SprintForge Home">
        <div
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background shadow-xs",
            className
          )}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              d="M4 7.5L12 3L20 7.5V12.5L12 17L4 12.5V7.5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 17.5L12 19.5L19.5 15.2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </Link>
    </div>
  );
};

export default Logo;
