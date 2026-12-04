import prisma from "@/lib/prisma";
import { error, toDate, toId } from "@/lib/http";

// API 14: GET /api/bookings/stats => สรุปการจองที่มีเวลาเริ่มอยู่ในช่วง from ถึงก่อน to
// ต้องส่งทั้งคู่, เลือกกรอง roomId ได้
// คืนจำนวนการจองและจำนวนชั่วโมงที่จอง แยกตามห้อง โดยรวมระยะเวลาเต็มของแต่ละรายการที่เข้าเงื่อนไข
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const from = toDate(q.get("from"));
  const to = toDate(q.get("to"));
  if (!from || !to) return error("from and to are required and must be valid dates");
  if (from >= to) return error("from must be before to");

  let roomId: number | null = null;
  if (q.get("roomId")) {
    roomId = toId(q.get("roomId"));
    if (!roomId) return error("roomId must be an integer greater than 0");
  }

  const bookings = await prisma.booking.findMany({
    where: { startTime: { gte: from, lt: to }, ...(roomId ? { roomId } : {}) },
    include: { room: true },
  });

  // รวมผลแยกตามห้อง
  const byRoom = new Map<number, { roomId: number; roomCode: string; roomName: string; bookingCount: number; totalHours: number }>();
  for (const b of bookings) {
    const row = byRoom.get(b.roomId) ?? {
      roomId: b.roomId,
      roomCode: b.room.roomCode,
      roomName: b.room.roomName,
      bookingCount: 0,
      totalHours: 0,
    };
    row.bookingCount += 1;
    row.totalHours += (b.endTime.getTime() - b.startTime.getTime()) / 3600000; // ระยะเวลาเต็มของรายการ
    byRoom.set(b.roomId, row);
  }

  const rooms = [...byRoom.values()]
    .map((r) => ({ ...r, totalHours: Math.round(r.totalHours * 100) / 100 }))
    .sort((a, b) => a.roomId - b.roomId);

  return Response.json(
    {
      from,
      to,
      totalBookings: bookings.length,
      totalHours: Math.round(rooms.reduce((s, r) => s + r.totalHours, 0) * 100) / 100,
      rooms,
    },
    { status: 200 },
  );
}
