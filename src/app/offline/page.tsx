import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export default function OfflinePage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center flex flex-col items-center gap-5">
      <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface-container-low text-primary border border-outline-variant">
        <Icon name="cloud_off" className="text-[32px]" />
      </span>
      <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
        You’re Currently Offline
      </h1>
      <p className="font-body text-body-lg text-on-surface-variant max-w-md">
        No internet connection detected. Any course lessons or prompt packs you saved for offline access remain ready in your workspace.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
        >
          Open my learning
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-lg"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
