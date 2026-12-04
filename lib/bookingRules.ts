import prisma from "@/lib/prisma";
import { overlapWhere } from "@/lib/http";

// ตรวจกฎการจองที่ใช้ทั้งตอนเพิ่ม (API 8) และตอนแก้ไข (API 11)
// คืนข้อความ error และ status ถ้าไม่ผ่าน, คืน null ถ้าผ่านทุกข้อ
export async function checkBooking(input: {
  roomId: number;
  startTime: Date;
  endTime: Date;
  attendeeCount: number;
  ignoreBookingId?: number; // ตอนแก้ไข ไม่นับรายการตัวเองว่าทับซ้อน
}): Promise<{ message: string; status: number } | null> {
  // ห้องต้องมีจริง
  const room = await prisma.room.findUnique({ where: { id: input.roomId } });
  if (!room) return { message: "Room not found", status: 404 };

  // เวลาเริ่มต้องเป็นอนาคต
  if (input.startTime.getTime() <= Date.now()) {
    return { message: "startTime must be in the future", status: 400 };
  }

  // เวลาเริ่มต้องน้อยกว่าเวลาสิ้นสุด
  if (input.startTime >= input.endTime) {
    return { message: "startTime must be before endTime", status: 400 };
  }

  // จำนวนคนต้องไม่เกินความจุห้อง
  if (input.attendeeCount > room.capacity) {
    return { message: `attendeeCount exceeds room capacity (${room.capacity})`, status: 400 };
  }

  // ต้องไม่มีการจองอื่นในห้องนี้ที่เวลาทับซ้อน
  const clash = await prisma.booking.findFirst({
    where: {
      roomId: input.roomId,
      ...overlapWhere(input.startTime, input.endTime),
      ...(input.ignoreBookingId ? { id: { not: input.ignoreBookingId } } : {}),
    },
  });
  if (clash) {
    return { message: `Time overlaps with booking #${clash.id}`, status: 409 };
  }

  return null;
}
