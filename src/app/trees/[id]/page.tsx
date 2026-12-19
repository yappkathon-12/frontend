import Room from "@/features/tree/Room";

export default async function TreePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Room key={id} treeId={id} />;
}
