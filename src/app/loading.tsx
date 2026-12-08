import { Spinner } from "@/components/ui/spinner";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="grid justify-items-center gap-3 text-center">
        <Spinner label="Loading the page" />
        <p aria-hidden="true" className="text-[14px] text-[var(--ds-gray-900)]">Loading the page</p>
      </div>
    </div>
  );
}
