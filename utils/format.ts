export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};


/**
 * Format số theo kiểu Việt Nam (phân cách nghìn bằng dấu chấm, thập phân bằng
 * dấu phẩy).
 *
 * LỖI ĐÃ SỬA: bản cũ xoá TOÀN BỘ dấu "." trước khi parseFloat, nên số thập
 * phân bị hiểu sai hoàn toàn:
 *   1.5     -> "15"        (đúng: "1,5")
 *   0.5     -> "5"         (đúng: "0,5")
 *   0.018   -> "18"        (đúng: "0,018")  <- định mức mực, sai 1000 lần
 *   1234.56 -> "123.456"   (đúng: "1.234,56")
 *
 * Quy tắc hiện tại:
 *   - Số (number) giữ nguyên giá trị, chỉ format hiển thị.
 *   - Chuỗi có CẢ "." và "," -> "." là phân cách nghìn, bỏ hết rồi đổi ","
 *     thành "." (vd "1.234,56").
 *   - Chuỗi chỉ có ".": nếu mọi nhóm sau dấu chấm đúng 3 chữ số và phần đầu
 *     khác 0 -> coi là phân cách nghìn ("1.234" = 1234); ngược lại coi là dấu
 *     thập phân ("1.5" = 1.5).
 *   - Chuỗi chỉ có "," -> dấu thập phân.
 */
export const formatVietnameseNumber = (value: number | string) => {
  if (!value && value !== 0) return '';

  let numberValue: number;

  if (typeof value === "number") {
    numberValue = value;
  } else {
    let s = value.trim();
    if (!s) return '';

    const hasDot = s.includes(".");
    const hasComma = s.includes(",");

    if (hasDot && hasComma) {
      // "." là phân cách nghìn, "," là thập phân
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (hasComma) {
      s = s.replace(/,/g, ".");
    } else if (hasDot) {
      const parts = s.split(".");
      const isThousandGrouping =
        parts.length > 1 &&
        parts[0] !== "" &&
        Number(parts[0]) !== 0 &&
        parts.slice(1).every((p) => p.length === 3);
      s = isThousandGrouping ? parts.join("") : s;
    }

    numberValue = parseFloat(s);
  }

  if (!Number.isFinite(numberValue)) return '';

  return numberValue.toLocaleString('vi-VN');
};