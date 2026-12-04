import type { Metadata } from "next";
import { notFound } from "next/navigation";

const DEVICE_CONFIG = {
  mobile: {
    width: 390,
    height: 844,
    title: "Skill 365 Mobile Preview",
  },
  tablet: {
    width: 768,
    height: 1024,
    title: "Skill 365 Tablet Preview",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ device: string }>;
}): Promise<Metadata> {
  const { device } = await params;
  if (device === "mobile") {
    return { title: "Skill 365 Mobile Preview" };
  }
  if (device === "tablet") {
    return { title: "Skill 365 Tablet Preview" };
  }
  return { title: "Preview Not Found — Skill 365" };
}

export default async function DevicePreviewPage({
  params,
}: {
  params: Promise<{ device: string }>;
}) {
  const { device } = await params;

  if (device !== "mobile" && device !== "tablet") {
    notFound();
  }

  const config = DEVICE_CONFIG[device];

  return (
    <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-full rounded-[28px] border-2 border-outline-variant bg-surface-container-lowest p-2.5 sm:p-3 shadow-lg">
        <iframe
          src="/"
          title={config.title}
          width={config.width}
          height={config.height}
          style={{ width: `${config.width}px`, height: `${config.height}px` }}
          className="block max-w-full rounded-[20px] border border-outline-variant bg-surface"
        />
      </div>
    </div>
  );
}
