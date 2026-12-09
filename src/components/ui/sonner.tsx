import { Check } from "lucide-react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Dark-roast pill with a green tick, floating below the top bar. */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={{
        success: (
          <span className="grid size-5 place-items-center rounded-full bg-share text-share-foreground">
            <Check className="size-3.5" strokeWidth={3} aria-hidden />
          </span>
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast !right-0 !left-0 !mx-auto !w-fit !max-w-[calc(100vw-2rem)] !gap-2 !rounded-full !border-0 !bg-foreground/95 !px-4 !py-2.5 !text-sm !font-medium !text-background !shadow-warm dark:!border dark:!border-border dark:!bg-card dark:!text-foreground",
          description:
            "group-[.toast]:text-background/80 dark:group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
