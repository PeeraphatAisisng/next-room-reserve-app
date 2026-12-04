import prisma from "@/lib/prisma";
import { error, toDate, toId } from "@/lib/http";

// API 15: DELETE /api/bookings/expired => ลบประวัติการจองหลายรายการ
// ต้องส่ง ?roomId= และ ?before= ลบเฉพาะรายการในห้องนั้นที่ endTime น้อยกว่า before
// before ต้องไม่เกินเวลาปัจจุบัน คืนจำนวนรายการที่ลบ
export async function DELETE(request: Request) {
  const q = new URL(request.url).searchParams;
  const roomId = toId(q.get("roomId"));
  if (!roomId) return error("roomId is required and must be an integer greater than 0");
  const before = toDate(q.get("before"));
  if (!before) return error("before is required and must be a valid date");
  if (before.getTime() > Date.now()) return error("before must not be later than now");

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) return error("Room not found", 404);

  const result = await prisma.booking.deleteMany({ where: { roomId, endTime: { lt: before } } });
  return Response.json({ message: "Expired bookings deleted", deleted: result.count }, { status: 200 });
}
