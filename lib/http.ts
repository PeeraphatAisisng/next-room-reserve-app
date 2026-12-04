// ฟังก์ชันช่วยเหลือที่ใช้ร่วมกันทุก API: ตอบ error และตรวจสอบค่าที่ส่งมา

// ส่งข้อความ error กลับไปพร้อม status code
export function error(message: string, status = 400) {
  return Response.json({ message }, { status });
}

// แปลง id ใน URL เป็นตัวเลข ถ้าไม่ใช่จำนวนเต็มบวกคืน null
export function toId(value: string | null | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// ตรวจว่าเป็นจำนวนเต็มมากกว่า 0 หรือไม่
export function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

// ตรวจว่าเป็นข้อความที่ไม่ว่าง (ตัดช่องว่างหัวท้ายแล้ว)
export function isFilledText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// แปลงข้อความวันเวลา (เช่น 2026-12-10T09:00:00+07:00) เป็น Date ถ้าแปลงไม่ได้คืน null
export function toDate(value: unknown) {
  if (typeof value !== "string" || value.trim() === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// อ่าน body ที่เป็น JSON ถ้าไม่ใช่ JSON ที่ถูกต้องคืน null
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

// เงื่อนไขของ Prisma สำหรับหา "การจองที่เวลาทับซ้อน" กับช่วง start - end
// สองช่วงเวลาทับกันเมื่อ เริ่มของอันหนึ่ง < สิ้นสุดของอีกอัน และ สิ้นสุด > เริ่ม
export function overlapWhere(start: Date, end: Date) {
  return { startTime: { lt: end }, endTime: { gt: start } };
}
