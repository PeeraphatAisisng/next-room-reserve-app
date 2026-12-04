import prisma from "@/lib/prisma";
import { error, overlapWhere, toDate } from "@/lib/http";

// API 7: GET /api/rooms/available => ค้นหาห้องว่าง
// ต้องส่ง startTime, endTime และเลือกส่ง attendeeCount ได้
// แสดงเฉพาะห้องที่ไม่มีการจองทับซ้อนและมีความจุเพียงพอ
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const start = toDate(q.get("startTime"));
  const end = toDate(q.get("endTime"));
  if (!start || !end) return error("startTime and endTime are required and must be valid dates");
  if (start >= end) return error("startTime must be before endTime");

  let attendeeCount: number | undefined;
  const countText = q.get("attendeeCount");
  if (countText !== null && countText !== "") {
    attendeeCount = Number(countText);
    if (!Number.isInteger(attendeeCount) || attendeeCount <= 0) {
      return error("attendeeCount must be an integer greater than 0");
    }
  }

  const rooms = await prisma.room.findMany({
    where: {
      ...(attendeeCount !== undefined ? { capacity: { gte: attendeeCount } } : {}),
      // ไม่มีการจองใดในห้องที่เวลาทับกับช่วงที่ขอ
      bookings: { none: overlapWhere(start, end) },
    },
    orderBy: { capacity: "asc" },
  });

  return Response.json(rooms, { status: 200 });
}
