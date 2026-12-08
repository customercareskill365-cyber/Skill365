import { CourseLaunchEditor } from "@/components/launch/CourseLaunchEditor";

export const dynamic = "force-dynamic";

export default async function CourseLaunchEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CourseLaunchEditor courseId={id} />;
}
