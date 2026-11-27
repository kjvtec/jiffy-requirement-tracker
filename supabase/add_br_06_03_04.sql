-- เพิ่ม Requirement BR-06-03-04 (Re-submit Order Capability)
-- ผู้ใช้เป็นผู้รันเองใน Supabase SQL Editor · รันซ้ำได้ ถ้ามีรหัส BR-06-03-04 ในชื่อแล้วจะไม่เพิ่มอีก
-- ไม่กำหนด req_id เพื่อให้ฐานข้อมูลออกเลขให้อัตโนมัติ

-- 1) ปรับตัวนับเลข Req ID ให้ทันข้อมูลจริง (ใช้ลอจิกเดียวกับท้ายไฟล์ requirement_schema.sql)
--    แก้กรณี "duplicate key ... requirements_req_id_key" ที่เกิดเมื่อมีการใส่ req_id เองโดยตัวนับไม่ขยับ
--    ตัวนับจะเลื่อนไปข้างหน้าเท่านั้น ไม่แก้ข้อมูล Requirement ที่มีอยู่
DO $$
DECLARE
    max_num BIGINT;
    cur_val BIGINT;
BEGIN
    SELECT COALESCE(MAX(substring(req_id FROM '^JFY-REQ-([0-9]+)$')::BIGINT), 0)
      INTO max_num FROM public.requirements;
    SELECT CASE WHEN is_called THEN last_value ELSE 0 END
      INTO cur_val FROM public.requirement_seq;
    IF max_num > 0 AND max_num > cur_val THEN
        PERFORM setval('public.requirement_seq', max_num);
    END IF;
END $$;

-- 2) เพิ่ม Requirement
WITH added AS (
    INSERT INTO public.requirements (
        title, priority, type, core_function, module, details, requested_by, request_date, status
    )
    SELECT
        '[BR-06-03-04] ระบบการส่งรายการสั่งซื้อซ้ำ (Re-submit Order Capability)',
        '1.High',            -- ข้อกำหนดที่ได้รับไม่ได้ระบุ Priority: ตรวจก่อนรัน
        'New Feature',       -- ข้อกำหนดที่ได้รับไม่ได้ระบุประเภท: ตรวจก่อนรัน
        'VTec Cloud Inventory',
        'Purchase Order',
        $details$**อ้างอิงเอกสาร DSD**: หมวด `BA-06` > `BR-06-03` > **`BR-06-03-04`**
**ระบบที่เกี่ยวข้อง**: `vTec Cloud Inventory`

### 🎯 สิ่งที่ลูกค้าต้องการ (User Requirement)
- อนุญาตให้ส่งเอกสารใบสั่งซื้อซ้ำ (Re-submit Order) เมื่อมีการแก้ไขจำนวนสินค้า ได้ตราบเท่าที่ยังไม่ถึงเวลาปิดรับการสั่งซื้อ (Cutoff Time) ประจำรอบ
- หากเอกสารเดิมได้รับการอนุมัติแล้ว ให้ยกเลิกเอกสารฉบับเดิม และสร้างใบสั่งซื้อฉบับใหม่เพื่อส่งสั่งซื้อแทน

### 🛠️ สิ่งที่ทีม Dev ต้องพัฒนา (Dev Specification)
- อนุญาตให้ส่งซ้ำก่อน Cutoff Time ประจำรอบ ถ้าเอกสารเดิมอนุมัติแล้ว ให้ยกเลิกเอกสารเดิมและสร้างใบใหม่อัตโนมัติ
- ตรวจเวลา ณ ขณะทำรายการเทียบกับเวลาปิดรับ และจัดการข้อมูลในตารางจัดเตรียมข้อมูลกลาง เพื่อให้ระบบนำเอกสารฉบับล่าสุดไปประมวลผล

### ขั้นตอนการทำงาน 1) ขอปรับปรุงและส่งซ้ำ ณ สาขา
1. เข้าสู่ระบบ vTec Cloud Inventory
2. เมนูการจัดการคลังสินค้า/จัดซื้อ > เอกสารใบสั่งซื้อ
3. ค้นหาและเปิดใบสั่งซื้อที่อนุมัติแล้วและต้องการแก้ไขรายการ
4. กดปุ่ม "ปรับปรุงรายการและส่งซ้ำ" พร้อมระบุเหตุผล
5. ระบบเทียบเวลาปัจจุบันกับ Cutoff Time ประจำรอบของผู้จำหน่ายรายนั้น
- ก่อนเวลาปิดรับ: เปลี่ยนสถานะเอกสารเดิมเป็น "ยกเลิก" สร้างใบใหม่อัตโนมัติ และดึงรายการสินค้าเดิมมาแสดงในสถานะรอแก้ไข
- เกินเวลาปิดรับ: ปฏิเสธ พร้อมป๊อปอัปว่าเกินเวลาปิดรับของรอบนี้แล้ว ไม่อนุญาตให้แก้ไขหรือส่งซ้ำ
6. แก้ไขจำนวนสินค้าในเอกสารฉบับใหม่
7. กดบันทึกและส่งอนุมัติ

### ขั้นตอนการทำงาน 2) บันทึกข้อมูลฉบับใหม่เข้าระบบกลาง
1. เข้าสู่ระบบ vTec Cloud Inventory (ส่วนงานประมวลผลข้อมูลกลาง)
2. รับข้อมูลการยกเลิกฉบับเดิม และอัปเดตสถานะในตารางจัดเตรียมข้อมูลกลางเป็น "ยกเลิก"
3. รับเอกสารฉบับใหม่ และบันทึกรายการชุดใหม่เข้าตารางกลางอัตโนมัติ เพื่อให้ใช้ข้อมูลฉบับล่าสุดประมวลผล
4. บันทึกและเสร็จสิ้นกระบวนการส่งรายการสั่งซื้อซ้ำ$details$,
        'Kraijate',
        NOW(),
        'New'
    WHERE NOT EXISTS (
        SELECT 1 FROM public.requirements WHERE title LIKE '%BR-06-03-04%'
    )
    RETURNING id, requested_by
)
INSERT INTO public.requirement_activity (requirement_id, actor, action, to_status, message)
SELECT id, requested_by, 'created', 'New', 'สร้าง Requirement' FROM added;

-- ตรวจผล: ต้องได้ 1 แถว
SELECT req_id, title, priority, type, status FROM public.requirements WHERE title LIKE '%BR-06-03-04%';
