import { WarRoom } from "@/components/WarRoom";

export default async function WarRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WarRoom id={id} />;
}
