# s-cloud

เว็บเก็บและดาวน์โหลดไฟล์โปรแกรมแบบ Static Website (HTML/CSS/JS ล้วน) เชื่อมต่อ **Cloudinary** โดยตรง สามารถอัปขึ้น **GitHub Pages / Netlify / Vercel** เพื่อเปิดโหลดจาก 30+ เครื่องได้ทันทีโดยไม่ต้องรันเซิร์ฟเวอร์เอง

## วิธีตั้งค่า Cloudinary (ทำครั้งเดียว)

1. ล็อกอินเข้า [Cloudinary Console](https://console.cloudinary.com/) และจดค่า **Cloud Name**
2. ไปที่ **Settings → Upload → Upload presets → Add upload preset**
   - ตั้ง **Signing Mode** เป็น **Unsigned**
   - กด **Save** และจดชื่อ Preset ไว้
3. ไปที่ **Settings → Security → Restricted media types**
   - **เอาติ๊กถูกออก** ที่ช่อง **Resource list** (เพื่อให้หน้าเว็บดึงรายการไฟล์ที่อัปโหลดมาแสดงบนทุกเครื่องได้)
4. เปิดไฟล์ `index.html` (ค้นหา `DEFAULT_CONFIG`) แล้วใส่ค่าถาวรที่ด้านบนสุด:
   ```js
   const DEFAULT_CONFIG = {
     cloudName: 'ใส่_CLOUD_NAME_ที่นี่',
     uploadPreset: 'ใส่_UNSIGNED_PRESET_ที่นี่',
     folder: 'installers',
     tag: 'installer-hub',
   };
   ```
5. นำโฟลเดอร์ `s-cloud` ไปขึ้นเว็บโฮสติ้งฟรี (เช่น GitHub Pages / Netlify Drop / Vercel) แล้วเปิดลิงก์ใช้งานบนทั้ง 30+ เครื่องได้เลย

## ระบบ Login และเลือกโปรแกรมให้คนทั่วไปเห็น (Supabase)

- **คนทั่วไป (สแกน QR / เปิดลิงก์เข้ามาโดยไม่ต้องล็อกอิน)**: จะเห็นเฉพาะไฟล์และปุ่มติดตั้งด่วนที่คุณเปิดการมองเห็นไว้ สามารถคลิกดาวน์โหลดได้ทันที
- **ผู้ดูแลระบบ (กดปุ่ม "เข้าสู่ระบบ" มุมขวาบน)**: ล็อกอินด้วยอีเมลหรือ `display_name` จากตาราง `profiles` ใน Supabase (`pvamvqzpyeimrypwiepn.supabase.co`)
  - กดไอคอนรูปตาบนการ์ดไฟล์ หรือปุ่ม **แสดงทั้งหมด / ซ่อนทั้งหมด** เพื่อเลือกโปรแกรมที่จะให้คนทั่วไปเห็น (ซิงก์อัตโนมัติผ่านตาราง `system_settings` คีย์ `s_cloud_visibility`)
  - กด **ดูมุมมองคนทั่วไป** เพื่อทดสอบดูหน้าจอที่คนสแกนเข้ามาจะเห็น
  - กดปุ่ม **QR Code** บนแถบด้านบนเพื่อเปิด QR ให้สแกนเข้าหน้าดาวน์โหลดได้ทันที

## ข้อจำกัดของ Cloudinary แพ็กเกจ Free
- แพ็กเกจ Free ของ Cloudinary จำกัดขนาดไฟล์ประเภท Raw (`.exe`, `.msi`, `.zip`) อยู่ที่ **10 MB/ไฟล์**
- หากต้องการอัปไฟล์ติดตั้ง Git (~65 MB) บนแพ็กเกจ Free แนะนำให้ใช้ **7-Zip** แบ่งไฟล์เป็นพาร์ตละ `9M` (จะได้ไฟล์ `.7z.001`, `.7z.002`, ...) แล้วอัปโหลดขึ้นเว็บ หรืออัปเกรดแพ็กเกจ Cloudinary ครับ
