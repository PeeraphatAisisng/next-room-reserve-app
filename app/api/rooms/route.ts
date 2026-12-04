import prisma from "@/lib/prisma";
import { error, isFilledText, isPositiveInt, readJson } from "@/lib/http";

// API 1: POST /api/rooms => เพิ่มห้อง
// ต้องส่ง roomCode, roomName, capacity, location
// roomCode และ roomName ห้ามว่าง, roomCode ห้ามซ้ำ, capacity ต้องเป็นจำนวนเต็มมากกว่า 0
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return error("Body must be JSON");

  const { roomCode, roomName, capacity, location } = body;
  if (!isFilledText(roomCode)) return error("roomCode is required");
  if (!isFilledText(roomName)) return error("roomName is required");
  if (!isPositiveInt(capacity)) return error("capacity must be an integer greater than 0");
  if (location !== undefined && typeof location !== "string") return error("location must be text");

  // ตรวจรหัสห้องซ้ำ
  const duplicate = await prisma.room.findUnique({ where: { roomCode: roomCode.trim() } });
  if (duplicate) return error("roomCode already exists", 409);

  const room = await prisma.room.create({
    data: {
      roomCode: roomCode.trim(),
      roomName: roomName.trim(),
      capacity,
      location: (location ?? "").trim(),
    },
  });

  return Response.json(room, { status: 201 });
}

// API 2: GET /api/rooms => แสดงรายการห้อง
// ?search= ค้นหาในชื่อห้องหรือสถานที่, ?minCapacity= กรองความจุขั้นต่ำ, ไม่ส่งตัวกรองให้แสดงทั้งหมด
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const search = params.get("search")?.trim();
  const minCapacityText = params.get("minCapacity");

  let minCapacity: number | undefined;
  if (minCapacityText !== null && minCapacityText !== "") {
    minCapacity = Number(minCapacityText);
    if (!Number.isInteger(minCapacity) || minCapacity < 0) {
      return error("minCapacity must be a whole number");
    }
  }

  const rooms = await prisma.room.findMany({
    where: {
      ...(search ? { OR: [{ roomName: { contains: search } }, { location: { contains: search } }] } : {}),
      ...(minCapacity !== undefined ? { capacity: { gte: minCapacity } } : {}),
    },
    orderBy: { id: "asc" },
  });

  return Response.json(rooms, { status: 200 });
}
