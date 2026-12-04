import prisma from "@/lib/prisma";
import { error, overlapWhere, toDate, toId } from "@/lib/http";

// API 6: GET /api/rooms/[id]/bookings => แสดงรายการจองของห้องนั้น
// รองรับ ?from= และ ?to= เพื่อค้นหารายการที่มีเวลาใช้งานทับซ้อนกับช่วงที่ระบุ
// ต้องส่งทั้งคู่หรือไม่ส่งเลย, เรียงตามเวลาเริ่มจากน้อยไปมาก
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  if (!id) return error("Room not found", 404);

  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return error("Room not found", 404);

  const q = new URL(request.url).searchParams;
  const fromText = q.get("from");
  const toText = q.get("to");

  // ส่งมาแค่ค่าเดียวไม่ได้
  if ((fromText === null) !== (toText === null)) return error("from and to must be sent together");

  let range = {};
  if (fromText !== null && toText !== null) {
    const from = toDate(fromText);
    const to = toDate(toText);
    if (!from || !to) return error("from and to must be valid dates");
    if (from >= to) return error("from must be before to");
    range = overlapWhere(from, to);
  }

  const bookings = await prisma.booking.findMany({
    where: { roomId: id, ...range },
    orderBy: { startTime: "asc" },
  });

  return Response.json(bookings, { status: 200 });
}
